//! Étape 5 de la refonte, lot 5 : profil (nom d'utilisateur, bio, photo de profil), listes
//! d'abonnés et d'abonnements, recherche de comptes, blocage d'un compte.
//!
//! Routes nouvelles, réservées à la nouvelle application (`rust/appli`), et tables nouvelles
//! (`server/migrations/009_profils_et_blocages.sql`). Deux comportements existants changent, côté
//! serveur Rust seulement : le fil `/api/v2/fil` ne montre plus les comptes que la personne a
//! bloqués, et `POST /api/social/follows` refuse un abonnement entre deux comptes dont l'un a
//! bloqué l'autre.
//!
//! - `GET /api/v2/profil?compte=<user:uuid | country:CC | nom d'utilisateur>` : profil complet
//!   (nom, nom d'utilisateur, bio, photo, compteurs réels, abonnement et blocage par la personne
//!   connectée). Un compte qui a bloqué la personne connectée est introuvable pour elle.
//! - `PUT /api/v2/profil` `{ name?, username?, bio? }` : modifie son propre profil. Le nom est
//!   recopié sur ses publications, stories et commentaires.
//! - `PUT /api/v2/profil/photo` `{ photoDataUrl }` (carrée ou 4:5, 2 Mo au plus, mêmes contrôles
//!   que les publications) ; `DELETE /api/v2/profil/photo`. La photo est servie sous `/uploads/`.
//! - `GET /api/v2/abonnes?compte=<user:uuid | country:CC>&liste=abonnes|abonnements&offset=<n>`.
//! - `GET /api/v2/comptes?q=<texte>` : recherche par nom d'utilisateur (début) ou par nom.
//! - `GET /api/v2/blocages`, `POST /api/v2/blocages` `{ target: "user:<uuid>" }`,
//!   `DELETE /api/v2/blocages?target=user:<uuid>`.
use super::*;
use sqlx::postgres::PgRow;
use sqlx::Row;

pub const PROFILE_PHOTO_RATIO: f64 = 1.0;
const MAX_BLOCAGES: i32 = 1_000;
const PAR_PAGE: i64 = 50;

static NOM_UTILISATEUR: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^[a-z0-9_](?:[a-z0-9_.]{0,28}[a-z0-9_])?$").unwrap());

/// Compte tel que le profil et les listes le montrent.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct CompteRow {
    pub id: String,
    pub name: String,
    pub username: Option<String>,
    pub bio: String,
    pub photo_file: Option<String>,
}

fn row_compte(row: &PgRow) -> Result<CompteRow, sqlx::Error> {
    Ok(CompteRow {
        id: row.try_get::<Uuid, _>("id")?.to_string(),
        name: row.try_get("name")?,
        username: row.try_get("username")?,
        bio: row.try_get::<Option<String>, _>("bio")?.unwrap_or_default(),
        photo_file: row.try_get("photo_file")?,
    })
}

fn photo_url(fichier: Option<&String>) -> Value {
    fichier.map_or(Value::Null, |f| format!("/uploads/{f}").into())
}

fn compte_json(c: &CompteRow) -> Value {
    json!({
        "target": format!("user:{}", c.id), "id": c.id, "name": c.name, "username": c.username,
        "photoUrl": photo_url(c.photo_file.as_ref()),
    })
}

fn unique_violation(error: &sqlx::Error) -> bool {
    error.as_database_error().and_then(|e| e.code()).is_some_and(|code| code == "23505")
}

/// Nom d'utilisateur saisi : minuscules, chiffres, points et tirets bas, 30 caractères au plus,
/// sans point au début, à la fin ni deux à la suite. `cuisine.…` est réservé aux comptes pays.
pub(crate) fn lire_nom_utilisateur(value: &Value) -> Result<String, HttpError> {
    let Value::String(texte) = value else { return Err(HttpError::bad_request("Nom d’utilisateur invalide.")) };
    let nom = js::trim(texte).trim_start_matches('@').to_lowercase();
    if nom.is_empty() {
        return Err(HttpError::bad_request("Le nom d’utilisateur est requis."));
    }
    if !NOM_UTILISATEUR.is_match(&nom) || nom.contains("..") {
        return Err(HttpError::bad_request(
            "Le nom d’utilisateur ne peut contenir que des lettres sans accent, des chiffres, des points et des tirets bas (30 caractères au plus, sans point au début ni à la fin).",
        ));
    }
    if nom == "cuisine" || nom.starts_with("cuisine.") || nom == "cuisinecommune" || nom == "cuisine_commune" {
        return Err(HttpError::bad_request("Ce nom d’utilisateur est réservé."));
    }
    Ok(nom)
}

/// Compte demandé par `?compte=` : cible d'abonnement, ou nom d'utilisateur.
#[derive(Debug, PartialEq)]
pub(crate) enum Demande {
    Cible(String),
    Nom(String),
}

