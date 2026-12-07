//! Étape 4 de la refonte : le fil servi par le serveur, comptes suivis d'abord.
//!
//! Routes nouvelles, réservées à la nouvelle application (`rust/appli`) ; aucune route existante
//! ne change. Les publications ont la forme de `GET /api/social/posts`, avec en plus le nom
//! d'utilisateur et la photo de profil de l'auteur (`authorUsername`, `authorPhotoUrl` ; voir
//! `auteurs.rs`).
//!
//! - `GET /api/v2/fil?before=<curseur>&limit=<n>` : d'abord les publications des comptes suivis
//!   par la personne connectée (et les siennes), puis toutes les autres ; sans session, toutes les
//!   publications, des plus récentes aux plus anciennes. Le curseur (`next`) est opaque pour le
//!   client : `s` (comptes suivis) ou `a` (autres), suivi de la dernière publication renvoyée.
//!   Les comptes que la personne connectée a bloqués n'y apparaissent pas (lot 5).
//! - `GET /api/v2/publications/<id>` : une publication seule (lien `/p/<id>`).
use super::*;
use crate::repository::row_post;

static PUBLICATION_V2: LazyLock<regex::Regex> = LazyLock::new(|| regex::Regex::new("^/api/v2/publications/([a-f0-9-]{36})$").unwrap());

/// Position dans le fil : phase (comptes suivis ou autres) et dernière publication déjà vue.
#[derive(Clone, Debug, PartialEq)]
pub(crate) struct Curseur {
    pub suivis: bool,
    pub apres: Option<(i64, String)>,
}

impl Curseur {
    /// Début du fil : les comptes suivis d'abord quand une session existe.
    pub fn debut(connecte: bool) -> Self {
        Self { suivis: connecte, apres: None }
    }

    pub fn lire(texte: Option<&str>, connecte: bool) -> Result<Self, HttpError> {
        let Some(texte) = texte.filter(|t| !t.is_empty()) else { return Ok(Self::debut(connecte)) };
        let invalide = || HttpError::bad_request("Curseur invalide.");
        if texte.len() > 80 {
            return Err(invalide());
        }
        let mut parties = texte.splitn(3, '.');
        let suivis = match parties.next() {
            Some("s") => true,
            Some("a") => false,
            _ => return Err(invalide()),
        };
        let apres = match (parties.next(), parties.next()) {
            (None, None) => None,
            (Some(ms), Some(id)) => {
                let ms: i64 = ms.parse().map_err(|_| invalide())?;
                if ms < 0 || !UUID_PATTERN.is_match(id) {
                    return Err(invalide());
                }
                Some((ms, id.to_string()))
            }
            _ => return Err(invalide()),
        };
        // Sans session, il n'y a pas de comptes suivis : on passe directement aux autres.
        if suivis && !connecte {
            return Ok(Self::debut(false));
        }
        Ok(Self { suivis, apres })
    }

    pub fn ecrire(&self) -> String {
        let phase = if self.suivis { "s" } else { "a" };
        match &self.apres {
            Some((ms, id)) => format!("{phase}.{ms}.{id}"),
            None => phase.to_string(),
        }
    }
}

impl Repository {
    /// Une tranche d'une phase du fil, des plus récentes aux plus anciennes.
    async fn tranche_fil(&self, lecteur: Option<&str>, curseur: &Curseur, limite: i64) -> AppResult<Vec<PostRow>> {
        let (avant_ms, avant_id) = match &curseur.apres {
            Some((ms, id)) => (Some(chrono::DateTime::from_timestamp_millis(*ms).unwrap_or_default()), Some(Uuid::parse_str(id).unwrap_or_default())),
            None => (None, None),
        };
        let lecteur = lecteur.and_then(|l| Uuid::parse_str(l).ok());
        let lignes = sqlx::query(
            "
      WITH suivis AS (
        SELECT substr(f.target, 6)::uuid AS user_id FROM cuisine.social_follows f
        WHERE $1::uuid IS NOT NULL AND f.follower_id = $1::uuid AND f.target LIKE 'user:%'
        UNION SELECT $1::uuid WHERE $1::uuid IS NOT NULL
      )
      SELECT p.* FROM cuisine.posts p
      WHERE (p.user_id IN (SELECT user_id FROM suivis)) = $2
        AND ($3::timestamptz IS NULL OR (p.created_at, p.id) < ($3::timestamptz, $4::uuid))
        AND ($1::uuid IS NULL OR NOT EXISTS (
          SELECT 1 FROM cuisine.social_blocks b WHERE b.blocker_id = $1::uuid AND b.blocked_id = p.user_id))
      ORDER BY p.created_at DESC, p.id DESC LIMIT $5
    ",
        )
        .bind(lecteur)
        .bind(curseur.suivis)
        .bind(avant_ms)
        .bind(avant_id)
        .bind(limite)
        .fetch_all(&self.pool)
        .await?;
        Ok(lignes.iter().map(row_post).collect::<Result<_, _>>()?)
    }

