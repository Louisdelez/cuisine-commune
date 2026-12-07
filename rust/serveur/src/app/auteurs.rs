//! Photos de profil partout (finitions de l'étape 5) : le nom d'utilisateur et la photo de profil
//! de l'auteur accompagnent les publications, stories, commentaires et notifications que la
//! nouvelle application affiche.
//!
//! Les routes existantes (`/api/social/…`) gardent exactement leurs réponses (suite de contrat) :
//! la nouvelle application lit ces données par des routes nouvelles, de même forme, où chaque
//! objet reçoit en plus `authorUsername` et `authorPhotoUrl` (`actorUsername` et `actorPhotoUrl`
//! pour l'activité), `null` sans profil, sans nom d'utilisateur ou sans photo.
//!
//! - `GET /api/v2/fil`, `GET /api/v2/publications/<id>` (voir `fil.rs`) ;
//! - `GET /api/v2/stories` : comme `GET /api/social/stories` ;
//! - `GET /api/v2/commentaires?target=&before=` : comme `GET /api/social/comments` ;
//! - `GET /api/v2/activite` : comme `GET /api/social/activity`.
use super::*;
use sqlx::Row;
use std::collections::HashMap;

/// Nom d'utilisateur et fichier de la photo de profil d'un compte.
#[derive(Clone, Debug, Default, PartialEq)]
pub(crate) struct Profil {
    pub username: Option<String>,
    pub photo_file: Option<String>,
}

impl Repository {
    /// Profils des comptes demandés (identifiants de comptes ; les autres sont ignorés).
    pub(crate) async fn profils_auteurs(&self, ids: &[&str]) -> AppResult<HashMap<String, Profil>> {
        let mut uuids: Vec<Uuid> = ids.iter().filter_map(|i| Uuid::parse_str(i).ok()).collect();
        uuids.sort_unstable();
        uuids.dedup();
        if uuids.is_empty() {
            return Ok(HashMap::new());
        }
        let lignes = sqlx::query("SELECT user_id, username, photo_file FROM cuisine.profiles WHERE user_id = ANY($1::uuid[])").bind(&uuids).fetch_all(&self.pool).await?;
        let mut sortie = HashMap::new();
        for ligne in &lignes {
            let id: Uuid = ligne.try_get("user_id")?;
            sortie.insert(id.to_string(), Profil { username: ligne.try_get("username")?, photo_file: ligne.try_get("photo_file")? });
        }
        Ok(sortie)
    }
}

/// Ajoute `<prefixe>Username` et `<prefixe>PhotoUrl` à chaque objet, d'après son `<prefixe>Id`.
pub(crate) fn completer(objets: &mut [Value], prefixe: &str, profils: &HashMap<String, Profil>) {
    let (cle_id, cle_nom, cle_photo) = (format!("{prefixe}Id"), format!("{prefixe}Username"), format!("{prefixe}PhotoUrl"));
    for objet in objets.iter_mut() {
        let Some(map) = objet.as_object_mut() else { continue };
        let profil = map.get(&cle_id).and_then(Value::as_str).and_then(|id| profils.get(id)).cloned().unwrap_or_default();
        map.insert(cle_nom.clone(), profil.username.map_or(Value::Null, Value::from));
        map.insert(cle_photo.clone(), profil.photo_file.map_or(Value::Null, |f| format!("/uploads/{f}").into()));
    }
}

impl App {
    /// Complète des objets JSON (`authorId` ou `actorId`) avec le profil de leur auteur.
    pub(super) async fn avec_auteurs(&self, mut objets: Vec<Value>, prefixe: &str) -> AppResult<Vec<Value>> {
        let cle = format!("{prefixe}Id");
        let ids: Vec<String> = objets.iter().filter_map(|o| o.get(&cle).and_then(Value::as_str).map(str::to_owned)).collect();
        let refs: Vec<&str> = ids.iter().map(String::as_str).collect();
        let profils = self.repo.profils_auteurs(&refs).await?;
        completer(&mut objets, prefixe, &profils);
        Ok(objets)
    }

