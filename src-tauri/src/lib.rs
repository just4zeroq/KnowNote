mod mcp;
mod mcp_runtime;
mod device;
mod backup;
mod skills;
mod ai;
mod plugin;

use mcp::{start_mcp_stdio_server, stop_mcp_server, send_mcp_message, McpServerManager};
use mcp_runtime::{cancel_mcp_runtime_install, inspect_mcp_runtime, install_mcp_runtime, RuntimeInstallManager};
use device::get_device_id;
use backup::{export_app_data, import_app_data, import_app_data_from_file};
use skills::import_skill_zip;
use ai::{ai_binary_request, ai_chat_completion_stream, ai_json_request, ai_multipart_request, cancel_ai_request, AiRequestManager};
use plugin::{
    list_plugins, get_plugin, install_plugin, uninstall_plugin,
    read_plugin_file, write_plugin_file, delete_plugin_file,
    get_plugin_config, save_plugin_config, is_plugin_enabled,
    enable_plugin_cmd, disable_plugin_cmd, get_app_version,
    check_plugin_compatibility, get_plugin_install_info,
    get_enabled_plugins,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_shell::init())
        .plugin(tauri_plugin_store::Builder::new().build())
        .plugin(tauri_plugin_fs::init())
        .plugin(tauri_plugin_dialog::init())
        .plugin(tauri_plugin_http::init())
        .plugin(tauri_plugin_os::init())
        .plugin(tauri_plugin_sql::Builder::default().build())
        .manage(McpServerManager::new())
        .manage(RuntimeInstallManager::new())
        .manage(AiRequestManager::new())
        .invoke_handler(tauri::generate_handler![
            start_mcp_stdio_server,
            stop_mcp_server,
            send_mcp_message,
            inspect_mcp_runtime,
            install_mcp_runtime,
            cancel_mcp_runtime_install,
            get_device_id,
            export_app_data,
            import_app_data,
            import_app_data_from_file,
            import_skill_zip,
            ai_json_request,
            ai_binary_request,
            ai_multipart_request,
            ai_chat_completion_stream,
            cancel_ai_request,
            // 插件命令
            list_plugins,
            get_plugin,
            install_plugin,
            uninstall_plugin,
            read_plugin_file,
            write_plugin_file,
            delete_plugin_file,
            get_plugin_config,
            save_plugin_config,
            is_plugin_enabled,
            enable_plugin_cmd,
            disable_plugin_cmd,
            get_app_version,
            check_plugin_compatibility,
            get_plugin_install_info,
            get_enabled_plugins,
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
