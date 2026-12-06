//! Équivalents exacts des comportements JavaScript dont dépend le serveur Node :
//! espaces de `String.prototype.trim`, longueur UTF-16, `JSON.stringify` (ordre des clés,
//! format des nombres), `Date.parse` / `toISOString`, `Number()`, `parseInt`,
//! `decodeURIComponent`, `path.posix`.

use chrono::{Local, LocalResult, NaiveDate, TimeZone};
use serde_json::{Map, Value};

/// Espaces retirés par `String.prototype.trim` (WhiteSpace + LineTerminator) et reconnus par `\s`.
pub fn is_js_space(c: char) -> bool {
    matches!(
        c,
        '\u{9}' | '\u{a}' | '\u{b}' | '\u{c}' | '\u{d}' | ' ' | '\u{a0}' | '\u{1680}'
            | '\u{2000}'..='\u{200a}' | '\u{2028}' | '\u{2029}' | '\u{202f}' | '\u{205f}'
            | '\u{3000}' | '\u{feff}'
    )
}

pub fn trim(s: &str) -> &str {
    s.trim_matches(is_js_space)
}

/// `string.length` en JavaScript (unités UTF-16).
pub fn len16(s: &str) -> usize {
    s.encode_utf16().count()
}

pub fn num_f64(n: &serde_json::Number) -> f64 {
    if let Some(i) = n.as_i64() {
        i as f64
    } else if let Some(u) = n.as_u64() {
        u as f64
    } else {
        n.as_f64().unwrap_or(f64::NAN)
    }
}

/// Nombre JavaScript d'une valeur JSON de type number (sinon None).
pub fn as_number(v: Option<&Value>) -> Option<f64> {
    match v {
        Some(Value::Number(n)) => Some(num_f64(n)),
        _ => None,
    }
}

/// `Number.isInteger`.
pub fn is_integer(v: Option<&Value>) -> Option<f64> {
    as_number(v).filter(|f| f.is_finite() && f.fract() == 0.0)
}

/// `Number.isSafeInteger`.
pub fn is_safe_integer(v: Option<&Value>) -> Option<f64> {
    is_integer(v).filter(|f| f.abs() <= 9_007_199_254_740_991.0)
}

/// `Number.prototype.toString()` (et format des nombres de `JSON.stringify`).
pub fn number_string(f: f64) -> String {
    if f.is_nan() {
        return "NaN".into();
    }
    if f.is_infinite() {
        return if f > 0.0 { "Infinity".into() } else { "-Infinity".into() };
    }
    if f == 0.0 {
        return "0".into();
    }
    ryu_js::Buffer::new().format(f).to_string()
}

/// `String(value)` (conversion implicite d'un `RegExp.prototype.test`).
pub fn to_js_string(v: Option<&Value>) -> String {
    match v {
        None => "undefined".into(),
        Some(Value::Null) => "null".into(),
        Some(Value::Bool(b)) => b.to_string(),
        Some(Value::Number(n)) => number_string(num_f64(n)),
        Some(Value::String(s)) => s.clone(),
        Some(Value::Array(items)) => items
            .iter()
            .map(|item| if item.is_null() { String::new() } else { to_js_string(Some(item)) })
            .collect::<Vec<_>>()
            .join(","),
        Some(Value::Object(_)) => "[object Object]".into(),
    }
}

fn array_index(key: &str) -> Option<u32> {
    if key.is_empty() || key.len() > 10 || !key.bytes().all(|b| b.is_ascii_digit()) {
        return None;
    }
    if key.len() > 1 && key.starts_with('0') {
        return None;
    }
    let value: u64 = key.parse().ok()?;
    (value < 4_294_967_295).then_some(value as u32)
}

/// Ordre des propriétés d'un objet JavaScript : index entiers croissants, puis ordre d'insertion.
pub fn entries(map: &Map<String, Value>) -> Vec<(&String, &Value)> {
    let mut indexed: Vec<(u32, &String, &Value)> = Vec::new();
    let mut others = Vec::new();
    for (key, value) in map {
        match array_index(key) {
            Some(index) => indexed.push((index, key, value)),
            None => others.push((key, value)),
        }
    }
    indexed.sort_by_key(|(index, _, _)| *index);
    indexed.into_iter().map(|(_, k, v)| (k, v)).chain(others).collect()
}

/// `JSON.stringify(value)`.
pub fn stringify(value: &Value) -> String {
    let mut out = String::new();
    write_json(value, &mut out);
    out
}

