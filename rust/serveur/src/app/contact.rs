//! Formulaire « Nous écrire » des pages légales (étape 5 ; 7 décembre 2026). L'adresse e-mail
//! de l'éditeur n'est pas publiée : les messages arrivent ici et l'administrateur les lit dans
//! l'application. Table nouvelle `cuisine.contact_messages` (migration 010).
//!
//! - `POST /api/v2/contact` `{ subject, message, replyTo? }` : avec ou sans compte (sans compte,
//!   `replyTo` facultatif). Limité par adresse comme les publications.
//! - `GET /api/v2/admin/messages` : les 200 derniers messages (administrateur).
//! - `POST /api/v2/admin/messages` `{ id }` : marque un message comme traité (administrateur).
use super::*;
use sqlx::Row;

const SUJETS: [&str; 4] = ["question", "donnees", "signalement", "autre"];
const MAX_MESSAGES: i64 = 20_000;

impl Repository {
    async fn compter_messages(&self) -> AppResult<i64> {
        Ok(sqlx::query("SELECT count(*) AS n FROM cuisine.contact_messages").fetch_one(&self.pool).await?.try_get("n")?)
    }

    async fn ajouter_message(&self, utilisateur: Option<&str>, sujet: &str, corps: &str, reponse: Option<&str>) -> AppResult<String> {
        let id = Uuid::new_v4().to_string();
        sqlx::query("INSERT INTO cuisine.contact_messages(id, user_id, subject, body, reply_to) VALUES ($1::uuid, $2::uuid, $3, $4, $5)")
            .bind(&id)
            .bind(utilisateur)
            .bind(sujet)
            .bind(corps)
            .bind(reponse)
            .execute(&self.pool)
            .await?;
        Ok(id)
    }

    async fn lister_messages(&self) -> AppResult<Vec<Value>> {
        let lignes = sqlx::query(
            "SELECT m.id, m.subject, m.body, m.reply_to, m.created_at, m.handled_at, u.name, u.email \
             FROM cuisine.contact_messages m LEFT JOIN cuisine.users u ON u.id = m.user_id \
             ORDER BY m.handled_at IS NOT NULL, m.created_at DESC LIMIT 200",
        )
        .fetch_all(&self.pool)
        .await?;
        let mut sortie = Vec::with_capacity(lignes.len());
        for l in &lignes {
            let cree: chrono::DateTime<chrono::Utc> = l.try_get("created_at")?;
            let traite: Option<chrono::DateTime<chrono::Utc>> = l.try_get("handled_at")?;
            let reponse: Option<String> = l.try_get("reply_to")?;
            let email: Option<String> = l.try_get("email")?;
            sortie.push(json!({
                "id": l.try_get::<Uuid, _>("id")?.to_string(),
                "subject": l.try_get::<String, _>("subject")?,
                "message": l.try_get::<String, _>("body")?,
                "authorName": l.try_get::<Option<String>, _>("name")?,
                "replyTo": reponse.or(email),
                "createdAt": js::iso(cree.timestamp_millis()),
                "handledAt": traite.map(|t| js::iso(t.timestamp_millis())),
            }));
        }
        Ok(sortie)
    }

    async fn marquer_traite(&self, id: &str) -> AppResult<bool> {
        let r = sqlx::query("UPDATE cuisine.contact_messages SET handled_at = now() WHERE id = $1::uuid AND handled_at IS NULL").bind(id).execute(&self.pool).await?;
        Ok(r.rows_affected() > 0)
    }
}

fn adresse_valide(texte: &str) -> bool {
    let t = texte.trim();
    t.len() <= 254 && t.split_once('@').is_some_and(|(a, d)| !a.is_empty() && d.contains('.') && !d.starts_with('.') && !d.ends_with('.')) && !t.chars().any(char::is_whitespace)
}

impl App {
    /// Routes `/api/v2/contact` et `/api/v2/admin/messages` ; `None` si l'adresse n'en est pas une.
    pub(super) async fn route_contact(&self, ctx: &mut Ctx, p: &str, method: &Method) -> AppResult<Option<Response<Body>>> {
        match p {
            "/api/v2/contact" if method == Method::POST => {
                let session = self.optional_session(ctx).await;
                if let Some(s) = &session {
                    self.require_csrf(ctx, s)?;
                }
                self.publish_limiter.check(&format!("contact:{}", self.request_address(ctx)), "Trop de messages en peu de temps. Réessayez plus tard.")?;
                let body = self.read_json(ctx, 8_192).await?;
                let sujet = body.get("subject").and_then(Value::as_str).filter(|s| SUJETS.contains(s)).ok_or_else(|| HttpError::bad_request("Sujet invalide."))?;
                let message = domain::clean_text(body.get("message"), 2_000, "Message", true, true)?;
                let reponse = match (&session, body.get("replyTo").and_then(Value::as_str).map(str::trim).filter(|s| !s.is_empty())) {
                    (None, Some(a)) if adresse_valide(a) => Some(a.to_lowercase()),
                    (None, Some(_)) => return Err(HttpError::bad_request("Adresse e-mail invalide.").into()),
                    _ => None,
                };
                if self.repo.compter_messages().await? >= MAX_MESSAGES {
                    return Err(HttpError::new(503, "La messagerie est pleine pour le moment. Réessayez plus tard.").into());
                }
                let utilisateur = session.as_ref().map(|s| s.session.user.id.clone());
                let id = self.repo.ajouter_message(utilisateur.as_deref(), sujet, &message, reponse.as_deref()).await?;
                Ok(Some(json_response(201, &json!({ "id": id }), &[])))
            }
            "/api/v2/contact" => Err(HttpError::method_not_allowed("POST, OPTIONS").into()),
            "/api/v2/admin/messages" if method == Method::GET => {
                let auth = self.authenticate(ctx).await?;
                self.require_admin(&auth)?;
                Ok(Some(json_response(200, &json!({ "messages": self.repo.lister_messages().await? }), &[])))
            }
            "/api/v2/admin/messages" if method == Method::POST => {
                let auth = self.authenticate(ctx).await?;
                self.require_csrf(ctx, &auth)?;
                self.require_admin(&auth)?;
                let body = self.read_json(ctx, 1_024).await?;
                let id = body.get("id").and_then(Value::as_str).filter(|i| Uuid::parse_str(i).is_ok()).ok_or_else(|| HttpError::bad_request("Message invalide."))?;
                let change = self.repo.marquer_traite(id).await?;
                Ok(Some(json_response(200, &json!({ "handled": change }), &[])))
            }
            "/api/v2/admin/messages" => Err(HttpError::method_not_allowed("GET, POST, OPTIONS").into()),
            _ => Ok(None),
        }
    }
}

#[cfg(test)]
mod tests {
    #[test]
    fn adresses() {
        assert!(super::adresse_valide("marie@example.test"));
        assert!(!super::adresse_valide("marie@"));
        assert!(!super::adresse_valide("marie example@test.ch"));
        assert!(!super::adresse_valide("@example.test"));
    }
}
