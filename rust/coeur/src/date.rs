//! Dates civiles (jour local, sans heure) et semaines ISO, comme `src/lib/date.ts` (date-fns).
use std::fmt;

#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Jour {
    /// Jours écoulés depuis le 1er janvier 1970.
    n: i64,
}

fn jours_depuis_civil(annee: i64, mois: i64, jour: i64) -> i64 {
    // Algorithme de Howard Hinnant (calendrier grégorien proleptique).
    let a = if mois <= 2 { annee - 1 } else { annee };
    let ere = if a >= 0 { a } else { a - 399 } / 400;
    let annee_ere = a - ere * 400;
    let m = if mois > 2 { mois - 3 } else { mois + 9 };
    let jour_annee = (153 * m + 2) / 5 + jour - 1;
    let jour_ere = annee_ere * 365 + annee_ere / 4 - annee_ere / 100 + jour_annee;
    ere * 146_097 + jour_ere - 719_468
}

fn civil_depuis_jours(n: i64) -> (i64, i64, i64) {
    let z = n + 719_468;
    let ere = if z >= 0 { z } else { z - 146_096 } / 146_097;
    let jour_ere = z - ere * 146_097;
    let annee_ere = (jour_ere - jour_ere / 1460 + jour_ere / 36_524 - jour_ere / 146_096) / 365;
    let jour_annee = jour_ere - (365 * annee_ere + annee_ere / 4 - annee_ere / 100);
    let mp = (5 * jour_annee + 2) / 153;
    let jour = jour_annee - (153 * mp + 2) / 5 + 1;
    let mois = if mp < 10 { mp + 3 } else { mp - 9 };
    let annee = annee_ere + ere * 400 + i64::from(mois <= 2);
    (annee, mois, jour)
}

impl Jour {
    pub fn new(annee: i64, mois: i64, jour: i64) -> Self {
        Jour { n: jours_depuis_civil(annee, mois, jour) }
    }

    /// Lit « aaaa-mm-jj ».
    pub fn lire(texte: &str) -> Option<Self> {
        let mut parties = texte.get(0..10)?.split('-');
        let annee = parties.next()?.parse().ok()?;
        let mois = parties.next()?.parse().ok()?;
        let jour = parties.next()?.parse().ok()?;
        if !(1..=12).contains(&mois) || !(1..=31).contains(&jour) {
            return None;
        }
        let date = Jour::new(annee, mois, jour);
        (date.civil() == (annee, mois, jour)).then_some(date)
    }

    pub fn civil(self) -> (i64, i64, i64) {
        civil_depuis_jours(self.n)
    }

    /// Nombre de jours de `autre` à `self`.
    pub fn ecart(self, autre: Jour) -> i64 {
        self.n - autre.n
    }

    pub fn plus(self, jours: i64) -> Self {
        Jour { n: self.n + jours }
    }

    /// 1 = lundi … 7 = dimanche.
    pub fn jour_iso(self) -> i64 {
        (self.n + 3).rem_euclid(7) + 1
    }

    pub fn debut_semaine_iso(self) -> Self {
        self.plus(1 - self.jour_iso())
    }

    /// (année ISO, numéro de semaine ISO).
    pub fn semaine_iso(self) -> (i64, i64) {
        let jeudi = self.plus(4 - self.jour_iso());
        let (annee, _, _) = jeudi.civil();
        let premier = Jour::new(annee, 1, 1);
        (annee, (jeudi.n - premier.n) / 7 + 1)
    }

    /// `getWeekKey` : « 2026-W50 ».
    pub fn cle_semaine(self) -> String {
        let (annee, semaine) = self.semaine_iso();
        format!("{annee}-W{semaine:02}")
    }

    /// Les sept jours de la semaine ISO de ce jour.
    pub fn jours_de_la_semaine(self) -> Vec<Jour> {
        let lundi = self.debut_semaine_iso();
        (0..7).map(|i| lundi.plus(i)).collect()
    }

    pub fn debut_du_mois(self) -> Self {
        let (a, m, _) = self.civil();
        Jour::new(a, m, 1)
    }

    pub fn fin_du_mois(self) -> Self {
        let (a, m, _) = self.civil();
        let (a2, m2) = if m == 12 { (a + 1, 1) } else { (a, m + 1) };
        Jour::new(a2, m2, 1).plus(-1)
    }
}

impl fmt::Display for Jour {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let (a, m, j) = self.civil();
        write!(f, "{a:04}-{m:02}-{j:02}")
    }
}

/// `getSlotKey` : « 2026-12-07:lunch », ou « 2026-12-07:snack:2 » pour goûters et desserts.
pub fn cle_creneau(jour: Jour, moment: &str, occurrence: u32) -> String {
    if moment == "snack" || moment == "dessert" {
        format!("{jour}:{moment}:{}", occurrence + 1)
    } else {
        format!("{jour}:{moment}")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn semaines_iso() {
        assert_eq!(Jour::new(2026, 12, 7).cle_semaine(), "2026-W50");
        assert_eq!(Jour::new(2026, 12, 13).cle_semaine(), "2026-W50");
        assert_eq!(Jour::new(2027, 1, 1).cle_semaine(), "2026-W53");
        assert_eq!(Jour::new(2021, 1, 3).cle_semaine(), "2020-W53");
        assert_eq!(Jour::new(2026, 12, 10).jour_iso(), 4);
        assert_eq!(Jour::lire("2026-02-30"), None);
        assert_eq!(Jour::new(2026, 12, 31).plus(1).to_string(), "2027-01-01");
        assert_eq!(Jour::new(2024, 2, 10).fin_du_mois().to_string(), "2024-02-29");
    }
}
