fn main() {
    let attrs = tauri_build::Attributes::new().app_manifest(
        tauri_build::AppManifest::new().commands(&[
            "open_dashboard",
            "open_studio",
            "set_click_through",
            "set_always_on_top",
            "set_overlay_size",
            "reset_overlay_position",
            "quit_app",
        ]),
    );
    tauri_build::try_build(attrs).expect("failed to run tauri-build");
}
