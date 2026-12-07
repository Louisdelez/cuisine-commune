//! Préparation de la photo dans le navigateur, comme `prepareStoryPhoto` de l’application
//! actuelle : recadrage au centre au format exigé par le serveur (story 9:16, publication 4:5),
//! réduction à 1080 px de large au plus, puis encodage WebP (JPEG en repli) sous 2 Mo.
use wasm_bindgen::{JsCast, JsValue};
use wasm_bindgen_futures::JsFuture;

/// Taille maximale d’une photo envoyée (le serveur refuse au-delà de 2 Mio).
const MAX_OCTETS: usize = 2_000_000;
/// Taille maximale d’un fichier choisi dans la photothèque.
const MAX_SOURCE: f64 = 50.0 * 1024.0 * 1024.0;

#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Format {
    pub largeur: u32,
    pub hauteur: u32,
    pub max_largeur: u32,
    pub max_hauteur: u32,
    /// Multiple de la base (largeur = unité × `largeur`).
    pub unite: u32,
    pub legende_max: usize,
}

pub const STORY: Format = Format { largeur: 9, hauteur: 16, max_largeur: 1080, max_hauteur: 1920, unite: 120, legende_max: 280 };
pub const PUBLICATION: Format = Format { largeur: 4, hauteur: 5, max_largeur: 1080, max_hauteur: 1350, unite: 270, legende_max: 2_200 };

/// Photo prête à l’envoi (data URL acceptée par `decodePhotoDataUrl`).
#[derive(Clone, Debug, PartialEq)]
pub struct Photo {
    pub data_url: String,
    pub largeur: u32,
    pub hauteur: u32,
    pub octets: usize,
}

/// Image à recadrer : la vidéo de la caméra, ou un fichier décodé.
pub enum Source {
    Video { video: web_sys::HtmlVideoElement, miroir: bool },
    Bitmap(web_sys::ImageBitmap),
    Image { image: web_sys::HtmlImageElement, adresse: String },
}

impl Source {
    fn dimensions(&self) -> (f64, f64) {
        match self {
            Source::Video { video, .. } => (f64::from(video.video_width()), f64::from(video.video_height())),
            Source::Bitmap(b) => (f64::from(b.width()), f64::from(b.height())),
            Source::Image { image, .. } => (f64::from(image.natural_width()), f64::from(image.natural_height())),
        }
    }

    fn miroir(&self) -> bool {
        matches!(self, Source::Video { miroir: true, .. })
    }

    #[allow(clippy::too_many_arguments)]
    fn dessiner(&self, c: &web_sys::CanvasRenderingContext2d, sx: f64, sy: f64, sw: f64, sh: f64, dw: f64, dh: f64) -> Result<(), JsValue> {
        match self {
            Source::Video { video, .. } => c.draw_image_with_html_video_element_and_sw_and_sh_and_dx_and_dy_and_dw_and_dh(video, sx, sy, sw, sh, 0.0, 0.0, dw, dh),
            Source::Bitmap(b) => c.draw_image_with_image_bitmap_and_sw_and_sh_and_dx_and_dy_and_dw_and_dh(b, sx, sy, sw, sh, 0.0, 0.0, dw, dh),
            Source::Image { image, .. } => c.draw_image_with_html_image_element_and_sw_and_sh_and_dx_and_dy_and_dw_and_dh(image, sx, sy, sw, sh, 0.0, 0.0, dw, dh),
        }
    }
}

impl Drop for Source {
    fn drop(&mut self) {
        match self {
            Source::Bitmap(b) => b.close(),
            Source::Image { adresse, .. } => {
                let _ = web_sys::Url::revoke_object_url(adresse);
            }
            Source::Video { .. } => {}
        }
    }
}

/// Octets réels d’une data URL base64.
fn octets(data_url: &str) -> usize {
    let Some((_, b64)) = data_url.split_once(',') else { return usize::MAX };
    let rembourrage = b64.bytes().rev().take_while(|b| *b == b'=').count();
    b64.len() / 4 * 3 - rembourrage
}

