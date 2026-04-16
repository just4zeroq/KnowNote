use tauri::App;
#[cfg(target_os = "windows")]
use tauri::Manager;
use crate::screenshot::cleanup_temp_screenshot_dir;
use crate::window;
use crate::tray::create_tray;
use crate::refs::init_db;
use crate::attribute_view::init_av_db;

pub fn setup_app(app: &mut App) -> Result<(), Box<dyn std::error::Error>> {
    let app_handle = app.handle();

    // 初始化数据库
    if let Some(app_data_dir) = app_handle.path().app_data_dir().ok() {
        // 初始化引用数据库
        if let Err(e) = init_db(app_data_dir.clone()) {
            eprintln!("[Refs] Failed to initialize database: {}", e);
        }
        // 初始化属性视图数据库
        if let Err(e) = init_av_db(app_data_dir) {
            eprintln!("[AttributeView] Failed to initialize database: {}", e);
        }
    }

    cleanup_temp_screenshot_dir(&app_handle);

    // 在 Windows 上明确禁用窗口装饰
    #[cfg(target_os = "windows")]
    {
        if let Some(window) = app_handle.get_webview_window("main") {
            let _ = window.set_decorations(false);
            let _ = window.set_title("NoteGen");
        }
    }

    // 设置窗口事件监听器
    window::setup_window_events(&app_handle)?;

    // 创建系统托盘
    let _tray = create_tray(&app_handle)?;

    Ok(())
}
