use std::net::{SocketAddr, TcpStream};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
use std::sync::Mutex;
use std::time::{Duration, Instant};

use tauri::menu::{CheckMenuItem, CheckMenuItemBuilder, Menu, MenuItem, PredefinedMenuItem};
#[cfg(not(target_os = "macos"))]
use tauri::tray::{MouseButton, MouseButtonState, TrayIconEvent};
use tauri::tray::TrayIconBuilder;
use tauri::{
    AppHandle, Manager, RunEvent, Size, State, WebviewUrl, WebviewWindow, WebviewWindowBuilder,
    WindowEvent, Wry,
};

struct AppState {
    base_url: String,
    server_child: Mutex<Option<Child>>,
    always_on_top: Mutex<bool>,
    click_through: Mutex<bool>,
    aot_item: Mutex<Option<CheckMenuItem<Wry>>>,
    ct_item: Mutex<Option<CheckMenuItem<Wry>>>,
}

fn resolve_host_and_port() -> (String, u16) {
    let host = std::env::var("HOST")
        .ok()
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .unwrap_or_else(|| "127.0.0.1".to_string());

    let mut port: u16 = std::env::var("PORT")
        .ok()
        .and_then(|s| s.trim().parse::<u16>().ok())
        .filter(|&p| p > 0)
        .unwrap_or(4455);

    let args: Vec<String> = std::env::args().collect();
    for i in 1..args.len() {
        if args[i] == "--port" {
            if let Some(val) = args.get(i + 1).and_then(|v| v.parse::<u16>().ok()) {
                if val > 0 {
                    port = val;
                }
            }
        } else if let Some(val_str) = args[i].strip_prefix("--port=") {
            if let Ok(val) = val_str.parse::<u16>() {
                if val > 0 {
                    port = val;
                }
            }
        }
    }

    (host, port)
}

fn is_port_open(host: &str, port: u16) -> bool {
    let connect_host = if host == "0.0.0.0" { "127.0.0.1" } else { host };
    let addr_str = format!("{}:{}", connect_host, port);
    if let Ok(addr) = addr_str.parse::<SocketAddr>() {
        return TcpStream::connect_timeout(&addr, Duration::from_millis(250)).is_ok();
    }
    false
}

fn find_server_dir() -> Option<PathBuf> {
    if let Ok(custom) = std::env::var("KUROCAT_SERVER_DIR") {
        let p = PathBuf::from(custom.trim());
        if p.join("server.js").is_file() {
            return Some(p);
        }
    }

    if let Ok(cwd) = std::env::current_dir() {
        for cand in [
            Some(cwd.as_path()),
            cwd.parent(),
            cwd.parent().and_then(|p| p.parent()),
        ]
        .into_iter()
        .flatten()
        {
            if cand.join("server.js").is_file() {
                return Some(cand.to_path_buf());
            }
        }
    }

    if let Ok(exe) = std::env::current_exe() {
        let mut dir = exe.parent();
        for _ in 0..5 {
            if let Some(d) = dir {
                if d.join("server.js").is_file() {
                    return Some(d.to_path_buf());
                }
                dir = d.parent();
            } else {
                break;
            }
        }
    }

    None
}

fn find_node_executable() -> PathBuf {
    #[cfg(target_os = "windows")]
    {
        let mut candidates: Vec<PathBuf> = Vec::new();
        if let Ok(nvm_home) = std::env::var("NVM_HOME") {
            candidates.push(PathBuf::from(nvm_home));
        }
        if let Ok(local_app) = std::env::var("LOCALAPPDATA") {
            candidates.push(PathBuf::from(local_app).join("nvm"));
        }
        let mut v22_dirs: Vec<(Vec<u32>, PathBuf)> = Vec::new();
        for base in candidates {
            if let Ok(entries) = std::fs::read_dir(&base) {
                for entry in entries.flatten() {
                    let name = entry.file_name().to_string_lossy().to_string();
                    if name.starts_with("v22.") || name.starts_with("v23.") || name.starts_with("v24.") {
                        let node_exe = entry.path().join("node.exe");
                        if node_exe.is_file() {
                            let ver: Vec<u32> = name
                                .trim_start_matches('v')
                                .split('.')
                                .filter_map(|s| s.parse::<u32>().ok())
                                .collect();
                            v22_dirs.push((ver, node_exe));
                        }
                    }
                }
            }
        }
        v22_dirs.sort_by(|a, b| b.0.cmp(&a.0));
        if let Some((_, best)) = v22_dirs.into_iter().next() {
            return best;
        }
    }
    #[cfg(target_os = "macos")]
    {
        if let Ok(home) = std::env::var("HOME") {
            let nvm_versions = PathBuf::from(&home).join(".nvm").join("versions").join("node");
            if let Ok(entries) = std::fs::read_dir(&nvm_versions) {
                let mut v22_dirs: Vec<(Vec<u32>, PathBuf)> = Vec::new();
                for entry in entries.flatten() {
                    let name = entry.file_name().to_string_lossy().to_string();
                    if name.starts_with("v22.") || name.starts_with("v23.") || name.starts_with("v24.") {
                        let node_bin = entry.path().join("bin").join("node");
                        if node_bin.is_file() {
                            let ver: Vec<u32> = name
                                .trim_start_matches('v')
                                .split('.')
                                .filter_map(|s| s.parse::<u32>().ok())
                                .collect();
                            v22_dirs.push((ver, node_bin));
                        }
                    }
                }
                v22_dirs.sort_by(|a, b| b.0.cmp(&a.0));
                if let Some((_, best)) = v22_dirs.into_iter().next() {
                    return best;
                }
            }
        }
        for fixed in ["/opt/homebrew/bin/node", "/usr/local/bin/node"] {
            let p = PathBuf::from(fixed);
            if p.is_file() {
                return p;
            }
        }
    }
    PathBuf::from("node")
}