pub(crate) fn lire_compte(value: Option<&str>) -> Result<Demande, HttpError> {
    let invalide = || HttpError::bad_request("Compte invalide.");
    let value = value.map(js::trim).filter(|v| !v.is_empty()).ok_or_else(invalide)?;
    if value.starts_with("user:") || value.starts_with("country:") {
        return parse_follow_target(Some(value)).map(Demande::Cible);
    }
    let nom = value.trim_start_matches('@').to_lowercase();
    if js::len16(&nom) > 30 || !NOM_UTILISATEUR.is_match(&nom) {
        return Err(invalide());
    }
    Ok(Demande::Nom(nom))
}

/// `%`, `_` et `\` pris à la lettre dans un motif `LIKE`.
fn echapper_like(texte: &str) -> String {
    texte.chars().flat_map(|c| if matches!(c, '%' | '_' | '\\') { vec!['\\', c] } else { vec![c] }).collect()
}

const SELECT_COMPTE: &str = "SELECT u.id, u.name, p.username, p.bio, p.photo_file FROM cuisine.users u LEFT JOIN cuisine.profiles p ON p.user_id = u.id";

impl Repository {
    pub(crate) async fn compte(&self, id: &str) -> AppResult<Option<CompteRow>> {
        let ligne = sqlx::query(sqlx::AssertSqlSafe(format!("{SELECT_COMPTE} WHERE u.id = $1::uuid"))).bind(id).fetch_optional(&self.pool).await?;
        Ok(ligne.as_ref().map(row_compte).transpose()?)
    }

    pub(crate) async fn compte_par_nom(&self, nom: &str) -> AppResult<Option<CompteRow>> {
        let ligne = sqlx::query(sqlx::AssertSqlSafe(format!("{SELECT_COMPTE} WHERE p.username = $1"))).bind(nom).fetch_optional(&self.pool).await?;
        Ok(ligne.as_ref().map(row_compte).transpose()?)
    }

    /// Modifie nom, nom d'utilisateur et bio (`None` : inchangé). Le nom est recopié sur les
    /// publications, stories et commentaires du compte.
    pub(crate) async fn modifier_profil(&self, id: &str, nom: Option<&str>, nom_utilisateur: Option<&str>, bio: Option<&str>) -> AppResult<()> {
        let mut tx = self.pool.begin().await?;
        if let Some(nom) = nom {
            sqlx::query("UPDATE cuisine.users SET name = $2, updated_at = now() WHERE id = $1::uuid").bind(id).bind(nom).execute(&mut *tx).await?;
            for table in ["posts", "stories", "social_comments"] {
                sqlx::query(sqlx::AssertSqlSafe(format!("UPDATE cuisine.{table} SET author_name = $2 WHERE user_id = $1::uuid AND author_name <> $2")))
                    .bind(id)
                    .bind(nom)
                    .execute(&mut *tx)
                    .await?;
            }
        }
        if nom_utilisateur.is_some() || bio.is_some() {
            let resultat = sqlx::query(
                "
        INSERT INTO cuisine.profiles(user_id, username, bio) VALUES ($1::uuid, $2, coalesce($3, ''))
        ON CONFLICT (user_id) DO UPDATE SET
          username = coalesce($2, cuisine.profiles.username),
          bio = coalesce($3, cuisine.profiles.bio),
          updated_at = now()
      ",
            )
            .bind(id)
            .bind(nom_utilisateur)
            .bind(bio)
            .execute(&mut *tx)
            .await;
            if let Err(erreur) = resultat {
                if unique_violation(&erreur) {
                    return Err(HttpError::new(409, "Ce nom d’utilisateur est déjà pris.").with_code("username_taken").into());
                }
                return Err(erreur.into());
            }
        }
        tx.commit().await?;
        Ok(())
    }

    /// Nouvelle photo de profil ; renvoie l'ancienne, à effacer du disque.
    pub(crate) async fn changer_photo_profil(&self, id: &str, fichier: Option<(&str, i32)>) -> AppResult<Option<String>> {
        let mut tx = self.pool.begin().await?;
        let ancienne: Option<String> = sqlx::query("SELECT photo_file FROM cuisine.profiles WHERE user_id = $1::uuid FOR UPDATE")
            .bind(id)
            .fetch_optional(&mut *tx)
            .await?
            .map(|ligne| ligne.try_get::<Option<String>, _>("photo_file"))
            .transpose()?
            .flatten();
        sqlx::query(
            "
        INSERT INTO cuisine.profiles(user_id, photo_file, photo_bytes) VALUES ($1::uuid, $2, $3)
        ON CONFLICT (user_id) DO UPDATE SET photo_file = $2, photo_bytes = $3, updated_at = now()
      ",
        )
        .bind(id)
        .bind(fichier.map(|(f, _)| f))
        .bind(fichier.map(|(_, n)| n))
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(ancienne)
    }

    pub(crate) async fn photo_de_profil(&self, fichier: &str) -> AppResult<bool> {
        Ok(sqlx::query("SELECT 1 FROM cuisine.profiles WHERE photo_file = $1").bind(fichier).fetch_optional(&self.pool).await?.is_some())
    }

