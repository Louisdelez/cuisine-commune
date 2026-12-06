//! Équivalent de `HttpError` (domain.mjs) et des erreurs internes (500).

#[derive(Debug, Clone)]
pub struct HttpError {
    pub status: u16,
    pub message: String,
    pub headers: Vec<(&'static str, String)>,
    pub code: Option<&'static str>,
}

impl HttpError {
    pub fn new(status: u16, message: impl Into<String>) -> Self {
        Self { status, message: message.into(), headers: Vec::new(), code: None }
    }

    pub fn bad_request(message: impl Into<String>) -> Self {
        Self::new(400, message)
    }

    pub fn with_code(mut self, code: &'static str) -> Self {
        self.code = Some(code);
        self
    }

    pub fn with_header(mut self, name: &'static str, value: impl Into<String>) -> Self {
        self.headers.push((name, value.into()));
        self
    }

    pub fn method_not_allowed(allow: &str) -> Self {
        Self::new(405, "Méthode non autorisée.").with_header("Allow", allow)
    }
}

#[derive(Debug)]
pub enum AppError {
    Http(HttpError),
    /// Erreur non prévue : 500 « Erreur interne du serveur. » (journalisée).
    Internal(String),
    /// Corps de requête non reçu à temps (`requestTimeout` de Node) : 408 puis fermeture.
    RequestTimeout,
}

impl From<HttpError> for AppError {
    fn from(error: HttpError) -> Self {
        AppError::Http(error)
    }
}

impl From<sqlx::Error> for AppError {
    fn from(error: sqlx::Error) -> Self {
        AppError::Internal(crate::repository::summarize_error(&error))
    }
}

impl From<std::io::Error> for AppError {
    fn from(error: std::io::Error) -> Self {
        AppError::Internal(format!("E/S : {error}"))
    }
}

pub type AppResult<T> = Result<T, AppError>;
