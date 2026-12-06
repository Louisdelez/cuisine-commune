//! Clés de recherche, identiques à `searchKey` de `src/lib/recipeSearch.ts` :
//! minuscules, œ → oe, æ → ae, ß → ss, décomposition NFD, accents U+0300–U+036F retirés,
//! toute suite de caractères qui n’est ni lettre (\p{L}) ni chiffre (\p{N}) → un espace.
use unicode_general_category::{get_general_category, GeneralCategory as G};
use unicode_normalization::UnicodeNormalization;

fn lettre_ou_chiffre(c: char) -> bool {
    matches!(
        get_general_category(c),
        G::UppercaseLetter | G::LowercaseLetter | G::TitlecaseLetter | G::ModifierLetter | G::OtherLetter
            | G::DecimalNumber | G::LetterNumber | G::OtherNumber
    )
}

/// `searchKey` : la clé de recherche d’un texte.
pub fn cle(texte: &str) -> String {
    let minuscules = texte.to_lowercase().replace('œ', "oe").replace('æ', "ae").replace('ß', "ss");
    let mut sortie = String::with_capacity(minuscules.len());
    let mut separation = false;
    for c in minuscules.nfd() {
        if ('\u{300}'..='\u{36f}').contains(&c) {
            continue;
        }
        if lettre_ou_chiffre(c) {
            if separation && !sortie.is_empty() {
                sortie.push(' ');
            }
            separation = false;
            sortie.push(c);
        } else {
            separation = true;
        }
    }
    sortie
}

/// `searchTokens` : les mots d’une requête.
pub fn mots(requete: &str) -> Vec<String> {
    cle(requete).split(' ').filter(|m| !m.is_empty()).map(str::to_owned).collect()
}

/// `startsAWord` : `phrase` commence-t-elle un mot de `texte` (tous deux déjà en clé) ?
pub fn commence_un_mot(texte: &str, phrase: &str) -> bool {
    if phrase.is_empty() {
        return false;
    }
    let mut depart = 0;
    while let Some(position) = texte[depart..].find(phrase) {
        let index = depart + position;
        if index == 0 || texte.as_bytes()[index - 1] == b' ' {
            return true;
        }
        depart = index + texte[index..].chars().next().map_or(1, char::len_utf8);
    }
    false
}

/// `mentionsIngredient` : un ingrédient à éviter, saisi librement, apparaît-il dans ce texte ?
pub fn mentionne(texte: &str, ingredient: &str) -> bool {
    let aiguille = cle(ingredient);
    !aiguille.is_empty() && commence_un_mot(&cle(texte), &aiguille)
}

/// `normalizeText` de `src/lib/text.ts` : NFD, accents retirés, minuscules, espaces aux bords retirés.
pub fn normaliser(texte: &str) -> String {
    let sans_accents: String = texte.nfd().filter(|c| !('\u{300}'..='\u{36f}').contains(c)).collect();
    sans_accents.to_lowercase().trim().to_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cles_courantes() {
        assert_eq!(cle("Bœuf"), "boeuf");
        assert_eq!(cle("Œufs brouillés"), "oeufs brouilles");
        assert_eq!(cle("l’ail"), "l ail");
        assert_eq!(cle("Pot-au-feu"), "pot au feu");
        assert_eq!(cle("  plusieurs   espaces  "), "plusieurs espaces");
        assert!(mentionne("Œufs frais", "oeuf"));
        assert!(!mentionne("Bœuf haché", "oeuf"));
    }
}