    /// Abonnés d'une cible (`user:` ou `country:`), plus récents d'abord, sans les comptes que
    /// `lecteur` a bloqués.
    pub(crate) async fn abonnes(&self, cible: &str, lecteur: Option<&str>, decalage: i64, limite: i64) -> AppResult<Vec<CompteRow>> {
        let lignes = sqlx::query(
            "
      SELECT u.id, u.name, p.username, p.bio, p.photo_file FROM cuisine.social_follows f
      JOIN cuisine.users u ON u.id = f.follower_id
      LEFT JOIN cuisine.profiles p ON p.user_id = u.id
      WHERE f.target = $1
        AND ($2::uuid IS NULL OR NOT EXISTS (
          SELECT 1 FROM cuisine.social_blocks b WHERE b.blocker_id = $2::uuid AND b.blocked_id = u.id))
      ORDER BY f.created_at DESC, f.follower_id DESC OFFSET $3 LIMIT $4
    ",
        )
        .bind(cible)
        .bind(lecteur.and_then(|l| Uuid::parse_str(l).ok()))
        .bind(decalage)
        .bind(limite)
        .fetch_all(&self.pool)
        .await?;
        Ok(lignes.iter().map(row_compte).collect::<Result<_, _>>()?)
    }

    /// Abonnements d'un compte : des comptes (`Ok`) ou des pays (`Err(code)`).
    pub(crate) async fn abonnements(&self, id: &str, lecteur: Option<&str>, decalage: i64, limite: i64) -> AppResult<Vec<Result<CompteRow, String>>> {
        let lignes = sqlx::query(
            "
      SELECT f.target, u.id, u.name, p.username, p.bio, p.photo_file FROM cuisine.social_follows f
      LEFT JOIN cuisine.users u ON u.id = (CASE WHEN f.target LIKE 'user:%' THEN substr(f.target, 6)::uuid END)
      LEFT JOIN cuisine.profiles p ON p.user_id = u.id
      WHERE f.follower_id = $1::uuid AND (f.target LIKE 'country:%' OR u.id IS NOT NULL)
        AND ($2::uuid IS NULL OR NOT EXISTS (
          SELECT 1 FROM cuisine.social_blocks b WHERE b.blocker_id = $2::uuid AND b.blocked_id = u.id))
      ORDER BY f.created_at DESC, f.target DESC OFFSET $3 LIMIT $4
    ",
        )
        .bind(id)
        .bind(lecteur.and_then(|l| Uuid::parse_str(l).ok()))
        .bind(decalage)
        .bind(limite)
        .fetch_all(&self.pool)
        .await?;
        let mut sortie = Vec::new();
        for ligne in &lignes {
            let cible: String = ligne.try_get("target")?;
            match cible.strip_prefix("country:") {
                Some(code) => sortie.push(Err(code.to_string())),
                None => sortie.push(Ok(row_compte(ligne)?)),
            }
        }
        Ok(sortie)
    }

    /// Comptes dont le nom d'utilisateur commence par `texte` ou dont le nom le contient ; sans
    /// ceux que `lecteur` a bloqués ni ceux qui l'ont bloqué.
    pub(crate) async fn rechercher_comptes(&self, texte: &str, lecteur: Option<&str>, limite: i64) -> AppResult<Vec<CompteRow>> {
        let motif = echapper_like(&texte.to_lowercase());
        let lignes = sqlx::query(sqlx::AssertSqlSafe(format!(
            "{SELECT_COMPTE}
      WHERE (p.username LIKE ($1 || '%') ESCAPE '\\' OR lower(u.name) LIKE ('%' || $1 || '%') ESCAPE '\\')
        AND ($2::uuid IS NULL OR NOT EXISTS (
          SELECT 1 FROM cuisine.social_blocks b
          WHERE (b.blocker_id = $2::uuid AND b.blocked_id = u.id) OR (b.blocker_id = u.id AND b.blocked_id = $2::uuid)))
      ORDER BY (p.username = $3) DESC NULLS LAST, (p.username LIKE ($1 || '%') ESCAPE '\\') DESC NULLS LAST, lower(u.name), u.id
      LIMIT $4"
        )))
        .bind(&motif)
        .bind(lecteur.and_then(|l| Uuid::parse_str(l).ok()))
        .bind(texte.to_lowercase())
        .bind(limite)
        .fetch_all(&self.pool)
        .await?;
        Ok(lignes.iter().map(row_compte).collect::<Result<_, _>>()?)
    }

