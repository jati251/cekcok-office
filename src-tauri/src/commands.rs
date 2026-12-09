use serde::Serialize;
use std::fs;
use std::path::Path;
use std::time::UNIX_EPOCH;

#[derive(Debug, Clone, Serialize, PartialEq, Eq)]
#[serde(rename_all = "camelCase")]
pub struct FileMetadata {
    pub path: String,
    pub name: String,
    pub size_bytes: u64,
    pub modified_at_ms: Option<u64>,
    pub readonly: bool,
}

#[tauri::command]
pub fn read_file_bytes(path: String) -> Result<Vec<u8>, String> {
    fs::read(&path).map_err(|e| format!("Failed to read file bytes from '{}': {}", path, e))
}

#[tauri::command]
pub fn write_file_bytes(path: String, data: Vec<u8>) -> Result<(), String> {
    if let Some(parent) = Path::new(&path).parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create parent directory for '{}': {}", path, e))?;
        }
    }
    fs::write(&path, data).map_err(|e| format!("Failed to write file bytes to '{}': {}", path, e))
}

#[tauri::command]
pub fn read_file_text(path: String) -> Result<String, String> {
    fs::read_to_string(&path).map_err(|e| format!("Failed to read text file '{}': {}", path, e))
}

#[tauri::command]
pub fn write_file_text(path: String, content: String) -> Result<(), String> {
    if let Some(parent) = Path::new(&path).parent() {
        if !parent.as_os_str().is_empty() {
            fs::create_dir_all(parent)
                .map_err(|e| format!("Failed to create parent directory for '{}': {}", path, e))?;
        }
    }
    fs::write(&path, content).map_err(|e| format!("Failed to write text file '{}': {}", path, e))
}

#[tauri::command]
pub fn get_file_metadata(path: String) -> Result<FileMetadata, String> {
    let p = Path::new(&path);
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
        let content = "{\"title\":\"Hello Writer\"}".to_string();

        write_file_text(path.clone(), content.clone()).expect("write_file_text should succeed");
        let read_back = read_file_text(path.clone()).expect("read_file_text should succeed");
        assert_eq!(read_back, content);

        let meta = get_file_metadata(path.clone()).expect("get_file_metadata should succeed");
        assert_eq!(meta.name, "sample_text.ckdoc");
        assert_eq!(meta.size_bytes, content.len() as u64);
        assert!(meta.modified_at_ms.is_some());

        let _ = fs::remove_file(&path);
    }

    #[test]
    fn test_write_and_read_binary_file() {
        let path = temp_test_path("sample_binary.docx");
        let payload: Vec<u8> = vec![0x50, 0x4B, 0x03, 0x04, 0x14, 0x00, 0x06, 0x00];

        write_file_bytes(path.clone(), payload.clone()).expect("write_file_bytes should succeed");
        let read_back = read_file_bytes(path.clone()).expect("read_file_bytes should succeed");
        assert_eq!(read_back, payload);

        let _ = fs::remove_file(&path);
    }

    #[test]
    fn test_read_nonexistent_file_returns_err() {
        let path = temp_test_path("definitely_does_not_exist_12345.txt");
        let _ = fs::remove_file(&path);
        assert!(read_file_text(path.clone()).is_err());
        assert!(read_file_bytes(path.clone()).is_err());
        assert!(get_file_metadata(path).is_err());
    }
}