/// Recadre au centre, réduit et encode sous 2 Mo.
pub fn preparer(source: &Source, format: Format) -> Result<Photo, String> {
    let (l, h) = source.dimensions();
    if l < 1.0 || h < 1.0 {
        return Err("Les dimensions de cette photo sont invalides.".into());
    }
    let cible = f64::from(format.largeur) / f64::from(format.hauteur);
    let (cl, ch) = if l / h > cible { (h * cible, h) } else { (l, l / cible) };
    let (sx, sy) = ((l - cl) / 2.0, (h - ch) / 2.0);
    let base = format.unite.min((cl / f64::from(format.largeur)).floor() as u32).min((ch / f64::from(format.hauteur)).floor() as u32).max(1);
    let document = web_sys::window().and_then(|w| w.document()).ok_or("Préparation de la photo impossible.")?;
    let mut plus_petite: Option<Photo> = None;
    for reduction in [1.0, 0.85, 0.7, 0.55, 0.4, 0.3, 0.2] {
        let unite = ((f64::from(base) * reduction).floor() as u32).max(1);
        let largeur = format.max_largeur.min(unite * format.largeur);
        let hauteur = format.max_hauteur.min(unite * format.hauteur);
        let canevas: web_sys::HtmlCanvasElement = document.create_element("canvas").map_err(|_| "canevas")?.dyn_into().map_err(|_| "canevas")?;
        canevas.set_width(largeur);
        canevas.set_height(hauteur);
        let contexte: web_sys::CanvasRenderingContext2d = canevas
            .get_context("2d")
            .ok()
            .flatten()
            .and_then(|c| c.dyn_into().ok())
            .ok_or("La préparation de la photo n’est pas disponible sur cet appareil.")?;
        contexte.set_image_smoothing_enabled(true);
        let _ = js_sys::Reflect::set(&contexte, &"imageSmoothingQuality".into(), &"high".into());
        contexte.set_fill_style_str("#f7f3eb");
        contexte.fill_rect(0.0, 0.0, f64::from(largeur), f64::from(hauteur));
        if source.miroir() {
            // Caméra avant : la photo est enregistrée comme on la voit à l’écran.
            let _ = contexte.translate(f64::from(largeur), 0.0);
            let _ = contexte.scale(-1.0, 1.0);
        }
        source.dessiner(&contexte, sx, sy, cl, ch, f64::from(largeur), f64::from(hauteur)).map_err(|_| "Cette photo ne peut pas être lue sur cet appareil.")?;
        for (genre, qualites) in [("image/webp", [0.9, 0.82, 0.72, 0.62, 0.5]), ("image/jpeg", [0.88, 0.78, 0.66, 0.54, 0.42])] {
            for q in qualites {
                let Ok(data_url) = canevas.to_data_url_with_type_and_encoder_options(genre, &JsValue::from_f64(q)) else { break };
                // Navigateur sans encodeur WebP : il renvoie du PNG, on passe au JPEG.
                if !data_url.starts_with(&format!("data:{genre};base64,")) {
                    break;
                }
                let n = octets(&data_url);
                let photo = Photo { data_url, largeur, hauteur, octets: n };
                if n < MAX_OCTETS {
                    return Ok(photo);
                }
                if plus_petite.as_ref().is_none_or(|p| n < p.octets) {
                    plus_petite = Some(photo);
                }
            }
        }
    }
    Err("La photo reste trop volumineuse après compression. Choisissez une autre image.".into())
}

/// Lit un fichier image (photothèque ou appareil photo du système), orientation comprise.
pub async fn decoder(fichier: &web_sys::File) -> Result<Source, String> {
    let genre = fichier.type_();
    if !genre.is_empty() && !genre.starts_with("image/") {
        return Err("Choisissez un fichier image.".into());
    }
    if fichier.size() > MAX_SOURCE {
        return Err("Cette photo est trop volumineuse. Choisissez une image de moins de 50 Mo.".into());
    }
    let fenetre = web_sys::window().ok_or("Pas de fenêtre.")?;
    let options = web_sys::ImageBitmapOptions::new();
    let _ = js_sys::Reflect::set(&options, &"imageOrientation".into(), &"from-image".into());
    if let Ok(promesse) = fenetre.create_image_bitmap_with_blob_and_image_bitmap_options(fichier, &options) {
        if let Ok(b) = JsFuture::from(promesse).await {
            if let Ok(b) = b.dyn_into::<web_sys::ImageBitmap>() {
                return Ok(Source::Bitmap(b));
            }
        }
    }
    // Certains formats de téléphone sont lus par <img> mais pas par createImageBitmap.
    let adresse = web_sys::Url::create_object_url_with_blob(fichier).map_err(|_| "Ce format d’image ne peut pas être lu sur cet appareil.")?;
    let image = web_sys::HtmlImageElement::new().map_err(|_| "Image")?;
    let promesse = js_sys::Promise::new(&mut |ok, ko| {
        image.set_onload(Some(&ok));
        image.set_onerror(Some(&ko));
    });
    image.set_src(&adresse);
    let source = Source::Image { image: image.clone(), adresse };
    JsFuture::from(promesse).await.map_err(|_| "Ce format d’image ne peut pas être lu sur cet appareil.")?;
    image.set_onload(None);
    image.set_onerror(None);
    Ok(source)
}

#[cfg(test)]
mod tests {
    #[test]
    fn octets_base64() {
        assert_eq!(super::octets("data:image/jpeg;base64,QUJD"), 3);
        assert_eq!(super::octets("data:image/jpeg;base64,QUI="), 2);
        assert_eq!(super::octets("data:image/jpeg;base64,QQ=="), 1);
    }
}
