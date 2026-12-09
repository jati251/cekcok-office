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
                .text("file:new", "New Document\tCmdOrCtrl+N")
                .text("file:new-sheet", "New Spreadsheet")
                .text("file:new-slide", "New Presentation")
                .text("file:open", "Open...\tCmdOrCtrl+O")
                .separator()
                .text("file:save", "Save\tCmdOrCtrl+S")
                .text("file:save-as", "Save As...\tCmdOrCtrl+Shift+S")
                .separator()
                .text("file:export-docx", "Export as DOCX...")
                .text("file:export-md", "Export as Markdown...")
                .text("file:export-html", "Export as HTML...")
                .text("file:print", "Print / Save PDF...\tCmdOrCtrl+P")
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
                .text("edit:find-replace", "Find & Replace\tCmdOrCtrl+F")
                .build()?;

            let view_menu = SubmenuBuilder::new(app, "View")
                .text("view:home", "Home Dashboard")
                .separator()
                .text("view:outline", "Document Outline")
                .text("view:focus", "Focus Mode")
                .separator()
                .text("zoom_in", "Zoom In\tCmdOrCtrl+=")
                .text("zoom_out", "Zoom Out\tCmdOrCtrl+-")
                .text("zoom_reset", "Reset Zoom\tCmdOrCtrl+0")
                .build()?;

            let help_menu = SubmenuBuilder::new(app, "Help")
                .text("help:check-updates", "Check for Updates...")
                .separator()
                .text("help:about", "About Cekcok Office")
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
