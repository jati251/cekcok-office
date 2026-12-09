mod commands;

use tauri::menu::{MenuBuilder, SubmenuBuilder};
use tauri::Emitter;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_process::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .setup(|app| {
            let file_menu = SubmenuBuilder::new(app, "File")
                .text("new_document", "New Document\tCmdOrCtrl+N")
                .text("open_document", "Open...\tCmdOrCtrl+O")
                .separator()
                .text("save_document", "Save\tCmdOrCtrl+S")
                .text("save_document_as", "Save As...\tCmdOrCtrl+Shift+S")
                .separator()
                .text("export_docx", "Export as DOCX...")
                .text("export_markdown", "Export as Markdown...")
                .text("export_html", "Export as HTML...")
                .text("print_document", "Print / Save PDF...\tCmdOrCtrl+P")
                .separator()
                .close_window()
                .quit()
                .build()?;

            let edit_menu = SubmenuBuilder::new(app, "Edit")
                .undo()
                .redo()
                .separator()
                .cut()
                .copy()
                .paste()
                .select_all()
                .separator()
                .text("find_replace", "Find & Replace\tCmdOrCtrl+F")
                .build()?;

            let view_menu = SubmenuBuilder::new(app, "View")
                .text("toggle_outline", "Document Outline")
                .text("toggle_focus_mode", "Focus Mode")
                .separator()
                .text("zoom_in", "Zoom In\tCmdOrCtrl+=")
                .text("zoom_out", "Zoom Out\tCmdOrCtrl+-")
                .text("zoom_reset", "Reset Zoom\tCmdOrCtrl+0")
                .build()?;

            let help_menu = SubmenuBuilder::new(app, "Help")
                .text("check_updates", "Check for Updates...")
                .separator()
                .text("about_app", "About Cekcok Office Writer")
                .build()?;

            let menu = MenuBuilder::new(app)
                .items(&[&file_menu, &edit_menu, &view_menu, &help_menu])
                .build()?;

            app.set_menu(menu)?;

            Ok(())
        })
        .on_menu_event(|app, event| {
            let action_id = event.id().as_ref();
            let _ = app.emit("native-menu-action", action_id);
        })
        .invoke_handler(tauri::generate_handler![
            commands::read_file_bytes,
            commands::write_file_bytes,
            commands::read_file_text,
            commands::write_file_text,
            commands::get_file_metadata
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
