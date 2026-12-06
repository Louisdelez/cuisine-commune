//! Publication ouverte seule (`/p/<id>` : publication d’un compte, ou recette d’un compte pays)
//! et actions sociales de la fiche recette (J’aime et commentaires de `recipe:<id>`).
use super::couches::{ouvrir, Couche, Couches};
use super::etat::{self, aimer, engagement, publication, use_social};
use super::fil::Carte;
use super::icones::ico;
use super::pays::{compteur, debut_journee, maintenant, PublicationPays};
use super::stories::{anneau, use_groupes};
use super::Item;
use crate::{Etat, Haut};
use dioxus::prelude::*;

#[component]
pub fn Publication(id: String) -> Element {
    let _ = use_social();
    let etat = use_context::<Etat>();
    let groupes = use_groupes();
    let est_recette = id_de_recette(&id);
    let post = use_resource(use_reactive!(|id| async move {
        if id_de_recette(&id) { Ok(None) } else { publication(&id).await.map(Some) }
    }));
    let index = etat.index.read().clone();
    let item: Result<Option<Item>, String> = if est_recette {
        match index.trouver(&id) {
            Some(l) => Ok(Some(Item::Pays(PublicationPays { id: format!("lien-{}", l.id), pays: l.pays.clone(), ligne: l, cree: debut_journee(maintenant()).get_time() }))),
            None if etat.index.read().a(&crate::catalogue::pays_de(&id)) => Err("Cette publication n’existe pas ou plus.".into()),
            None => Ok(None),
        }
    } else {
        match post.read().clone() {
            None => Ok(None),
            Some(Ok(Some(p))) => Ok(Some(Item::Membre { ligne: p.recipe_id.as_deref().and_then(|r| index.trouver(r)), post: p })),
            Some(Ok(None)) => Ok(None),
            Some(Err(e)) => Err(e),
        }
    };
    let cible_vue = item.as_ref().ok().and_then(|i| i.as_ref().map(Item::cible));
    use_effect(use_reactive!(|cible_vue| if let Some(c) = cible_vue { etat::demander_engagement([c]) }));
    let masque = matches!(&item, Ok(Some(Item::Membre { post, .. })) if etat::masque(&format!("post:{}", post.id), Some(&post.author_id)));
    rsx! {
        div { class: "publication-seule",
            Haut { titre: "Publication", retour: true }
            div { class: "defile",
                match item {
                    Ok(Some(_)) if masque => rsx! { div { class: "message-plein", h2 { "Publication masquée" } p { "Vous avez signalé ce contenu : il est masqué pour vous." } } },
                    Ok(Some(i)) => rsx! { Carte { key: "{i.cle()}", anneau: anneau(&groupes(), &i.groupe()), item: i, position: 0 } },
                    Ok(None) => rsx! { p { class: "attente", "Chargement…" } },
                    Err(e) => rsx! { div { class: "message-plein", {ico("avertissement", "")} h2 { "Publication indisponible" } p { "{e}" } } },
                }
            }
            Couches {}
        }
    }
}

/// « jp-001-… » : recette d’un compte pays ; sinon identifiant de publication.
fn id_de_recette(id: &str) -> bool {
    id.len() > 3 && id.as_bytes()[2] == b'-'
}

/// J’aime et commentaires d’une recette, à gauche du bouton partager de la fiche.
#[component]
pub fn ActionsRecette(id: String) -> Element {
    let compte = use_social();
    let cible = format!("recipe:{id}");
    let c1 = cible.clone();
    use_effect(use_reactive!(|c1| etat::demander_engagement([c1])));
    let eng = engagement(&cible);
    let c2 = cible.clone();
    let c3 = cible.clone();
    rsx! {
        button { class: if eng.liked { "act aime" } else { "act" }, "aria-pressed": "{eng.liked}", "aria-label": if eng.liked { "Je n’aime plus" } else { "J’aime" }, "data-aimer": "",
            onclick: move |_| aimer(compte, c2.clone(), None),
            {ico("coeur", "")}
            if eng.likes > 0 { span { class: "c", "{compteur(eng.likes)}" } }
        }
        button { class: "act", "aria-label": "Commentaires", "data-commenter": "",
            onclick: move |_| ouvrir(Couche::Commentaires { cible: c3.clone(), auteur_publication: None }),
            {ico("bulle", "")}
            if eng.comments > 0 { span { class: "c", "{compteur(eng.comments)}" } }
        }
        Couches {}
    }
}
