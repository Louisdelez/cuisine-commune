//! Port de la validation des photos de `server/social-server.mjs`
//! (`inspectPhotoBuffer`, `decodePhotoDataUrl`) : signatures, dimensions, ratios, taille.

use crate::error::HttpError;
use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use serde_json::Value;
use std::sync::LazyLock;

const MAX_IMAGE_DIMENSION: u64 = 12_000;
const MAX_IMAGE_PIXELS: u64 = 24_000_000;
pub const STORY_PHOTO_RATIO: f64 = 9.0 / 16.0;
pub const POST_PHOTO_RATIO: f64 = 4.0 / 5.0;

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Dimensions {
    pub width: u64,
    pub height: u64,
}

fn u16_be(b: &[u8], o: usize) -> u64 {
    u64::from(u16::from_be_bytes([b[o], b[o + 1]]))
}
fn u16_le(b: &[u8], o: usize) -> u64 {
    u64::from(u16::from_le_bytes([b[o], b[o + 1]]))
}
fn u32_be(b: &[u8], o: usize) -> u64 {
    u64::from(u32::from_be_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]))
}
fn u32_le(b: &[u8], o: usize) -> u64 {
    u64::from(u32::from_le_bytes([b[o], b[o + 1], b[o + 2], b[o + 3]]))
}
fn u24_le(b: &[u8], o: usize) -> u64 {
    u64::from(b[o]) | (u64::from(b[o + 1]) << 8) | (u64::from(b[o + 2]) << 16)
}

pub fn read_jpeg_dimensions(buffer: &[u8]) -> Option<Dimensions> {
    let n = buffer.len();
    if n < 8 || buffer[0] != 0xff || buffer[1] != 0xd8 || buffer[n - 2] != 0xff || buffer[n - 1] != 0xd9 {
        return None;
    }
    const FRAME: [u8; 13] = [0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf];
    let mut offset = 2usize;
    let mut dimensions = None;
    while offset + 4 <= n {
        if buffer[offset] != 0xff {
            offset += 1;
            continue;
        }
        while offset < n && buffer[offset] == 0xff {
            offset += 1;
        }
        let marker = buffer.get(offset).copied();
        offset += 1;
        if marker == Some(0xd9) {
            break;
        }
        if let Some(m) = marker {
            if m == 0x01 || (0xd0..=0xd7).contains(&m) {
                continue;
            }
        }
        if offset + 2 > n {
            return None;
        }
        let segment_length = u16_be(buffer, offset) as usize;
        if segment_length < 2 || offset + segment_length > n {
            return None;
        }
        if marker.is_some_and(|m| FRAME.contains(&m)) {
            if segment_length < 7 {
                return None;
            }
            dimensions = Some(Dimensions { width: u16_be(buffer, offset + 5), height: u16_be(buffer, offset + 3) });
        }
        if marker == Some(0xda) {
            return dimensions;
        }
        offset += segment_length;
    }
    None
}

pub fn read_png_dimensions(buffer: &[u8]) -> Option<Dimensions> {
    const SIGNATURE: [u8; 8] = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
    let n = buffer.len();
    if n < 45 || buffer[..8] != SIGNATURE {
        return None;
    }
    let mut offset = 8usize;
    let mut dimensions = None;
    let mut saw_image_data = false;
    let mut saw_end = false;
    while offset + 12 <= n {
        let chunk_length = u32_be(buffer, offset) as usize;
        let chunk_end = offset + 12 + chunk_length;
        if chunk_end > n {
            return None;
        }
        let chunk_type = &buffer[offset + 4..offset + 8];
        if offset == 8 && (chunk_type != b"IHDR" || chunk_length != 13) {
            return None;
        }
        match chunk_type {
            b"IHDR" => {
                if dimensions.is_some() || chunk_length != 13 {
                    return None;
                }
                dimensions = Some(Dimensions { width: u32_be(buffer, offset + 8), height: u32_be(buffer, offset + 12) });
            }
            b"IDAT" => saw_image_data |= chunk_length > 0,
            b"acTL" => return None,
            b"IEND" => {
                if chunk_length != 0 {
                    return None;
                }
                saw_end = true;
                offset = chunk_end;
                break;
            }
            _ => {}
        }
        offset = chunk_end;
    }
    if saw_image_data && saw_end && offset == n { dimensions } else { None }
}