    /// Routes `/api/v2/stories`, `/api/v2/commentaires`, `/api/v2/activite` ; `None` sinon.
    pub(super) async fn route_auteurs(&self, ctx: &Ctx, p: &str, method: &Method) -> AppResult<Option<Response<Body>>> {
        if !matches!(p, "/api/v2/stories" | "/api/v2/commentaires" | "/api/v2/activite") {
            return Ok(None);
        }
        if method != Method::GET && method != Method::HEAD {
            return Err(HttpError::method_not_allowed("GET, OPTIONS").into());
        }
        match p {
            "/api/v2/stories" => {
                self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des stories.")?;
                self.prune().await?;
                let (rows, has_more) = self.repo.list_stories(js::now_ms(), self.cfg.max_stories_returned).await?;
                let stories = self.avec_auteurs(rows.iter().map(story_json).collect(), "author").await?;
                Ok(Some(json_response(200, &json!({ "stories": stories, "hasMore": has_more, "serverTime": js::now_iso() }), &[])))
            }
            "/api/v2/commentaires" => {
                self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
                let (target, _) = parse_content_target(ctx.param("target"))?;
                let before = parse_before(ctx.param("before"));
                let (rows, has_more) = self.repo.list_comments(&target, before, 50).await?;
                let comments = self.avec_auteurs(rows.iter().map(comment_json).collect(), "author").await?;
                Ok(Some(json_response(200, &json!({ "comments": comments, "hasMore": has_more }), &[])))
            }
            _ => {
                let auth = self.authenticate(ctx).await?;
                let rows = self.repo.activity(&auth.session.user.id, 60).await?;
                let activity = self.avec_auteurs(rows.iter().map(activity_json).collect(), "actor").await?;
                Ok(Some(json_response(200, &json!({ "activity": activity }), &[])))
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const A: &str = "0f8e2c4a-1b2c-4d3e-8f9a-0123456789ab";
    const B: &str = "1f8e2c4a-1b2c-4d3e-8f9a-0123456789ab";

    #[test]
    fn objets_completes() {
        let mut profils = HashMap::new();
        profils.insert(A.to_string(), Profil { username: Some("anne".into()), photo_file: Some("x.webp".into()) });
        profils.insert(B.to_string(), Profil { username: Some("bruno".into()), photo_file: None });
        let mut objets = vec![json!({ "authorId": A }), json!({ "authorId": B }), json!({ "authorId": "ancien-1" }), json!({ "authorId": null })];
        completer(&mut objets, "author", &profils);
        assert_eq!(objets[0], json!({ "authorId": A, "authorUsername": "anne", "authorPhotoUrl": "/uploads/x.webp" }));
        assert_eq!(objets[1], json!({ "authorId": B, "authorUsername": "bruno", "authorPhotoUrl": null }));
        assert_eq!(objets[2], json!({ "authorId": "ancien-1", "authorUsername": null, "authorPhotoUrl": null }));
        assert_eq!(objets[3]["authorPhotoUrl"], Value::Null);
        let mut activite = vec![json!({ "actorId": A, "type": "like" })];
        completer(&mut activite, "actor", &profils);
        assert_eq!(activite[0]["actorPhotoUrl"], "/uploads/x.webp");
        assert_eq!(activite[0]["actorUsername"], "anne");
    }

    /// Avec une base jetable (`CUISINE_TEST_DATABASE_URL`, voir `outils/essai-fil.sh`) : profils
    /// lus en une requête, comptes sans profil absents, identifiants invalides ignorés.
    #[tokio::test]
    async fn profils_des_auteurs() {
        let Ok(url) = std::env::var("CUISINE_TEST_DATABASE_URL") else {
            eprintln!("profils_des_auteurs ignoré : CUISINE_TEST_DATABASE_URL absent");
            return;
        };
        let repo = Repository::connect(&url).await.expect("base d'essai");
        let suffixe = &Uuid::new_v4().simple().to_string()[..8];
        let mut ids = Vec::new();
        for nom in ["avec", "sans"] {
            let email = format!("auteur-{nom}-{suffixe}@example.test");
            let (user, _, _) = repo.create_user(&email, nom, Some("x"), None, "create", &sha256_hex(&email)).await.expect("compte");
            ids.push(user.id);
        }
        let pseudo = format!("auteur.{suffixe}");
        repo.modifier_profil(&ids[0], None, Some(&pseudo), None).await.unwrap();
        let fichier = format!("{}.webp", Uuid::new_v4());
        repo.changer_photo_profil(&ids[0], Some((&fichier, 10))).await.unwrap();
        let profils = repo.profils_auteurs(&[ids[0].as_str(), ids[1].as_str(), ids[0].as_str(), "pas-un-uuid"]).await.unwrap();
        assert_eq!(profils.len(), 1, "le compte sans profil n'apparaît pas");
        assert_eq!(profils[&ids[0]], Profil { username: Some(pseudo), photo_file: Some(fichier) });
        assert!(repo.profils_auteurs(&[]).await.unwrap().is_empty());
        repo.close().await;
    }
}
