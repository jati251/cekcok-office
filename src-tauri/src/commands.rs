use serde::Serialize;
use std::fs;
use std::path::Path;
use std::time::{SystemTime, UNIX_EPOCH};

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FileMetadata {
    pub path: String,
    pub name: String,
    pub size_bytes: u64,
    pub modified_at_ms: Option<u64>,
    pub readonly: bool,
}

fn validate_path(path: &str) -> Result<&Path, String> {
    if path.trim().is_empty() {
        return Err("File path must not be empty".to_string());
    }
    Ok(Path::new(path))
}

fn write_bytes_atomic(path: &str, data: &[u8]) -> Result<(), String> {
    let target = validate_path(path)?;
    if let Some(parent) = target.parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create parent directory for '{}': {}", path, e))?;
        }
    }

    let nonce = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_nanos())
        .unwrap_or(0);
    let file_name = target
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| "file".to_string());
    let tmp_path = target.with_file_name(format!(".{}.{}.tmp", file_name, nonce));

    if let Err(err) = fs::write(&tmp_path, data) {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!("Failed to write file '{}': {}", path, err));
    }

    if let Err(err) = fs::rename(&tmp_path, target) {
        let _ = fs::remove_file(&tmp_path);
        return Err(format!("Failed to finalize file '{}': {}", path, err));
    }

    Ok(())
}

fn read_file_bytes_sync(path: &str) -> Result<Vec<u8>, String> {
    let target = validate_path(path)?;
    fs::read(target).map_err(|e| format!("Failed to read file bytes from '{}': {}", path, e))
}

fn read_file_text_sync(path: &str) -> Result<String, String> {
    let target = validate_path(path)?;
    fs::read_to_string(target).map_err(|e| format!("Failed to read text file '{}': {}", path, e))
}

fn get_file_metadata_sync(path: String) -> Result<FileMetadata, String> {
    let p = validate_path(&path)?;
    let meta =
        fs::metadata(p).map_err(|e| format!("Failed to read metadata for '{}': {}", path, e))?;
    let name = p
        .file_name()
        .map(|n| n.to_string_lossy().into_owned())
        .unwrap_or_else(|| path.clone());
    let modified_at_ms = meta
        .modified()
        .ok()
        .and_then(|t| t.duration_since(UNIX_EPOCH).ok())
        .map(|d| d.as_millis() as u64);

    Ok(FileMetadata {
        path,
        name,
        size_bytes: meta.len(),
        modified_at_ms,
        readonly: meta.permissions().readonly(),
    })
}

#[tauri::command]
pub async fn read_file_bytes(path: String) -> Result<Vec<u8>, String> {
    tauri::async_runtime::spawn_blocking(move || read_file_bytes_sync(&path))
        .await
        .map_err(|e| format!("File read task failed: {}", e))?
}

#[tauri::command]
pub async fn write_file_bytes(path: String, data: Vec<u8>) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || write_bytes_atomic(&path, &data))
        .await
        .map_err(|e| format!("File write task failed: {}", e))?
}

#[tauri::command]
pub async fn read_file_text(path: String) -> Result<String, String> {
    tauri::async_runtime::spawn_blocking(move || read_file_text_sync(&path))
        .await
        .map_err(|e| format!("File read task failed: {}", e))?
}

#[tauri::command]
pub async fn write_file_text(path: String, content: String) -> Result<(), String> {
    tauri::async_runtime::spawn_blocking(move || write_bytes_atomic(&path, content.as_bytes()))
        .await
        .map_err(|e| format!("File write task failed: {}", e))?
}

#[tauri::command]
pub async fn get_file_metadata(path: String) -> Result<FileMetadata, String> {
    tauri::async_runtime::spawn_blocking(move || get_file_metadata_sync(path))
        .await
        .map_err(|e| format!("File metadata task failed: {}", e))?
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::env;

    fn temp_test_path(filename: &str) -> String {
        let mut dir = env::temp_dir();
        dir.push("cekcok_office_writer_tests");
        dir.push(filename);
        dir.to_string_lossy().into_owned()
    }

    #[test]
    fn test_write_and_read_text_file() {
        let path = temp_test_path("sample_text.ckdoc");
        let content = "{\"title\":\"Hello Writer\"}";

        write_bytes_atomic(&path, content.as_bytes()).expect("write should succeed");
        let read_back = read_file_text_sync(&path).expect("read should succeed");
        assert_eq!(read_back, content);

        let meta = get_file_metadata_sync(path.clone()).expect("metadata should succeed");
        assert_eq!(meta.name, "sample_text.ckdoc");
        assert_eq!(meta.size_bytes, content.len() as u64);
        assert!(meta.modified_at_ms.is_some());

        let _ = fs::remove_file(&path);
    }

    #[test]
    fn test_write_and_read_binary_file() {
        let path = temp_test_path("sample_binary.docx");
        let payload: Vec<u8> = vec![0x50, 0x4B, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00];

        write_bytes_atomic(&path, &payload).expect("write should succeed");
        let read_back = read_file_bytes_sync(&path).expect("read should succeed");
        assert_eq!(read_back, payload);

        let _ = fs::remove_file(&path);
    }

    #[test]
    fn test_read_nonexistent_file_returns_err() {
        let path = temp_test_path("definitely_does_not_exist_12345.txt");
        let _ = fs::remove_file(&path);
        assert!(read_file_text_sync(&path).is_err());
        assert!(read_file_bytes_sync(&path).is_err());
        assert!(get_file_metadata_sync(path).is_err());
    }

    #[test]
    fn test_empty_path_rejected() {
        assert!(read_file_text_sync("").is_err());
        assert!(read_file_bytes_sync("   ").is_err());
        assert!(write_bytes_atomic("", b"hello").is_err());
        assert!(get_file_metadata_sync("".to_string()).is_err());
    }
}