pub fn read_webp_dimensions(buffer: &[u8]) -> Option<Dimensions> {
    let n = buffer.len();
    if n < 30 || &buffer[0..4] != b"RIFF" || &buffer[8..12] != b"WEBP" || u32_le(buffer, 4) + 8 != n as u64 {
        return None;
    }
    let mut offset = 12usize;
    let mut dimensions: Option<Dimensions> = None;
    let mut saw_payload = false;
    while offset + 8 <= n {
        let chunk = &buffer[offset..offset + 4];
        let chunk_length = u32_le(buffer, offset + 4) as usize;
        let data = offset + 8;
        let chunk_end = data + chunk_length;
        let padded_end = chunk_end + (chunk_length % 2);
        if chunk_end > n || padded_end > n {
            return None;
        }
        if chunk == b"ANIM" || chunk == b"ANMF" {
            return None;
        }
        if chunk == b"VP8X" {
            if offset != 12 || dimensions.is_some() || saw_payload || chunk_length != 10 || (buffer[data] & 0x02) != 0 {
                return None;
            }
            dimensions = Some(Dimensions { width: u24_le(buffer, data + 4) + 1, height: u24_le(buffer, data + 7) + 1 });
        } else if chunk == b"VP8L" && chunk_length >= 5 && buffer[data] == 0x2f {
            if saw_payload {
                return None;
            }
            let b = |i: usize| u64::from(buffer[data + i]);
            let payload = Dimensions {
                width: 1 + b(1) + ((b(2) & 0x3f) << 8),
                height: 1 + (b(2) >> 6) + (b(3) << 2) + ((b(4) & 0x0f) << 10),
            };
            if dimensions.is_some_and(|d| d != payload) {
                return None;
            }
            dimensions = Some(payload);
            saw_payload = true;
        } else if chunk == b"VP8 " && chunk_length >= 10
            && buffer[data + 3] == 0x9d && buffer[data + 4] == 0x01 && buffer[data + 5] == 0x2a
        {
            if saw_payload {
                return None;
            }
            let payload = Dimensions { width: u16_le(buffer, data + 6) & 0x3fff, height: u16_le(buffer, data + 8) & 0x3fff };
            if dimensions.is_some_and(|d| d != payload) {
                return None;
            }
            dimensions = Some(payload);
            saw_payload = true;
        }
        offset = padded_end;
    }
    if offset == n && saw_payload { dimensions } else { None }
}

fn dimensions_supported(d: &Dimensions) -> bool {
    d.width != 0 && d.height != 0 && d.width <= MAX_IMAGE_DIMENSION && d.height <= MAX_IMAGE_DIMENSION
        && d.width * d.height <= MAX_IMAGE_PIXELS
}

fn ratio_matches(d: &Dimensions, ratio: f64) -> bool {
    (d.width as f64 / d.height as f64 - ratio).abs() <= 0.01
}

/// `inspectPhotoBuffer(fileName, buffer, ratios)` : type de contenu si la photo est valide.
pub fn inspect_photo_buffer(file_name: &str, buffer: &[u8], ratios: &[f64]) -> Option<&'static str> {
    let dimensions = if file_name.ends_with(".png") {
        read_png_dimensions(buffer)
    } else if file_name.ends_with(".webp") {
        read_webp_dimensions(buffer)
    } else if file_name.ends_with(".jpg") {
        read_jpeg_dimensions(buffer)
    } else {
        None
    }?;
    if !dimensions_supported(&dimensions) || !ratios.iter().any(|r| ratio_matches(&dimensions, *r)) {
        return None;
    }
    Some(if file_name.ends_with(".png") {
        "image/png"
    } else if file_name.ends_with(".webp") {
        "image/webp"
    } else {
        "image/jpeg"
    })
}