fn ensure_server_running(host: &str, port: u16) -> Option<Child> {
    if is_port_open(host, port) {
        return None;
    }

    let server_dir = match find_server_dir() {
        Some(dir) => dir,
        None => {
            eprintln!("[kurocat-tauri] Could not locate server.js to auto-launch");
            return None;
        }
    };

    let node_bin = find_node_executable();
    let mut cmd = Command::new(&node_bin);
    cmd.arg(server_dir.join("server.js"))
        .current_dir(&server_dir)
        .env("HOST", host)
        .env("PORT", port.to_string())
        .stdin(Stdio::null())
        .stdout(Stdio::null())
        .stderr(Stdio::null());

    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        cmd.creation_flags(CREATE_NO_WINDOW);
    }

    match cmd.spawn() {
        Ok(mut child) => {
            let deadline = Instant::now() + Duration::from_secs(4);
            while Instant::now() < deadline {
                if is_port_open(host, port) {
                    return Some(child);
                }
                if let Ok(Some(_)) = child.try_wait() {
                    return None;
                }
                std::thread::sleep(Duration::from_millis(100));
            }
            Some(child)
        }
        Err(err) => {
            eprintln!("[kurocat-tauri] Failed to spawn server.js: {}", err);
            None
        }
    }
}

fn position_bottom_right_phys(win: &WebviewWindow, phys_w: i32, phys_h: i32) {
    let scale = win.scale_factor().unwrap_or(1.0);
    if let Ok(Some(monitor)) = win.primary_monitor() {
        let area = monitor.work_area();
        let margin_x = (16.0 * scale).round() as i32;
        let margin_y = (12.0 * scale).round() as i32;
        let x = area.position.x + (area.size.width as i32) - phys_w - margin_x;
        let y = area.position.y + (area.size.height as i32) - phys_h - margin_y;
        let _ = win.set_position(tauri::Position::Physical(tauri::PhysicalPosition::new(x, y)));
    }
}

fn position_bottom_right_logical(win: &WebviewWindow, logical_w: f64, logical_h: f64) {
    let scale = win.scale_factor().unwrap_or(1.0);
    let phys_w = (logical_w * scale).round() as i32;
    let phys_h = (logical_h * scale).round() as i32;
    position_bottom_right_phys(win, phys_w, phys_h);
}

fn create_or_focus_window(
    app: &AppHandle,
    label: &str,
    title: &str,
    path: &str,
    w: f64,
    h: f64,
) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window(label) {
        let _ = existing.unminimize();
        let _ = existing.show();
        let _ = existing.set_focus();
        return Ok(());
    }

    let state = app.state::<AppState>();
    let target = format!("{}{}", state.base_url, path);
    let parsed_url: tauri::Url = target.parse().map_err(|e| format!("Invalid URL: {}", e))?;

    let win = WebviewWindowBuilder::new(app, label, WebviewUrl::External(parsed_url))
        .title(title)
        .inner_size(w, h)
        .resizable(true)
        .decorations(true)
        .center()
        .build()
        .map_err(|e| format!("Failed to open {}: {}", label, e))?;

    let _ = win.set_focus();
    Ok(())
}

fn apply_click_through(app: &AppHandle, state: &AppState, enabled: bool) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("overlay") {
        win.set_ignore_cursor_events(enabled)
            .map_err(|e| e.to_string())?;
    }
    if let Ok(mut guard) = state.click_through.lock() {
        *guard = enabled;
    }
    if let Ok(guard) = state.ct_item.lock() {
        if let Some(item) = guard.as_ref() {
            let _ = item.set_checked(enabled);
        }
    }
    Ok(())
}