    /// Page du fil et curseur de la suivante (`None` à la fin).
    pub(crate) async fn fil(&self, lecteur: Option<&str>, mut curseur: Curseur, limite: i64) -> AppResult<(Vec<PostRow>, Option<Curseur>)> {
        let mut page: Vec<PostRow> = Vec::new();
        loop {
            let reste = limite - page.len() as i64;
            // Une ligne de plus que nécessaire dit s'il en reste dans cette phase.
            let lignes = self.tranche_fil(lecteur, &curseur, reste + 1).await?;
            if lignes.len() as i64 > reste {
                page.extend(lignes.into_iter().take(reste as usize));
                let derniere = page.last().map(|p| (p.created_at, p.id.clone()));
                // `reste == 0` : la phase suivante n'est pas vide, on y reprend depuis son début.
                let apres = if reste == 0 { curseur.apres.clone() } else { derniere };
                return Ok((page, Some(Curseur { suivis: curseur.suivis, apres })));
            }
            page.extend(lignes);
            if !curseur.suivis {
                return Ok((page, None));
            }
            curseur = Curseur { suivis: false, apres: None };
        }
    }

    pub(crate) async fn publication(&self, id: &str) -> AppResult<Option<PostRow>> {
        let ligne = sqlx::query("SELECT * FROM cuisine.posts WHERE id = $1::uuid").bind(id).fetch_optional(&self.pool).await?;
        Ok(ligne.as_ref().map(row_post).transpose()?)
    }
}