    /// Bloque un compte : les abonnements dans les deux sens sont retirés.
    pub(crate) async fn bloquer(&self, qui: &str, bloque: &str, maximum: i32) -> AppResult<()> {
        let mut tx = self.pool.begin().await?;
        let total: i32 = sqlx::query("SELECT count(*)::integer AS total FROM cuisine.social_blocks WHERE blocker_id = $1::uuid")
            .bind(qui)
            .fetch_one(&mut *tx)
            .await?
            .try_get("total")?;
        if total >= maximum {
            return Err(HttpError::new(429, format!("Vous pouvez bloquer au maximum {maximum} comptes.")).into());
        }
        sqlx::query("INSERT INTO cuisine.social_blocks(blocker_id, blocked_id) VALUES ($1::uuid, $2::uuid) ON CONFLICT DO NOTHING")
            .bind(qui)
            .bind(bloque)
            .execute(&mut *tx)
            .await?;
        sqlx::query(
            "DELETE FROM cuisine.social_follows
       WHERE (follower_id = $1::uuid AND target = 'user:' || $2::text) OR (follower_id = $2::uuid AND target = 'user:' || $1::text)",
        )
        .bind(qui)
        .bind(bloque)
        .execute(&mut *tx)
        .await?;
        tx.commit().await?;
        Ok(())
    }

    pub(crate) async fn debloquer(&self, qui: &str, bloque: &str) -> AppResult<()> {
        sqlx::query("DELETE FROM cuisine.social_blocks WHERE blocker_id = $1::uuid AND blocked_id = $2::uuid").bind(qui).bind(bloque).execute(&self.pool).await?;
        Ok(())
    }

    pub(crate) async fn bloques(&self, qui: &str) -> AppResult<Vec<CompteRow>> {
        let lignes = sqlx::query(
            "
      SELECT u.id, u.name, p.username, p.bio, p.photo_file FROM cuisine.social_blocks b
      JOIN cuisine.users u ON u.id = b.blocked_id
      LEFT JOIN cuisine.profiles p ON p.user_id = u.id
      WHERE b.blocker_id = $1::uuid ORDER BY b.created_at DESC, u.id
    ",
        )
        .bind(qui)
        .fetch_all(&self.pool)
        .await?;
        Ok(lignes.iter().map(row_compte).collect::<Result<_, _>>()?)
    }

    /// `qui` a bloqué `autre`.
    pub(crate) async fn a_bloque(&self, qui: &str, autre: &str) -> AppResult<bool> {
        Ok(sqlx::query("SELECT 1 FROM cuisine.social_blocks WHERE blocker_id = $1::uuid AND blocked_id = $2::uuid")
            .bind(qui)
            .bind(autre)
            .fetch_optional(&self.pool)
            .await?
            .is_some())
    }

    /// L'un des deux comptes a bloqué l'autre.
    pub(crate) async fn blocage_entre(&self, a: &str, b: &str) -> AppResult<bool> {
        Ok(self.a_bloque(a, b).await? || self.a_bloque(b, a).await?)
    }
}

impl App {
    /// Profil complet d'un compte membre, vu par `lecteur`.
    async fn profil_json(&self, compte: &CompteRow, lecteur: Option<&str>) -> AppResult<Value> {
        let cible = format!("user:{}", compte.id);
        let (abonnes, abonnements) = self.repo.follow_stats(&cible, Some(&compte.id)).await?;
        let publications = self.repo.count_posts(&compte.id).await?;
        let (suivi, bloque) = match lecteur {
            Some(l) => (self.repo.list_following(l).await?.contains(&cible), self.repo.a_bloque(l, &compte.id).await?),
            None => (false, false),
        };
        Ok(json!({
            "target": cible, "id": compte.id, "country": null, "name": compte.name, "username": compte.username,
            "bio": compte.bio, "photoUrl": photo_url(compte.photo_file.as_ref()), "posts": publications,
            "followers": abonnes, "following": abonnements, "viewerFollows": suivi,
            "self": lecteur == Some(compte.id.as_str()), "blocked": bloque,
        }))
    }

    /// Compte membre demandé (introuvable s'il a bloqué la personne connectée).
    async fn compte_demande(&self, demande: &Demande, lecteur: Option<&str>) -> AppResult<CompteRow> {
        let introuvable = || HttpError::new(404, "Profil introuvable.");
        let compte = match demande {
            Demande::Nom(nom) => self.repo.compte_par_nom(nom).await?,
            Demande::Cible(c) => match c.strip_prefix("user:") {
                Some(id) => self.repo.compte(id).await?,
                None => None,
            },
        }
        .ok_or_else(introuvable)?;
        if let Some(l) = lecteur {
            if l != compte.id && self.repo.a_bloque(&compte.id, l).await? {
                return Err(introuvable().into());
            }
        }
        Ok(compte)
    }

    fn cible_bloquable(value: Option<&str>, moi: &str) -> Result<String, HttpError> {
        let invalide = || HttpError::bad_request("Compte invalide.");
        let cible = value.filter(|v| USER_TARGET.is_match(v)).ok_or_else(invalide)?;
        let id = &cible[5..];
        if id == moi {
            return Err(HttpError::bad_request("Vous ne pouvez pas vous bloquer vous-même."));
        }
        Ok(id.to_string())
    }

