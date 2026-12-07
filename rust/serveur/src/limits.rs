//! Limites en mémoire (une seule instance) : `createRateLimiter`, `createConcurrencyGate`,
//! `requestAddress`, `addressBucket` de l’ancien `server/app-server.mjs` (première version, retirée ; voir l’historique Git).

use crate::error::HttpError;
use crate::js;
use std::collections::HashMap;
use std::net::{Ipv4Addr, Ipv6Addr};
use std::sync::Mutex;
use std::sync::atomic::{AtomicUsize, Ordering};

struct Entry {
    count: u64,
    started_at: i64,
}

pub struct RateLimiter {
    maximum: u64,
    window_ms: i64,
    max_keys: usize,
    entries: Mutex<HashMap<String, Entry>>,
}

impl RateLimiter {
    pub fn new(maximum: u64) -> Self {
        Self::with_keys(maximum, 10_000)
    }

    pub fn with_keys(maximum: u64, max_keys: usize) -> Self {
        Self { maximum, window_ms: 60 * 60 * 1_000, max_keys, entries: Mutex::new(HashMap::new()) }
    }

    fn prune_locked(entries: &mut HashMap<String, Entry>, window_ms: i64, now: i64) {
        entries.retain(|_, entry| entry.started_at + window_ms > now);
    }

    pub fn check(&self, key: &str, message: &str) -> Result<(), HttpError> {
        let now = js::now_ms();
        let mut entries = self.entries.lock().unwrap_or_else(|e| e.into_inner());
        let fresh = entries.get(key).is_none_or(|entry| entry.started_at + self.window_ms <= now);
        if fresh {
            if entries.len() >= self.max_keys {
                Self::prune_locked(&mut entries, self.window_ms, now);
            }
            if entries.len() >= self.max_keys {
                return Err(HttpError::new(429, "Trop de clients actifs.").with_header("Retry-After", "60"));
            }
            entries.insert(key.to_string(), Entry { count: 0, started_at: now });
        }
        let entry = entries.get_mut(key).expect("entrée présente");
        if entry.count >= self.maximum {
            let seconds = ((entry.started_at + self.window_ms - now) as f64 / 1_000.0).ceil().max(1.0) as i64;
            return Err(HttpError::new(429, message).with_header("Retry-After", seconds.to_string()));
        }
        entry.count += 1;
        Ok(())
    }

    pub fn prune(&self) {
        let mut entries = self.entries.lock().unwrap_or_else(|e| e.into_inner());
        Self::prune_locked(&mut entries, self.window_ms, js::now_ms());
    }
}

/// `createConcurrencyGate(maximum)` : refus immédiat au-delà du plafond.
pub struct ConcurrencyGate {
    maximum: usize,
    active: AtomicUsize,
}

pub struct GatePermit<'a>(&'a AtomicUsize);

impl Drop for GatePermit<'_> {
    fn drop(&mut self) {
        self.0.fetch_sub(1, Ordering::SeqCst);
    }
}

impl ConcurrencyGate {
    pub fn new(maximum: usize) -> Self {
        Self { maximum, active: AtomicUsize::new(0) }
    }

    pub fn enter(&self) -> Result<GatePermit<'_>, HttpError> {
        self.active
            .try_update(Ordering::SeqCst, Ordering::SeqCst, |active| (active < self.maximum).then_some(active + 1))
            .map_err(|_| {
                HttpError::new(429, "Le service de connexion est momentanément occupé. Réessayez dans un instant.")
                    .with_header("Retry-After", "1")
                    .with_code("auth_busy")
            })?;
        Ok(GatePermit(&self.active))
    }
}

/// `net.isIP(value)` : 4, 6 ou 0.
pub fn is_ip(value: &str) -> u8 {
    if value.parse::<Ipv4Addr>().is_ok() {
        return 4;
    }
    let (address, zone) = match value.split_once('%') {
        Some((address, zone)) => (address, Some(zone)),
        None => (value, None),
    };
    if zone.is_some_and(|z| z.is_empty() || !z.chars().all(|c| c.is_ascii_alphanumeric() || matches!(c, '-' | '.' | ':' | '_'))) {
        return 0;
    }
    if address.parse::<Ipv6Addr>().is_ok() { 6 } else { 0 }
}

/// Clé de limitation par machine : l'adresse IPv4, ou le préfixe /64 en IPv6.
pub fn address_bucket(address: &str) -> String {
    let lower = address.to_ascii_lowercase();
    if let Some(v4) = lower.strip_prefix("::ffff:") {
        let parts: Vec<&str> = v4.split('.').collect();
        if parts.len() == 4 && parts.iter().all(|p| !p.is_empty() && p.bytes().all(|b| b.is_ascii_digit())) {
            return address[7..].to_string();
        }
    }
    if is_ip(address) != 6 {
        return address.to_string();
    }
    let (head, tail) = match lower.split_once("::") {
        Some((head, tail)) => (head.to_string(), tail.to_string()),
        None => (lower.clone(), String::new()),
    };
    let left: Vec<&str> = if head.is_empty() { Vec::new() } else { head.split(':').collect() };
    let right: Vec<&str> = if tail.is_empty() { Vec::new() } else { tail.split(':').collect() };
    let groups: Vec<&str> = if address.contains("::") {
        let fill = 8usize.saturating_sub(left.len() + right.len());
        left.iter().copied().chain(std::iter::repeat_n("0", fill)).chain(right.iter().copied()).collect()
    } else {
        left
    };
    let first: Vec<String> = groups
        .iter()
        .take(4)
        .map(|group| {
            let stripped = group.trim_start_matches('0');
            if stripped.is_empty() && !group.is_empty() { "0".to_string() } else { stripped.to_string() }
        })
        .collect();
    format!("{}::/64", first.join(":"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn regroupe_les_adresses_comme_node() {
        assert_eq!(address_bucket("203.0.113.7"), "203.0.113.7");
        assert_eq!(address_bucket("::ffff:203.0.113.7"), "203.0.113.7");
        assert_eq!(address_bucket("2001:db8:1:2::1"), "2001:db8:1:2::/64");
        assert_eq!(address_bucket("2001:0db8:0001:0002:aaaa:bbbb:cccc:dddd"), "2001:db8:1:2::/64");
        assert_eq!(address_bucket("2001:db8::1"), "2001:db8:0:0::/64");
        assert_eq!(address_bucket("unknown"), "unknown");
        assert_eq!(is_ip("01.2.3.4"), 0);
        assert_eq!(is_ip("fe80::1%eth0"), 6);
    }

    #[test]
    fn limite_et_retry_after() {
        let limiter = RateLimiter::new(1);
        limiter.check("a", "Trop.").unwrap();
        let error = limiter.check("a", "Trop.").unwrap_err();
        assert_eq!(error.status, 429);
        assert_eq!(error.headers[0], ("Retry-After", "3600".to_string()));
        limiter.check("b", "Trop.").unwrap();
        let gate = ConcurrencyGate::new(1);
        let permit = gate.enter().unwrap();
        assert_eq!(gate.enter().err().unwrap().code, Some("auth_busy"));
        drop(permit);
        assert!(gate.enter().is_ok());
    }
}