fn apply_always_on_top(app: &AppHandle, state: &AppState, enabled: bool) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("overlay") {
        win.set_always_on_top(enabled).map_err(|e| e.to_string())?;
    }
    if let Ok(mut guard) = state.always_on_top.lock() {
        *guard = enabled;
    }
    if let Ok(guard) = state.aot_item.lock() {
        if let Some(item) = guard.as_ref() {
            let _ = item.set_checked(enabled);
        }
    }
    Ok(())
}

fn apply_overlay_size(app: &AppHandle, width: f64, height: f64) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("overlay") {
        win.set_size(Size::Logical(tauri::LogicalSize::new(width, height)))
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

fn toggle_overlay_visibility(app: &AppHandle) {
    if let Some(win) = app.get_webview_window("overlay") {
        if win.is_visible().unwrap_or(true) {
            let _ = win.hide();
        } else {
            let _ = win.show();
            let _ = win.set_focus();
        }
    }
}

#[tauri::command]
async fn open_dashboard(app: AppHandle) -> Result<(), String> {
    create_or_focus_window(&app, "dashboard", "KuroCat AI Desk", "/", 1020.0, 660.0)
}

#[tauri::command]
async fn open_studio(app: AppHandle) -> Result<(), String> {
    create_or_focus_window(
        &app,
        "studio",
        "KuroCat Studio",
        "/kurocat/studio.html",
        1140.0,
        740.0,
    )
}

#[tauri::command]
async fn set_click_through(
    app: AppHandle,
    state: State<'_, AppState>,
    enabled: bool,
) -> Result<(), String> {
    apply_click_through(&app, &state, enabled)
}

#[tauri::command]
async fn set_always_on_top(
    app: AppHandle,
    state: State<'_, AppState>,
    enabled: bool,
) -> Result<(), String> {
    apply_always_on_top(&app, &state, enabled)
}

#[tauri::command]
async fn set_overlay_size(app: AppHandle, width: f64, height: f64) -> Result<(), String> {
    apply_overlay_size(&app, width, height)
}

#[tauri::command]
async fn reset_overlay_position(app: AppHandle) -> Result<(), String> {
    if let Some(win) = app.get_webview_window("overlay") {
        let size = win.outer_size().unwrap_or(tauri::PhysicalSize::new(340, 300));
        position_bottom_right_phys(&win, size.width as i32, size.height as i32);
    }
    Ok(())
}

#[tauri::command]
async fn quit_app(app: AppHandle) -> Result<(), String> {
    app.exit(0);
    Ok(())
}

pub fn run() {
    let (host, port) = resolve_host_and_port();
    let connect_host = if host == "0.0.0.0" {
        "127.0.0.1".to_string()
    } else {
        host.clone()
    };
    let base_url = format!("http://{}:{}", connect_host, port);
    let server_child = ensure_server_running(&host, port);

    let state = AppState {
        base_url,
        server_child: Mutex::new(server_child),
        always_on_top: Mutex::new(true),
        click_through: Mutex::new(false),
        aot_item: Mutex::new(None),
        ct_item: Mutex::new(None),
    };

    let app = tauri::Builder::default()
        .manage(state)
        .invoke_handler(tauri::generate_handler![
            open_dashboard,
            open_studio,
            set_click_through,
            set_always_on_top,
            set_overlay_size,
            reset_overlay_position,
            quit_app,
        ])
        .on_window_event(|win, event| {
            if win.label() == "overlay" {
                if let WindowEvent::CloseRequested { api, .. } = event {
                    api.prevent_close();
                    let _ = win.hide();
                }
            }
        })
        .setup(|app| {
            let handle = app.handle();
            let app_state = app.state::<AppState>();
            let overlay_url: tauri::Url = format!("{}/?overlay=1&tauri=1", app_state.base_url)
                .parse()
                .expect("invalid overlay URL");

            let overlay =
                WebviewWindowBuilder::new(app, "overlay", WebviewUrl::External(overlay_url))
                    .title("KuroCat")
                    .inner_size(340.0, 300.0)
                    .min_inner_size(200.0, 178.0)
                    .resizable(true)
                    .decorations(false)
                    .transparent(true)
                    .shadow(false)
                    .always_on_top(true)
                    .visible_on_all_workspaces(true)
                    .skip_taskbar(true)
                    .visible(false)
                    .build()?;

            position_bottom_right_logical(&overlay, 340.0, 300.0);
            let _ = overlay.show();

            let show_hide = MenuItem::with_id(app, "show_hide", "Show / Hide Cat", true, None::<&str>)?;
            let aot_item = CheckMenuItemBuilder::with_id("always_on_top", "Always on Top")
                .checked(true)
                .build(app)?;
            let ct_item = CheckMenuItemBuilder::with_id("click_through", "Click-Through (Lock)")
                .checked(false)
                .build(app)?;

            if let Ok(mut g) = app_state.aot_item.lock() {
                *g = Some(aot_item.clone());
            }
            if let Ok(mut g) = app_state.ct_item.lock() {
                *g = Some(ct_item.clone());
            }

            let sep1 = PredefinedMenuItem::separator(app)?;
            let size_s = MenuItem::with_id(app, "size_s", "Size: Small (240px)", true, None::<&str>)?;
            let size_m = MenuItem::with_id(app, "size_m", "Size: Medium (340px)", true, None::<&str>)?;
            let size_l = MenuItem::with_id(app, "size_l", "Size: Large (460px)", true, None::<&str>)?;
            let reset_pos = MenuItem::with_id(app, "reset_pos", "Reset Position", true, None::<&str>)?;

            let sep2 = PredefinedMenuItem::separator(app)?;
            let dash_item = MenuItem::with_id(app, "open_dashboard", "Open Dashboard", true, None::<&str>)?;
            let studio_item = MenuItem::with_id(app, "open_studio", "Open KuroCat Studio", true, None::<&str>)?;

            let sep3 = PredefinedMenuItem::separator(app)?;
            let quit_item = MenuItem::with_id(app, "quit", "Quit KuroCat", true, None::<&str>)?;

            let tray_menu = Menu::with_items(
                app,
                &[
                    &show_hide,
                    &aot_item,
                    &ct_item,
                    &sep1,
                    &size_s,
                    &size_m,
                    &size_l,
                    &reset_pos,
                    &sep2,
                    &dash_item,
                    &studio_item,
                    &sep3,
                    &quit_item,
                ],
            )?;

            let tray_icon = tauri::image::Image::from_bytes(include_bytes!("../icons/32x32.png"))?;

            let _tray = TrayIconBuilder::with_id("kurocat-tray")
                .icon(tray_icon)
                .tooltip("KuroCat AI Desk")
                .menu(&tray_menu)
                .show_menu_on_left_click(cfg!(target_os = "macos"))
                .on_tray_icon_event(|tray, event| {
                    #[cfg(not(target_os = "macos"))]
                    if let TrayIconEvent::Click {
                        button: MouseButton::Left,
                        button_state: MouseButtonState::Up,
                        ..
                    } = event
                    {
                        toggle_overlay_visibility(tray.app_handle());
                    }
                    #[cfg(target_os = "macos")]
                    let _ = (tray, event);
                })
                .on_menu_event(|app, event| {
                    let st = app.state::<AppState>();
                    match event.id.as_ref() {
                        "show_hide" => toggle_overlay_visibility(app),
                        "always_on_top" => {
                            let next = !st.always_on_top.lock().map(|g| *g).unwrap_or(true);
                            let _ = apply_always_on_top(app, &st, next);
                        }
                        "click_through" => {
                            let next = !st.click_through.lock().map(|g| *g).unwrap_or(false);
                            let _ = apply_click_through(app, &st, next);
                        }
                        "size_s" => {
                            let _ = apply_overlay_size(app, 240.0, 214.0);
                        }
                        "size_m" => {
                            let _ = apply_overlay_size(app, 340.0, 300.0);
                        }
                        "size_l" => {
                            let _ = apply_overlay_size(app, 460.0, 408.0);
                        }
                        "reset_pos" => {
                            if let Some(win) = app.get_webview_window("overlay") {
                                let size = win.outer_size().unwrap_or(tauri::PhysicalSize::new(340, 300));
                                position_bottom_right_phys(&win, size.width as i32, size.height as i32);
                            }
                        }
                        "open_dashboard" => {
                            let h = app.clone();
                            tauri::async_runtime::spawn(async move {
                                let _ = create_or_focus_window(&h, "dashboard", "KuroCat AI Desk", "/", 1020.0, 660.0);
                            });
                        }
                        "open_studio" => {
                            let h = app.clone();
                            tauri::async_runtime::spawn(async move {
                                let _ = create_or_focus_window(
                                    &h,
                                    "studio",
                                    "KuroCat Studio",
                                    "/kurocat/studio.html",
                                    1140.0,
                                    740.0,
                                );
                            });
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .build(handle)?;

            Ok(())
        })
        .build(tauri::generate_context!())
        .expect("error while building KuroCat AI Desk");

    app.run(|app_handle, event| {
        if let RunEvent::Exit = event {
            if let Some(st) = app_handle.try_state::<AppState>() {
                if let Ok(mut guard) = st.server_child.lock() {
                    if let Some(mut child) = guard.take() {
                        let _ = child.kill();
                    }
                }
            }
        }
    });
}