pub struct DecodedPhoto {
    pub buffer: Vec<u8>,
    pub extension: &'static str,
}

static DATA_URL: LazyLock<regex::Regex> =
    LazyLock::new(|| regex::Regex::new(r"^data:(image/(?:jpeg|png|webp));base64,([a-zA-Z0-9+/=\r\n]+)$").unwrap());
static BASE64_STRICT: LazyLock<regex::Regex> = LazyLock::new(|| {
    regex::Regex::new(r"^(?:[a-zA-Z0-9+/]{4})*(?:[a-zA-Z0-9+/]{2}==|[a-zA-Z0-9+/]{3}=)?$").unwrap()
});

/// `decodePhotoDataUrl(value, maximumBytes, ratio)`.
pub fn decode_photo_data_url(value: Option<&Value>, maximum_bytes: usize, ratio: f64) -> Result<DecodedPhoto, HttpError> {
    let Some(Value::String(value)) = value else {
        return Err(HttpError::bad_request("La photo est requise."));
    };
    let Some(captures) = DATA_URL.captures(value) else {
        return Err(HttpError::bad_request("Format de photo non pris en charge."));
    };
    let media_type = captures.get(1).map_or("", |m| m.as_str());
    let encoded: String = captures[2].chars().filter(|c| *c != '\r' && *c != '\n').collect();
    if encoded.len() as f64 > (maximum_bytes as f64 * 4.0 / 3.0).ceil() + 8.0 {
        return Err(HttpError::new(413, "La photo est trop volumineuse."));
    }
    if encoded.len() % 4 != 0 || !BASE64_STRICT.is_match(&encoded) {
        return Err(HttpError::bad_request("Encodage de photo invalide."));
    }
    let buffer = base64::engine::GeneralPurpose::new(
        &base64::alphabet::STANDARD,
        base64::engine::GeneralPurposeConfig::new().with_decode_allow_trailing_bits(true),
    )
    .decode(&encoded)
    .map_err(|_| HttpError::bad_request("Encodage de photo invalide."))?;
    if STANDARD.encode(&buffer) != encoded {
        return Err(HttpError::bad_request("Encodage de photo invalide."));
    }
    if buffer.is_empty() || buffer.len() > maximum_bytes {
        return Err(HttpError::new(413, "La photo est trop volumineuse."));
    }
    let (dimensions, extension) = match media_type {
        "image/png" => (read_png_dimensions(&buffer), "png"),
        "image/jpeg" => (read_jpeg_dimensions(&buffer), "jpg"),
        _ => (read_webp_dimensions(&buffer), "webp"),
    };
    let Some(dimensions) = dimensions else {
        return Err(HttpError::bad_request("Le contenu envoyé n’est pas une image valide."));
    };
    if !dimensions_supported(&dimensions) {
        return Err(HttpError::bad_request("Les dimensions de cette image ne sont pas prises en charge."));
    }
    if !ratio_matches(&dimensions, ratio) {
        return Err(HttpError::bad_request(if ratio == STORY_PHOTO_RATIO {
            "La photo de story doit être au format vertical 9:16."
        } else {
            "La photo de publication doit être au format 4:5."
        }));
    }
    Ok(DecodedPhoto { buffer, extension })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;

    pub const STORY_PNG: &str = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAWgAAAKAAQMAAACL1HDkAAAAA1BMVEUXPTIcLJERAAAAM0lEQVR42u3BgQAAAADDoPlTn+AGVQEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAADAN3MAAAFOwNHMAAAAAElFTkSuQmCC";
    const SQUARE_PNG: &str = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";

    fn message(result: Result<DecodedPhoto, HttpError>) -> (u16, String) {
        let error = result.err().unwrap();
        (error.status, error.message)
    }

    #[test]
    fn story_9_16_et_publication_4_5() {
        let story = decode_photo_data_url(Some(&json!(STORY_PNG)), 2 * 1024 * 1024, STORY_PHOTO_RATIO).unwrap();
        assert_eq!(story.extension, "png");
        assert_eq!(read_png_dimensions(&story.buffer), Some(Dimensions { width: 360, height: 640 }));
        assert_eq!(inspect_photo_buffer("x.png", &story.buffer, &[STORY_PHOTO_RATIO]), Some("image/png"));
        assert_eq!(inspect_photo_buffer("x.png", &story.buffer, &[POST_PHOTO_RATIO]), None);
        assert_eq!(inspect_photo_buffer("x.jpg", &story.buffer, &[STORY_PHOTO_RATIO]), None);
        assert_eq!(
            message(decode_photo_data_url(Some(&json!(STORY_PNG)), 2 * 1024 * 1024, POST_PHOTO_RATIO)),
            (400, "La photo de publication doit être au format 4:5.".into())
        );
        assert_eq!(
            message(decode_photo_data_url(Some(&json!(SQUARE_PNG)), 2 * 1024 * 1024, STORY_PHOTO_RATIO)),
            (400, "La photo de story doit être au format vertical 9:16.".into())
        );
    }

    #[test]
    fn refus_des_entrees_invalides() {
        let limit = 2 * 1024 * 1024;
        assert_eq!(message(decode_photo_data_url(None, limit, STORY_PHOTO_RATIO)), (400, "La photo est requise.".into()));
        assert_eq!(
            message(decode_photo_data_url(Some(&json!("data:image/gif;base64,AAAA")), limit, STORY_PHOTO_RATIO)),
            (400, "Format de photo non pris en charge.".into())
        );
        assert_eq!(
            message(decode_photo_data_url(Some(&json!("data:image/png;base64,AAA")), limit, STORY_PHOTO_RATIO)),
            (400, "Encodage de photo invalide.".into())
        );
        // Bits de fin non nuls : refusé comme Node (le réencodage diffère).
        assert_eq!(
            message(decode_photo_data_url(Some(&json!("data:image/png;base64,AB==")), limit, STORY_PHOTO_RATIO)),
            (400, "Encodage de photo invalide.".into())
        );
        assert_eq!(
            message(decode_photo_data_url(Some(&json!(STORY_PNG)), 100, STORY_PHOTO_RATIO)),
            (413, "La photo est trop volumineuse.".into())
        );
        // JPEG minimal 9:16 (SOF0 360×640 puis SOS).
        let jpeg = [
            0xff, 0xd8, 0xff, 0xc0, 0x00, 0x0b, 0x08, 0x02, 0x80, 0x01, 0x68, 0x01, 0x01, 0x11, 0x00, 0xff, 0xda, 0x00, 0x02, 0xff, 0xd9,
        ];
        assert_eq!(read_jpeg_dimensions(&jpeg), Some(Dimensions { width: 360, height: 640 }));
        assert_eq!(inspect_photo_buffer("a.jpg", &jpeg, &[STORY_PHOTO_RATIO]), Some("image/jpeg"));
        assert_eq!(read_jpeg_dimensions(&jpeg[..10]), None);
        // WebP VP8L 4:5 (400×500) minimal.
        let mut webp = b"RIFF\0\0\0\0WEBPVP8L".to_vec();
        let (w, h) = (400u32 - 1, 500u32 - 1);
        let bits = w | (h << 14);
        let payload = [0x2f, bits as u8, (bits >> 8) as u8, (bits >> 16) as u8, (bits >> 24) as u8, 0];
        webp.extend_from_slice(&(payload.len() as u32).to_le_bytes());
        webp.extend_from_slice(&payload);
        webp.extend_from_slice(&[0; 8]); // chunk « libre » de bourrage
        webp[34 - 8..34].copy_from_slice(b"JUNK\0\0\0\0");
        let total = (webp.len() - 8) as u32;
        webp[4..8].copy_from_slice(&total.to_le_bytes());
        assert_eq!(read_webp_dimensions(&webp), Some(Dimensions { width: 400, height: 500 }));
        assert_eq!(inspect_photo_buffer("a.webp", &webp, &[POST_PHOTO_RATIO]), Some("image/webp"));
    }
}
