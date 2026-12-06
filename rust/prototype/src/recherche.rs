//! Recherche dans le catalogue, mêmes règles que `src/lib/recipeSearch.ts` :
//! accents, casse et ligatures ignorés (« oeuf » = « œuf »), apostrophes et tirets = espace,
//! plusieurs mots (tous présents), un mot doit commencer un mot de la recette, le titre compte
//! plus que le reste.

/// Ramène un texte à sa clé de recherche : minuscules, sans accents ni ligatures, ponctuation
/// remplacée par un espace, espaces simples.
pub fn cle(texte: &str) -> String {
    let mut sortie = String::with_capacity(texte.len());
    let mut espace = true;
    for c in texte.chars().flat_map(char::to_lowercase) {
        let plie: &str = match c {
            'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' | 'ā' | 'ă' | 'ą' => "a",
            'æ' => "ae",
            'ç' | 'ć' | 'č' => "c",
            'ď' | 'đ' => "d",
            'è' | 'é' | 'ê' | 'ë' | 'ē' | 'ė' | 'ę' | 'ě' => "e",
            'ğ' => "g",
            'ì' | 'í' | 'î' | 'ï' | 'ī' | 'į' | 'ı' => "i",
            'ł' => "l",
            'ñ' | 'ń' | 'ň' => "n",
            'ò' | 'ó' | 'ô' | 'õ' | 'ö' | 'ø' | 'ō' | 'ő' => "o",
            'œ' => "oe",
            'ř' => "r",
            'ś' | 'š' | 'ş' => "s",
            'ß' => "ss",
            'ť' | 'ţ' => "t",
            'ù' | 'ú' | 'û' | 'ü' | 'ū' | 'ů' | 'ű' => "u",
            'ý' | 'ÿ' => "y",
            'ź' | 'ż' | 'ž' => "z",
            _ => "",
        };
        if !plie.is_empty() {
            sortie.push_str(plie);
            espace = false;
        } else if c.is_alphanumeric() {
            sortie.push(c);
            espace = false;
        } else if ('\u{300}'..='\u{36f}').contains(&c) {
            // Accent combinant isolé : ignoré.
        } else if !espace {
            sortie.push(' ');
            espace = true;
        }
    }
    if sortie.ends_with(' ') {
        sortie.pop();
    }
    sortie
}

/// Mots cherchés, déjà passés par `cle`.
pub fn mots(requete: &str) -> Vec<String> {
    cle(requete).split(' ').filter(|m| !m.is_empty()).map(str::to_owned).collect()
}

/// Vrai si `mot` commence un mot de `texte` (les deux passés par `cle`).
pub fn commence_un_mot(texte: &str, mot: &str) -> bool {
    if mot.is_empty() {
        return false;
    }
    let mut depart = 0;
    while let Some(position) = texte[depart..].find(mot) {
        let index = depart + position;
        if index == 0 || texte.as_bytes()[index - 1] == b' ' {
            return true;
        }
        depart = index + texte[index..].chars().next().map_or(1, char::len_utf8);
    }
    false
}

/// Pertinence d’une recette (titre, puis tout le reste) : 0 si un mot manque.
pub fn score(titre: &str, tout: &str, mots: &[String]) -> u32 {
    if mots.is_empty() {
        return 1;
    }
    let mut total = 0;
    for mot in mots {
        if commence_un_mot(titre, mot) {
            total += 10;
        } else if commence_un_mot(tout, mot) {
            total += 3;
        } else {
            return 0;
        }
    }
    if titre.starts_with(&mots.join(" ")) {
        total += 5;
    }
    total
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn plie_les_accents_et_les_ligatures() {
        assert_eq!(cle("Bœuf"), "boeuf");
        assert_eq!(cle("Œufs brouillés"), "oeufs brouilles");
        assert_eq!(cle("l’ail"), cle("l'ail"));
        assert_eq!(cle("Pot-au-feu"), "pot au feu");
        assert_eq!(cle("Hambāgu familial — crevette"), "hambagu familial crevette");
        assert_eq!(mots("  biryani   mouton "), vec!["biryani", "mouton"]);
    }

    #[test]
    fn un_mot_commence_un_mot() {
        assert!(commence_un_mot("oeufs frais", "oeuf"));
        assert!(!commence_un_mot("boeuf hache", "oeuf"));
        assert!(!commence_un_mot("banh chuoi caramen", "ramen"));
        assert!(commence_un_mot("ramen froid", "ramen"));
    }

    #[test]
    fn le_titre_passe_devant() {
        let m = mots("boeuf");
        assert!(score("galbi jjim cotes de boeuf", "galbi jjim cotes de boeuf coree", &m) > score("juk", "juk riz boeuf", &m));
        assert_eq!(score("pad thai", "pad thai tamarin", &m), 0);
    }
}