impl App {
    /// Routes `/api/v2/…` ; `None` si l'adresse n'en est pas une.
    pub(super) async fn route_v2(&self, ctx: &Ctx, p: &str, method: &Method) -> AppResult<Option<Response<Body>>> {
        if p == "/api/v2/fil" {
            if method != Method::GET && method != Method::HEAD {
                return Err(HttpError::method_not_allowed("GET, OPTIONS").into());
            }
            self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
            let session = self.optional_session(ctx).await;
            let lecteur = session.as_ref().map(|s| s.session.user.id.clone());
            let curseur = Curseur::lire(ctx.param("before"), lecteur.is_some())?;
            let demande = js::parse_int10(ctx.param("limit").unwrap_or("20"));
            let limite = if demande.is_finite() { demande.max(1.0).min(50.0) as i64 } else { 20 };
            let (lignes, suivant) = self.repo.fil(lecteur.as_deref(), curseur, limite).await?;
            let posts = self.avec_auteurs(lignes.iter().map(post_json).collect(), "author").await?;
            let next = suivant.as_ref().map_or(Value::Null, |c| c.ecrire().into());
            return Ok(Some(json_response(
                200,
                &json!({ "posts": posts, "hasMore": suivant.is_some(), "next": next, "serverTime": js::now_iso() }),
                &[],
            )));
        }
        if let Some(captures) = PUBLICATION_V2.captures(p) {
            if method != Method::GET && method != Method::HEAD {
                return Err(HttpError::method_not_allowed("GET, OPTIONS").into());
            }
            self.story_limiter.check(&self.request_address(ctx), "Trop de consultations des publications.")?;
            if !UUID_PATTERN.is_match(&captures[1]) {
                return Err(HttpError::new(404, "Publication introuvable.").into());
            }
            let Some(ligne) = self.repo.publication(&captures[1]).await? else {
                return Err(HttpError::new(404, "Publication introuvable.").into());
            };
            let post = self.avec_auteurs(vec![post_json(&ligne)], "author").await?.pop().unwrap_or_default();
            return Ok(Some(json_response(200, &json!({ "post": post }), &[])));
        }
        Ok(None)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const ID: &str = "0f8e2c4a-1b2c-4d3e-8f9a-0123456789ab";

    #[test]
    fn curseurs() {
        assert_eq!(Curseur::lire(None, true).unwrap(), Curseur { suivis: true, apres: None });
        assert_eq!(Curseur::lire(Some(""), false).unwrap(), Curseur { suivis: false, apres: None });
        let c = Curseur { suivis: true, apres: Some((1_765_000_000_000, ID.into())) };
        assert_eq!(c.ecrire(), format!("s.1765000000000.{ID}"));
        assert_eq!(Curseur::lire(Some(&c.ecrire()), true).unwrap(), c);
        assert_eq!(Curseur::lire(Some("a"), true).unwrap(), Curseur { suivis: false, apres: None });
        // Sans session, un curseur « comptes suivis » repart au début des autres.
        assert_eq!(Curseur::lire(Some(&c.ecrire()), false).unwrap(), Curseur::debut(false));
        let invalides = ["x".to_string(), "s.".into(), "s.12".into(), format!("s.-1.{ID}"), format!("a.12.{}", ID.to_uppercase()), "a.x.y".into(), "s.1.../x".into()];
        for invalide in &invalides {
            assert!(Curseur::lire(Some(invalide), true).is_err(), "{invalide}");
        }
    }

    /// Avec une base jetable (`CUISINE_TEST_DATABASE_URL`, voir `outils/essai-fil.sh`) : les
    /// comptes suivis passent d'abord, la pagination ne perd ni ne répète aucune publication.
    #[tokio::test]
    async fn fil_comptes_suivis_d_abord() {
        let Ok(url) = std::env::var("CUISINE_TEST_DATABASE_URL") else {
            eprintln!("fil_comptes_suivis_d_abord ignoré : CUISINE_TEST_DATABASE_URL absent");
            return;
        };
        let repo = Repository::connect(&url).await.expect("base d'essai");
        let suffixe = Uuid::new_v4().simple().to_string();
        let mut comptes = Vec::new();
        for nom in ["lecteur", "suivi", "autre"] {
            let email = format!("fil-{nom}-{suffixe}@example.test");
            let (user, _, _) = repo.create_user(&email, nom, Some("x"), None, "create", &sha256_hex(&email)).await.expect("compte");
            comptes.push(user.id);
        }
        let (lecteur, suivi, autre) = (comptes[0].clone(), comptes[1].clone(), comptes[2].clone());
        repo.set_follow(&lecteur, &format!("user:{suivi}"), true, 100).await.expect("abonnement");
        let base = js::now_ms() - 3_600_000;
        let mut attendu_suivis = Vec::new();
        let mut attendu_autres = Vec::new();
        // Les publications de « autre » sont plus récentes : sans priorité, elles passeraient devant.
        for i in 0..5i64 {
            for (auteur, decalage) in [(&suivi, 0), (&autre, 1_800_000), (&lecteur, 10)] {
                let id = Uuid::new_v4().to_string();
                let post = NewPost {
                    id: id.clone(),
                    user_id: auteur.clone(),
                    author_name: "essai".into(),
                    photo_file: format!("{id}.webp"),
                    photo_bytes: 10,
                    content_type: "image/webp".into(),
                    caption: format!("publication {i}"),
                    recipe_id: String::new(),
                    recipe_country: String::new(),
                    recipe_title: String::new(),
                    created_at: base + i * 60_000 + decalage,
                };
                repo.create_post(&post, 100, i64::MAX).await.expect("publication");
                if auteur == &autre { attendu_autres.push(id) } else { attendu_suivis.push(id) }
            }
        }
        let ids = |lignes: &[PostRow]| lignes.iter().map(|l| l.id.clone()).collect::<Vec<_>>();
        // Page par page (3 à la fois), avec la session du lecteur.
        let mut vus = Vec::new();
        let mut curseur = Curseur::debut(true);
        loop {
            let (page, suivant) = repo.fil(Some(&lecteur), curseur, 3).await.expect("fil");
            vus.extend(ids(&page));
            match suivant {
                Some(c) => curseur = c,
                None => break,
            }
        }
        let a_nous: Vec<String> = vus.iter().filter(|id| attendu_suivis.contains(id) || attendu_autres.contains(id)).cloned().collect();
        assert_eq!(a_nous.len(), 15, "aucune publication perdue ni répétée");
        let premiers: Vec<String> = a_nous[..10].to_vec();
        assert!(premiers.iter().all(|id| attendu_suivis.contains(id)), "comptes suivis (et soi-même) d'abord");
        assert!(a_nous[10..].iter().all(|id| attendu_autres.contains(id)));
        // Plus récentes d'abord dans chaque phase.
        attendu_suivis.reverse();
        assert_eq!(premiers, attendu_suivis);
        // Sans session : ordre chronologique pur, les publications de « autre » d'abord.
        let (page, _) = repo.fil(None, Curseur::debut(false), 50).await.expect("fil anonyme");
        let anonymes: Vec<String> = ids(&page).into_iter().filter(|id| attendu_suivis.contains(id) || attendu_autres.contains(id)).collect();
        assert_eq!(anonymes.first(), attendu_autres.last());
        assert_eq!(anonymes.len(), 15);
        repo.close().await;
    }
}