fn write_json(value: &Value, out: &mut String) {
    match value {
        Value::Null => out.push_str("null"),
        Value::Bool(b) => out.push_str(if *b { "true" } else { "false" }),
        Value::Number(n) => {
            let f = num_f64(n);
            if f.is_finite() { out.push_str(&number_string(f)) } else { out.push_str("null") }
        }
        Value::String(s) => write_string(s, out),
        Value::Array(items) => {
            out.push('[');
            for (index, item) in items.iter().enumerate() {
                if index > 0 {
                    out.push(',');
                }
                write_json(item, out);
            }
            out.push(']');
        }
        Value::Object(map) => {
            out.push('{');
            for (index, (key, item)) in entries(map).into_iter().enumerate() {
                if index > 0 {
                    out.push(',');
                }
                write_string(key, out);
                out.push(':');
                write_json(item, out);
            }
            out.push('}');
        }
    }
}

fn write_string(s: &str, out: &mut String) {
    out.push('"');
    for c in s.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\u{8}' => out.push_str("\\b"),
            '\u{c}' => out.push_str("\\f"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if (c as u32) < 0x20 => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out.push('"');
}

/* ---------------------------------- Dates ---------------------------------- */

const MAX_TIME: i64 = 8_640_000_000_000_000;

fn days_from_civil(y: i64, m: i64, d: i64) -> i64 {
    let y = if m <= 2 { y - 1 } else { y };
    let era = y.div_euclid(400);
    let yoe = y - era * 400;
    let mp = (m + 9) % 12;
    let doy = (153 * mp + 2) / 5 + d - 1;
    let doe = yoe * 365 + yoe / 4 - yoe / 100 + doy;
    era * 146_097 + doe - 719_468
}

fn civil_from_days(z: i64) -> (i64, i64, i64) {
    let z = z + 719_468;
    let era = z.div_euclid(146_097);
    let doe = z - era * 146_097;
    let yoe = (doe - doe / 1460 + doe / 36_524 - doe / 146_096) / 365;
    let y = yoe + era * 400;
    let doy = doe - (365 * yoe + yoe / 4 - yoe / 100);
    let mp = (5 * doy + 2) / 153;
    let d = doy - (153 * mp + 2) / 5 + 1;
    let m = if mp < 10 { mp + 3 } else { mp - 9 };
    (if m <= 2 { y + 1 } else { y }, m, d)
}

/// `MakeDay` + `MakeTime` : jours et heures « débordants » acceptés comme en JavaScript.
fn make_ms(year: i64, month: i64, day: i64, h: i64, mi: i64, s: i64, ms: i64) -> i64 {
    (days_from_civil(year, month, 1) + day - 1) * 86_400_000 + h * 3_600_000 + mi * 60_000 + s * 1_000 + ms
}

/// `new Date(ms).toISOString()`.
pub fn iso(ms: i64) -> String {
    let days = ms.div_euclid(86_400_000);
    let rest = ms.rem_euclid(86_400_000);
    let (y, m, d) = civil_from_days(days);
    let year = if (0..=9999).contains(&y) {
        format!("{y:04}")
    } else if y < 0 {
        format!("-{:06}", -y)
    } else {
        format!("+{y:06}")
    };
    format!(
        "{year}-{m:02}-{d:02}T{:02}:{:02}:{:02}.{:03}Z",
        rest / 3_600_000,
        rest / 60_000 % 60,
        rest / 1_000 % 60,
        rest % 1_000
    )
}

pub fn now_ms() -> i64 {
    chrono::Utc::now().timestamp_millis()
}

pub fn now_iso() -> String {
    iso(now_ms())
}

fn local_to_utc(naive_ms: i64) -> Option<i64> {
    let days = naive_ms.div_euclid(86_400_000);
    let rest = naive_ms.rem_euclid(86_400_000);
    let (y, m, d) = civil_from_days(days);
    let date = NaiveDate::from_ymd_opt(i32::try_from(y).ok()?, m as u32, d as u32)?;
    let naive = date.and_hms_milli_opt(
        (rest / 3_600_000) as u32,
        (rest / 60_000 % 60) as u32,
        (rest / 1_000 % 60) as u32,
        (rest % 1_000) as u32,
    )?;
    match Local.from_local_datetime(&naive) {
        LocalResult::Single(dt) => Some(dt.timestamp_millis()),
        LocalResult::Ambiguous(first, _) => Some(first.timestamp_millis()),
        LocalResult::None => {
            // Heure inexistante (passage à l'heure d'été) : décalage d'avant la transition.
            let before = naive - chrono::Duration::hours(3);
            let offset = Local.offset_from_utc_datetime(&before);
            Some(naive_ms - i64::from(chrono::Offset::fix(&offset).local_minus_utc()) * 1_000)
        }
    }
}

fn digits(s: &[u8], from: usize, count: usize) -> Option<i64> {
    let part = s.get(from..from + count)?;
    if !part.iter().all(u8::is_ascii_digit) {
        return None;
    }
    std::str::from_utf8(part).ok()?.parse().ok()
}

/// `Date.parse(s)` pour le format ISO de V8 (et la forme RFC 2822 de `toUTCString`).
pub fn date_parse(s: &str) -> Option<i64> {
    parse_iso(s.as_bytes()).or_else(|| {
        chrono::DateTime::parse_from_rfc2822(s).ok().map(|dt| dt.timestamp_millis())
    })
    .filter(|ms| ms.abs() <= MAX_TIME)
}

fn parse_iso(s: &[u8]) -> Option<i64> {
    let mut i;
    let year = match s.first()? {
        b'+' | b'-' => {
            let value = digits(s, 1, 6)?;
            if s[0] == b'-' && value == 0 {
                return None;
            }
            i = 7;
            if s[0] == b'-' { -value } else { value }
        }
        _ => {
            i = 4;
            digits(s, 0, 4)?
        }
    };
    let (mut month, mut day) = (1, 1);
    if s.get(i) == Some(&b'-') {
        month = digits(s, i + 1, 2)?;
        i += 3;
        if s.get(i) == Some(&b'-') {
            day = digits(s, i + 1, 2)?;
            i += 3;
        }
    }
    if !(1..=12).contains(&month) || !(1..=31).contains(&day) {
        return None;
    }
    let (mut hour, mut minute, mut second, mut millis) = (0, 0, 0, 0);
    let mut has_time = false;
    if matches!(s.get(i), Some(b'T' | b't' | b' ')) {
        has_time = true;
        hour = digits(s, i + 1, 2)?;
        if s.get(i + 3) != Some(&b':') {
            return None;
        }
        minute = digits(s, i + 4, 2)?;
        i += 6;
        if s.get(i) == Some(&b':') {
            second = digits(s, i + 1, 2)?;
            i += 3;
            if s.get(i) == Some(&b'.') {
                let start = i + 1;
                let mut end = start;
                while end < s.len() && s[end].is_ascii_digit() {
                    end += 1;
                }
                if end == start {
                    return None;
                }
                let mut fraction = String::from_utf8_lossy(&s[start..end.min(start + 3)]).to_string();
                while fraction.len() < 3 {
                    fraction.push('0');
                }
                millis = fraction.parse().ok()?;
                i = end;
            }
        }
        if hour > 24 || minute > 59 || second > 59 || (hour == 24 && (minute, second, millis) != (0, 0, 0)) {
            return None;
        }
    }
    let mut offset: Option<i64> = None;
    match s.get(i) {
        None => {}
        Some(b'Z' | b'z') if has_time => {
            offset = Some(0);
            i += 1;
        }
        Some(sign @ (b'+' | b'-')) if has_time => {
            let hours = digits(s, i + 1, 2)?;
            let (minutes, length) = if s.get(i + 3) == Some(&b':') {
                (digits(s, i + 4, 2)?, 6)
            } else {
                (digits(s, i + 3, 2)?, 5)
            };
            if hours > 23 || minutes > 59 {
                return None;
            }
            let value = (hours * 60 + minutes) * 60_000;
            offset = Some(if *sign == b'+' { value } else { -value });
            i += length;
        }
        Some(_) => return None,
    }
    if i != s.len() {
        return None;
    }
    let naive = make_ms(year, month, day, hour, minute, second, millis);
    match (has_time, offset) {
        (_, Some(offset)) => Some(naive - offset),
        (false, None) => Some(naive),
        (true, None) => local_to_utc(naive),
    }
}

/// `new Date(value)` pour une valeur JSON (nombre ou chaîne), puis validité.
pub fn date_from_value(v: Option<&Value>) -> Option<i64> {
    match v {
        Some(Value::Number(n)) => {
            let f = num_f64(n);
            (f.is_finite() && f.abs() <= MAX_TIME as f64).then(|| f.trunc() as i64)
        }
        Some(Value::String(s)) => date_parse(s),
        Some(Value::Null) => Some(0),
        Some(Value::Bool(b)) => Some(i64::from(*b)),
        _ => None,
    }
}

/* ------------------------------ Nombres (chaînes) ------------------------------ */

/// `Number(string)`.
pub fn number_from_string(raw: &str) -> f64 {
    let s = trim(raw);
    if s.is_empty() {
        return 0.0;
    }
    for (prefix, radix) in [("0x", 16), ("0X", 16), ("0o", 8), ("0O", 8), ("0b", 2), ("0B", 2)] {
        if let Some(rest) = s.strip_prefix(prefix) {
            if rest.is_empty() || !rest.chars().all(|c| c.is_digit(radix)) {
                return f64::NAN;
            }
            return rest.chars().fold(0.0, |acc, c| acc * f64::from(radix) + f64::from(c.to_digit(radix).unwrap_or(0)));
        }
    }
    let unsigned = s.strip_prefix(['+', '-']).unwrap_or(s);
    if unsigned == "Infinity" {
        return if s.starts_with('-') { f64::NEG_INFINITY } else { f64::INFINITY };
    }
    let bytes = unsigned.as_bytes();
    let mut i = 0;
    let mut mantissa_digits = 0;
    while i < bytes.len() && bytes[i].is_ascii_digit() {
        i += 1;
        mantissa_digits += 1;
    }
    if i < bytes.len() && bytes[i] == b'.' {
        i += 1;
        while i < bytes.len() && bytes[i].is_ascii_digit() {
            i += 1;
            mantissa_digits += 1;
        }
    }
    if mantissa_digits == 0 {
        return f64::NAN;
    }
    if i < bytes.len() && (bytes[i] == b'e' || bytes[i] == b'E') {
        i += 1;
        if i < bytes.len() && (bytes[i] == b'+' || bytes[i] == b'-') {
            i += 1;
        }
        let start = i;
        while i < bytes.len() && bytes[i].is_ascii_digit() {
            i += 1;
        }
        if i == start {
            return f64::NAN;
        }
    }
    if i != bytes.len() {
        return f64::NAN;
    }
    let text = if unsigned.starts_with('.') { format!("0{unsigned}") } else { unsigned.to_string() };
    let text = text.replace(".e", ".0e").replace(".E", ".0E");
    let value: f64 = text.trim_end_matches('.').parse().unwrap_or(f64::NAN);
    if s.starts_with('-') { -value } else { value }
}

/// `Number.parseInt(string, 10)`.
pub fn parse_int10(raw: &str) -> f64 {
    let s = raw.trim_start_matches(is_js_space);
    let (negative, rest) = match s.as_bytes().first() {
        Some(b'-') => (true, &s[1..]),
        Some(b'+') => (false, &s[1..]),
        _ => (false, s),
    };
    let digits: String = rest.chars().take_while(char::is_ascii_digit).collect();
    if digits.is_empty() {
        return f64::NAN;
    }
    let value: f64 = digits.parse().unwrap_or(f64::INFINITY);
    if negative { -value } else { value }
}

/* --------------------------------- URI et chemins --------------------------------- */

/// `decodeURIComponent` (None = URIError).
pub fn decode_uri_component(s: &str) -> Option<String> {
    let bytes = s.as_bytes();
    let mut out = Vec::with_capacity(bytes.len());
    let mut i = 0;
    while i < bytes.len() {
        if bytes[i] == b'%' {
            let hex = std::str::from_utf8(bytes.get(i + 1..i + 3)?).ok()?;
            if !hex.bytes().all(|b| b.is_ascii_hexdigit()) {
                return None;
            }
            out.push(u8::from_str_radix(hex, 16).ok()?);
            i += 3;
        } else {
            out.push(bytes[i]);
            i += 1;
        }
    }
    String::from_utf8(out).ok()
}

fn normalize_segments(path: &str, allow_above_root: bool) -> Vec<&str> {
    let mut out: Vec<&str> = Vec::new();
    for segment in path.split('/') {
        match segment {
            "" | "." => {}
            ".." => {
                if out.last().is_some_and(|last| *last != "..") {
                    out.pop();
                } else if allow_above_root {
                    out.push("..");
                }
            }
            other => out.push(other),
        }
    }
    out
}

/// `path.posix.normalize`.
pub fn posix_normalize(path: &str) -> String {
    if path.is_empty() {
        return ".".into();
    }
    let absolute = path.starts_with('/');
    let trailing = path.ends_with('/');
    let joined = normalize_segments(path, !absolute).join("/");
    if joined.is_empty() {
        return if absolute { "/".into() } else if trailing { "./".into() } else { ".".into() };
    }
    let joined = if trailing { format!("{joined}/") } else { joined };
    if absolute { format!("/{joined}") } else { joined }
}

/// `path.resolve(base, relative)` (base absolu).
pub fn resolve(base: &str, relative: &str) -> String {
    let combined = if relative.starts_with('/') { relative.to_string() } else { format!("{base}/{relative}") };
    format!("/{}", normalize_segments(&combined, false).join("/"))
}

/// `path.posix.extname`.
pub fn extname(path: &str) -> String {
    let trimmed = path.trim_end_matches('/');
    let base = trimmed.rsplit('/').next().unwrap_or("");
    if base == ".." {
        return String::new();
    }
    match base.rfind('.') {
        None | Some(0) => String::new(),
        Some(index) => base[index..].to_string(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dates_comme_v8() {
        // Valeurs relevées avec Node 26 (Europe/Zurich pour les heures locales).
        let utc_cases: &[(&str, Option<i64>)] = &[
            ("2026-09-03", Some(1_788_393_600_000)),
            ("2026-09-03T08:01:02.123456Z", Some(1_788_422_462_123)),
            ("2026-09-03T08:01:02Z", Some(1_788_422_462_000)),
            ("2026-09-03T08:01Z", Some(1_788_422_460_000)),
            ("2026-02-31", Some(1_772_496_000_000)),
            ("2026-09-03T24:00:00Z", Some(1_788_480_000_000)),
            ("2026-09-03T24:00:01Z", None),
            ("2026-09-03t08:01:02z", Some(1_788_422_462_000)),
            ("2026-09-03 08:01:02Z", Some(1_788_422_462_000)),
            ("2026-09-03T08:01:02+0200", Some(1_788_415_262_000)),
            ("2026-09-03T08:01:02+02:00", Some(1_788_415_262_000)),
            ("+002026-09-03T00:00:00Z", Some(1_788_393_600_000)),
            ("-000001-01-01T00:00:00Z", Some(-62_198_755_200_000)),
            ("2026", Some(1_767_225_600_000)),
            ("2026-09", Some(1_788_220_800_000)),
            ("Thu, 03 Sep 2026 08:00:00 GMT", Some(1_788_422_400_000)),
            ("not-a-date", None),
            ("2026-09-03T08:01:02.Z", None),
            ("2026-09-03T8:01:02Z", None),
            ("20260903", None),
            ("2026-13-01", None),
            ("2026-09-03T08:60:00Z", None),
            ("1970-01-01T00:00:00.1Z", Some(100)),
            ("2026-09-03T08:01:02.1234567891234Z", Some(1_788_422_462_123)),
        ];
        for (input, expected) in utc_cases {
            assert_eq!(date_parse(input), *expected, "{input}");
        }
        assert_eq!(iso(8_640_000_000_000_000), "+275760-09-13T00:00:00.000Z");
        assert_eq!(iso(-62_198_755_200_000), "-000001-01-01T00:00:00.000Z");
        assert_eq!(iso(1_788_422_462_123), "2026-09-03T08:01:02.123Z");
    }

    #[test]
    fn json_comme_javascript() {
        let value: Value = serde_json::from_str(r#"{"b":1,"10":2,"a":[-0,1e21,1e-7,2.5,2.0,123456789012345678901],"2":"\u0001é\n","01":true}"#).unwrap();
        assert_eq!(
            stringify(&value),
            r#"{"2":"\u0001é\n","10":2,"b":1,"a":[0,1e+21,1e-7,2.5,2,123456789012345680000],"01":true}"#
        );
    }

    #[test]
    fn chemins_comme_node() {
        for (input, expected) in [("a.js", ".js"), ("a.", "."), ("...", "."), ("..", ""), (".bashrc", ""), ("a/b.c/", ".c"), ("x/.y", ""), ("a..", "."), ("dir/", ""), ("", "")] {
            assert_eq!(extname(input), expected, "{input}");
        }
        assert_eq!(posix_normalize("recipe-images/../x"), "x");
        assert_eq!(posix_normalize("recipe-images/../../x"), "../x");
        assert_eq!(resolve("/srv/dist", "a/../../b"), "/srv/b");
        assert_eq!(decode_uri_component("%E2%82%AC"), Some("€".into()));
        assert_eq!(decode_uri_component("%E2%82"), None);
        assert_eq!(decode_uri_component("%zz"), None);
    }

    #[test]
    fn nombres_comme_javascript() {
        assert_eq!(number_from_string(" 42 "), 42.0);
        assert_eq!(number_from_string("0x10"), 16.0);
        assert_eq!(number_from_string("1e3"), 1000.0);
        assert!(number_from_string("12abc").is_nan());
        assert_eq!(number_from_string("5."), 5.0);
        assert_eq!(parse_int10(" 12px"), 12.0);
        assert!(parse_int10("px").is_nan());
        assert_eq!(parse_int10("-5"), -5.0);
    }
}