    /// Photo de profil : carrée ou 4:5, mêmes contrôles que les publications.
    fn photo_de_profil(value: Option<&Value>, maximum: usize) -> Result<photos::DecodedPhoto, HttpError> {
        match photos::decode_photo_data_url(value, maximum, PROFILE_PHOTO_RATIO) {
            Ok(photo) => Ok(photo),
            Err(e) if e.status == 400 && e.message.contains("format 4:5") => photos::decode_photo_data_url(value, maximum, POST_PHOTO_RATIO).map_err(|e| {
                if e.message.contains("format 4:5") { HttpError::bad_request("La photo de profil doit être carrée ou au format 4:5.") } else { e }
            }),
            Err(e) => Err(e),
        }
    }

    /// Routes `/api/v2/profil…`, `/api/v2/abonnes`, `/api/v2/comptes`, `/api/v2/blocages` ;
    /// `None` si l'adresse n'en est pas une.
    pub(super) async fn route_profil(&self, ctx: &mut Ctx, p: &str, method: &Method) -> AppResult<Option<Response<Body>>> {
        match p {
            "/api/v2/profil" if method == Method::GET => {
                self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
                let demande = lire_compte(ctx.param("compte"))?;
                let session = self.optional_session(ctx).await;
                let lecteur = session.as_ref().map(|s| s.session.user.id.clone());
                if let Demande::Cible(c) = &demande {
                    if let Some(code) = c.strip_prefix("country:") {
                        let (abonnes, _) = self.repo.follow_stats(c, None).await?;
                        let suivi = match &lecteur {
                            Some(l) => self.repo.list_following(l).await?.contains(c),
                            None => false,
                        };
                        return Ok(Some(json_response(
                            200,
                            &json!({
                                "target": c, "id": null, "country": code, "name": null, "username": null, "bio": "", "photoUrl": null,
                                "posts": null, "followers": abonnes, "following": 0, "viewerFollows": suivi, "self": false, "blocked": false,
                            }),
                            &[],
                        )));
                    }
                }
                let compte = self.compte_demande(&demande, lecteur.as_deref()).await?;
                Ok(Some(json_response(200, &self.profil_json(&compte, lecteur.as_deref()).await?, &[])))
            }
            "/api/v2/profil" if method == Method::PUT => {
                let auth = self.authenticate(ctx).await?;
                self.require_csrf(ctx, &auth)?;
                self.interaction_limiter.check(&auth.session.user.id, "Trop d’actions en peu de temps. Réessayez plus tard.")?;
                let body = self.read_json(ctx, 8_192).await?;
                let nom = match body.get("name") {
                    None => None,
                    v => Some(domain::clean_text(v, 60, "Nom", true, false)?),
                };
                let nom_utilisateur = match body.get("username") {
                    None => None,
                    Some(v) => Some(lire_nom_utilisateur(v)?),
                };
                let bio = match body.get("bio") {
                    None => None,
                    v => Some(domain::clean_text(v, 150, "Bio", false, true)?),
                };
                if nom.is_none() && nom_utilisateur.is_none() && bio.is_none() {
                    return Err(HttpError::bad_request("Rien à modifier.").into());
                }
                let id = auth.session.user.id.clone();
                self.repo.modifier_profil(&id, nom.as_deref(), nom_utilisateur.as_deref(), bio.as_deref()).await?;
                let compte = self.repo.compte(&id).await?.ok_or_else(|| HttpError::new(401, "Session expirée."))?;
                Ok(Some(json_response(200, &self.profil_json(&compte, Some(&id)).await?, &[])))
            }
            "/api/v2/profil" => Err(HttpError::method_not_allowed("GET, PUT, OPTIONS").into()),
            "/api/v2/profil/photo" if method == Method::PUT || method == Method::DELETE => {
                let auth = self.authenticate(ctx).await?;
                self.require_csrf(ctx, &auth)?;
                let id = auth.session.user.id.clone();
                if method == Method::DELETE {
                    if let Some(ancienne) = self.repo.changer_photo_profil(&id, None).await? {
                        let _ = self.remove_photo(&ancienne).await;
                    }
                    return Ok(Some(empty_response(204, &[])));
                }
                self.publish_limiter.check(&id, "Limite de publication atteinte.")?;
                let body = self.read_json(ctx, self.cfg.json_limit_bytes).await?;
                let photo = Self::photo_de_profil(body.get("photoDataUrl"), self.cfg.photo_limit_bytes)?;
                let fichier = format!("{}.{}", Uuid::new_v4(), photo.extension);
                self.write_photo(&fichier, &photo.buffer).await?;
                match self.repo.changer_photo_profil(&id, Some((&fichier, photo.buffer.len() as i32))).await {
                    Ok(ancienne) => {
                        if let Some(ancienne) = ancienne {
                            let _ = self.remove_photo(&ancienne).await;
                        }
                        Ok(Some(json_response(200, &json!({ "photoUrl": format!("/uploads/{fichier}") }), &[])))
                    }
                    Err(erreur) => {
                        let _ = self.remove_photo(&fichier).await;
                        Err(erreur)
                    }
                }
            }
            "/api/v2/profil/photo" => Err(HttpError::method_not_allowed("PUT, DELETE, OPTIONS").into()),
            "/api/v2/abonnes" if method == Method::GET => {
                self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
                let cible = parse_follow_target(ctx.param("compte"))?;
                let abonnements = match ctx.param("liste").unwrap_or("abonnes") {
                    "abonnes" => false,
                    "abonnements" => true,
                    _ => return Err(HttpError::bad_request("Liste invalide.").into()),
                };
                let demande = js::parse_int10(ctx.param("offset").unwrap_or("0"));
                let decalage = if demande.is_finite() { demande.clamp(0.0, 10_000.0) as i64 } else { 0 };
                let session = self.optional_session(ctx).await;
                let lecteur = session.as_ref().map(|s| s.session.user.id.clone());
                if cible.starts_with("user:") {
                    self.compte_demande(&Demande::Cible(cible.clone()), lecteur.as_deref()).await?;
                }
                let comptes: Vec<Value> = match (abonnements, cible.strip_prefix("user:")) {
                    (false, _) => self.repo.abonnes(&cible, lecteur.as_deref(), decalage, PAR_PAGE + 1).await?.iter().map(compte_json).collect(),
                    (true, Some(id)) => self
                        .repo
                        .abonnements(id, lecteur.as_deref(), decalage, PAR_PAGE + 1)
                        .await?
                        .iter()
                        .map(|c| match c {
                            Ok(c) => compte_json(c),
                            Err(code) => json!({ "target": format!("country:{code}"), "country": code }),
                        })
                        .collect(),
                    // Un compte pays ne suit personne.
                    (true, None) => Vec::new(),
                };
                let encore = comptes.len() as i64 > PAR_PAGE;
                let comptes: Vec<Value> = comptes.into_iter().take(PAR_PAGE as usize).collect();
                let next = if encore { Value::from(decalage + PAR_PAGE) } else { Value::Null };
                Ok(Some(json_response(200, &json!({ "target": cible, "liste": if abonnements { "abonnements" } else { "abonnes" }, "comptes": comptes, "next": next }), &[])))
            }
            "/api/v2/abonnes" => Err(HttpError::method_not_allowed("GET, OPTIONS").into()),
            "/api/v2/comptes" if method == Method::GET => {
                self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
                let texte = js::trim(ctx.param("q").unwrap_or("")).trim_start_matches('@').to_string();
                if texte.is_empty() {
                    return Ok(Some(json_response(200, &json!({ "comptes": [] }), &[])));
                }
                if js::len16(&texte) > 60 {
                    return Err(HttpError::bad_request("Recherche trop longue.").into());
                }
                let session = self.optional_session(ctx).await;
                let lecteur = session.as_ref().map(|s| s.session.user.id.clone());
                let comptes: Vec<Value> = self.repo.rechercher_comptes(&texte, lecteur.as_deref(), 20).await?.iter().map(compte_json).collect();
                Ok(Some(json_response(200, &json!({ "comptes": comptes }), &[])))
            }
            "/api/v2/comptes" => Err(HttpError::method_not_allowed("GET, OPTIONS").into()),
            "/api/v2/blocages" if method == Method::GET => {
                let auth = self.authenticate(ctx).await?;
                let comptes: Vec<Value> = self.repo.bloques(&auth.session.user.id).await?.iter().map(compte_json).collect();
                Ok(Some(json_response(200, &json!({ "comptes": comptes }), &[])))
            }
            "/api/v2/blocages" if method == Method::POST || method == Method::DELETE => {
                let auth = self.authenticate(ctx).await?;
                self.require_csrf(ctx, &auth)?;
                self.interaction_limiter.check(&auth.session.user.id, "Trop d’actions en peu de temps. Réessayez plus tard.")?;
                let moi = auth.session.user.id.clone();
                let valeur = if method == Method::POST {
                    self.read_json(ctx, 4_096).await?.get("target").and_then(Value::as_str).map(str::to_string)
                } else {
                    ctx.param("target").map(str::to_string)
                };
                let id = Self::cible_bloquable(valeur.as_deref(), &moi)?;
                if method == Method::POST {
                    if self.repo.compte(&id).await?.is_none() {
                        return Err(HttpError::new(404, "Profil introuvable.").into());
                    }
                    self.repo.bloquer(&moi, &id, MAX_BLOCAGES).await?;
                } else {
                    self.repo.debloquer(&moi, &id).await?;
                }
                Ok(Some(json_response(200, &json!({ "target": format!("user:{id}"), "blocked": method == Method::POST }), &[])))
            }
            "/api/v2/blocages" => Err(HttpError::method_not_allowed("GET, POST, DELETE, OPTIONS").into()),
            _ => Ok(None),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ID: &str = "0f8e2c4a-1b2c-4d3e-8f9a-0123456789ab";

    #[test]
    fn noms_d_utilisateur() {
        assert_eq!(lire_nom_utilisateur(&json!("  @Louis.Delez ")).unwrap(), "louis.delez");
        assert_eq!(lire_nom_utilisateur(&json!("marie_cuisine2")).unwrap(), "marie_cuisine2");
        assert_eq!(lire_nom_utilisateur(&json!("a")).unwrap(), "a");
        assert_eq!(lire_nom_utilisateur(&json!("x".repeat(30))).unwrap(), "x".repeat(30));
        for invalide in [json!(""), json!(" "), json!(".louis"), json!("louis."), json!("lou..is"), json!("loüis"), json!("lou is"), json!("x".repeat(31)), json!(3), json!(null)] {
            assert!(lire_nom_utilisateur(&invalide).is_err(), "{invalide}");
        }
        for reserve in ["cuisine", "cuisine.japon", "Cuisine.France", "cuisine_commune"] {
            let e = lire_nom_utilisateur(&json!(reserve)).unwrap_err();
            assert_eq!(e.message, "Ce nom d’utilisateur est réservé.", "{reserve}");
        }
    }

    #[test]
    fn comptes_demandes() {
        assert_eq!(lire_compte(Some(&format!("user:{ID}"))).unwrap(), Demande::Cible(format!("user:{ID}")));
        assert_eq!(lire_compte(Some("country:JP")).unwrap(), Demande::Cible("country:JP".into()));
        assert_eq!(lire_compte(Some("@Marie.Cuisine")).unwrap(), Demande::Nom("marie.cuisine".into()));
        for invalide in [None, Some(""), Some("country:XX"), Some("user:abc"), Some("a b"), Some("x/../y")] {
            assert!(lire_compte(invalide).is_err(), "{invalide:?}");
        }
        assert_eq!(echapper_like("a%b_c\\"), "a\\%b\\_c\\\\");
    }

    /// Avec une base jetable (`CUISINE_TEST_DATABASE_URL`, voir `outils/essai-fil.sh`) : profil,
    /// nom d'utilisateur unique, photo, listes d'abonnés et d'abonnements, recherche, blocage (fil
    /// filtré, abonnements retirés dans les deux sens).
    #[tokio::test]
    async fn profils_listes_recherche_et_blocage() {
        let Ok(url) = std::env::var("CUISINE_TEST_DATABASE_URL") else {
            eprintln!("profils_listes_recherche_et_blocage ignoré : CUISINE_TEST_DATABASE_URL absent");
            return;
        };
        let repo = Repository::connect(&url).await.expect("base d'essai");
        let suffixe = &Uuid::new_v4().simple().to_string()[..8];
        let mut ids = Vec::new();
        for nom in ["Anne", "Bruno", "Chloé"] {
            let email = format!("profil-{nom}-{suffixe}@example.test").to_lowercase();
            let (user, _, _) = repo.create_user(&email, nom, Some("x"), None, "create", &sha256_hex(&email)).await.expect("compte");
            ids.push(user.id);
        }
        let (anne, bruno, chloe) = (ids[0].clone(), ids[1].clone(), ids[2].clone());

        // Profil vide puis rempli ; le nom est recopié sur les publications.
        let vide = repo.compte(&anne).await.unwrap().unwrap();
        assert_eq!((vide.username, vide.bio.as_str(), vide.photo_file), (None, "", None));
        let publication = |auteur: &str| NewPost {
            id: Uuid::new_v4().to_string(),
            user_id: auteur.to_string(),
            author_name: "Anne".into(),
            photo_file: format!("{}.webp", Uuid::new_v4()),
            photo_bytes: 10,
            content_type: "image/webp".into(),
            caption: String::new(),
            recipe_id: String::new(),
            recipe_country: String::new(),
            recipe_title: String::new(),
            created_at: js::now_ms(),
        };
        let post = publication(&anne);
        repo.create_post(&post, 100, i64::MAX).await.unwrap();
        let pseudo_anne = format!("anne.{suffixe}");
        repo.modifier_profil(&anne, Some("Anne-Sophie"), Some(&pseudo_anne), Some("Cuisine du monde à la maison.")).await.unwrap();
        let a = repo.compte(&anne).await.unwrap().unwrap();
        assert_eq!((a.name.as_str(), a.username.as_deref(), a.bio.as_str()), ("Anne-Sophie", Some(pseudo_anne.as_str()), "Cuisine du monde à la maison."));
        assert_eq!(repo.publication(&post.id).await.unwrap().unwrap().author_name, "Anne-Sophie");
        assert_eq!(repo.compte_par_nom(&pseudo_anne).await.unwrap().unwrap().id, anne);
        // Bio seule : le nom d'utilisateur reste.
        repo.modifier_profil(&anne, None, None, Some("")).await.unwrap();
        assert_eq!(repo.compte(&anne).await.unwrap().unwrap().username.as_deref(), Some(pseudo_anne.as_str()));
        // Nom d'utilisateur déjà pris : 409.
        match repo.modifier_profil(&bruno, None, Some(&pseudo_anne), None).await {
            Err(AppError::Http(e)) => assert_eq!((e.status, e.code), (409, Some("username_taken"))),
            autre => panic!("attendu 409, obtenu {autre:?}"),
        }

        // Photo : l'ancienne est rendue pour être effacée.
        let f1 = format!("{}.png", Uuid::new_v4());
        let f2 = format!("{}.jpg", Uuid::new_v4());
        assert_eq!(repo.changer_photo_profil(&anne, Some((&f1, 120))).await.unwrap(), None);
        assert!(repo.photo_de_profil(&f1).await.unwrap());
        assert_eq!(repo.changer_photo_profil(&anne, Some((&f2, 140))).await.unwrap(), Some(f1.clone()));
        assert!(!repo.photo_de_profil(&f1).await.unwrap());
        assert_eq!(repo.changer_photo_profil(&anne, None).await.unwrap(), Some(f2.clone()));
        assert!(!repo.photo_de_profil(&f2).await.unwrap());

        // Abonnés et abonnements.
        repo.set_follow(&bruno, &format!("user:{anne}"), true, 100).await.unwrap();
        repo.set_follow(&chloe, &format!("user:{anne}"), true, 100).await.unwrap();
        repo.set_follow(&anne, "country:JP", true, 100).await.unwrap();
        repo.set_follow(&anne, &format!("user:{bruno}"), true, 100).await.unwrap();
        let abonnes: Vec<String> = repo.abonnes(&format!("user:{anne}"), None, 0, 10).await.unwrap().into_iter().map(|c| c.id).collect();
        assert_eq!(abonnes, vec![chloe.clone(), bruno.clone()], "plus récents d'abord");
        let abonnements = repo.abonnements(&anne, None, 0, 10).await.unwrap();
        assert_eq!(abonnements.len(), 2);
        assert_eq!(abonnements[0].as_ref().map(|c| c.id.clone()), Ok(bruno.clone()));
        assert_eq!(abonnements[1].as_ref().map(|c| c.id.clone()), Err(&"JP".to_string()));
        assert_eq!(repo.abonnes(&format!("user:{anne}"), None, 1, 10).await.unwrap().len(), 1, "décalage");

        // Recherche : début du nom d'utilisateur ou partie du nom, motifs pris à la lettre.
        let trouves: Vec<String> = repo.rechercher_comptes(&format!("ANNE.{suffixe}"), None, 20).await.unwrap().into_iter().map(|c| c.id).collect();
        assert_eq!(trouves, vec![anne.clone()]);
        assert!(repo.rechercher_comptes("sophie", None, 20).await.unwrap().iter().any(|c| c.id == anne));
        assert!(repo.rechercher_comptes("%", None, 20).await.unwrap().is_empty());

        // Blocage : abonnements retirés dans les deux sens, listes et recherche filtrées, fil filtré.
        repo.bloquer(&anne, &bruno, 1_000).await.unwrap();
        assert!(repo.a_bloque(&anne, &bruno).await.unwrap() && repo.blocage_entre(&bruno, &anne).await.unwrap());
        assert!(!repo.a_bloque(&bruno, &anne).await.unwrap());
        assert!(!repo.list_following(&bruno).await.unwrap().contains(&format!("user:{anne}")));
        assert!(!repo.list_following(&anne).await.unwrap().contains(&format!("user:{bruno}")));
        assert_eq!(repo.bloques(&anne).await.unwrap().into_iter().map(|c| c.id).collect::<Vec<_>>(), vec![bruno.clone()]);
        assert!(!repo.rechercher_comptes("bruno", Some(&anne), 20).await.unwrap().iter().any(|c| c.id == bruno));
        assert!(!repo.rechercher_comptes("sophie", Some(&bruno), 20).await.unwrap().iter().any(|c| c.id == anne));
        repo.set_follow(&bruno, &format!("user:{chloe}"), true, 100).await.unwrap();
        repo.set_follow(&anne, &format!("user:{chloe}"), true, 100).await.unwrap();
        let liste: Vec<String> = repo.abonnes(&format!("user:{chloe}"), Some(&anne), 0, 10).await.unwrap().into_iter().map(|c| c.id).collect();
        assert_eq!(liste, vec![anne.clone()], "Bruno masqué pour Anne");
        let post_bruno = publication(&bruno);
        repo.create_post(&post_bruno, 100, i64::MAX).await.unwrap();
        let (page, _) = repo.fil(Some(&anne), fil::Curseur::debut(true), 50).await.unwrap();
        assert!(!page.iter().any(|p| p.user_id == bruno), "fil d'Anne sans Bruno");
        let (page, _) = repo.fil(Some(&chloe), fil::Curseur::debut(true), 50).await.unwrap();
        assert!(page.iter().any(|p| p.id == post_bruno.id), "les autres voient toujours Bruno");
        repo.debloquer(&anne, &bruno).await.unwrap();
        assert!(!repo.blocage_entre(&anne, &bruno).await.unwrap());
        assert_eq!(repo.bloquer(&anne, &chloe, 0).await.map_err(|e| matches!(e, AppError::Http(ref h) if h.status == 429)).unwrap_err(), true);
        repo.close().await;
    }
}
