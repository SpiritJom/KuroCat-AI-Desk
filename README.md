# KuroCat AI Desk

Zero-dependency interactive desktop pet & live AI agent dashboard powered by [**KuroCat**](https://github.com/chanke17/KuroCat).

Watch KuroCat type, click, switch gears, and nap on your desk — while automatically monitoring active coding tasks from **Antigravity**, **OpenCode**, **Claude Code**, and **OpenAI Codex** running concurrently (including local LLM workers). Or run in **Pet-Only mode** with just the centered cat when no agents are connected.

---

## Features

- **Zero npm dependencies** — Pure Node.js server (`http`, `fs`, `path`, `node:sqlite`) + static HTML/Canvas UI.
- **Auto-discovery providers (`enabled: "auto"`)** — Automatically shows only the agents detected on your machine:
  - **Antigravity**: Reads `~/.gemini/antigravity/brain/*/.system_generated/logs/transcript.jsonl` in read-only tail mode (Node 18+).
  - **OpenCode**: Reads `~/.local/share/opencode/opencode.db` (`session_v2` / `session_message`) in read-only mode (requires **Node >= 22.5** for built-in `node:sqlite`). Supports multiple parallel sessions cleanly.
  - **Claude Code**: Reads `~/.claude/projects/*/*.jsonl` in read-only tail mode (Node 18+). Supports multiple parallel sessions cleanly.
  - **OpenAI Codex**: Reads `~/.codex/sessions/**/rollout-*.jsonl` in read-only tail mode (Node 18+). Supports multiple parallel sessions cleanly.
- **Centered Pet-Only Mode & Responsive Dashboard** — When no supported agents are detected (or when launched with `--pet-only`), the task sidebar hides automatically and KuroCat sits centered on screen. In dashboard mode, the control dock wraps into compact chips and stacks cleanly on narrow/small windows so controls never overlap the task panel.
- **KuroCat Studio, Saved Cats & `.kurocat` v1 Import/Export** — Switch cat breeds, customize coat/eyes/gear/shape, **Import & Export `.kurocat` v1 skins** compatible with Community Plaza ([workshop.kurocat.cc](https://workshop.kurocat.cc/)), save custom **Cat Looks** & **Gear Builds** to `localStorage`, and customize RGB/UI themes (`/kurocat/studio.html`).
- **Cozy Sound Packs, Cat Purr & Single Audio Leader** — Real mechanical switch & mouse click audio packs plus a synthesized **Cat Purr** sound when petting KuroCat or when KuroCat naps (with independent **Master / Keys / Mouse / Purr** volume sliders). Built-in **Single Audio Leader** coordination automatically ensures only one open window plays audio (`Tauri Overlay > Dashboard > Studio > OBS`) when multiple views are open simultaneously.
- **OBS Overlay Mode** — Open `http://127.0.0.1:4455/?overlay=1` (transparent background) or `http://127.0.0.1:4455/?overlay=1&bg=green` (green screen) as a Browser Source in **OBS Studio**, with quick-copy links in the `⋯` menu.
- **Global Keyboard & Mouse Hook (Windows & macOS)** — Optional local SSE bridge (`key-bridge.py` / `key-bridge.ps1` on Windows, event-driven `CGEventTap` (`ListenOnly`) in `key-bridge-mac.py` on macOS) captures real keystrokes and mouse actions outside the browser with low CPU using macOS **Input Monitoring** permission, without storing or logging typed text.

---

## Quick Start

```bash
git clone https://github.com/SpiritJom/KuroCat-AI-Desk.git
cd KuroCat-AI-Desk
node server.js
```

Then open **http://127.0.0.1:4455** in your browser.

- **Windows:** `start.bat` or `./start.ps1`
- **macOS / Linux:** `chmod +x start.sh && ./start.sh` (or `node server.js`)

### Pet-Only Mode (No Agent Panel)

```bash
node server.js --pet-only
# or: npm run start:pet
```

### Native Transparent Desktop Overlay (Tauri 2)

**Prerequisites:** Rust toolchain + WebView2 Runtime on Windows; Rust toolchain + Xcode Command Line Tools on macOS.

**Commands:**
- `npm run desktop` — dev/debug build & run (faster compile, unoptimized)
- `start-desktop.bat` or `npm run desktop:release` — optimized release build & run (lower CPU/RAM, recommended for daily use)
- `npm run desktop:build` — packages a standalone installer / macOS `KuroCat AI Desk.app` bundle

**Features:**
- Frameless, transparent overlay pinned above all windows (`Always on Top`)
- Drag-to-move cat with top micro-HUD (`Drag`, `S/M/L` size, `Dashboard`, `Studio`, `Click-Through Lock`)
- True **Click-Through Lock**: when locked, the micro-HUD hides completely and applies `pointer-events: none` so both left and right clicks pass cleanly through the cat
- **macOS Dock Icon Right-Click Menu** & **System Tray / Menu Bar adaptive template icon** (auto-adapts to macOS Light & Dark Menu Bar): Lock/Unlock Click-Through, Show/Hide Cat, Always on Top, Size S/M/L, Reset Position, Open Dashboard, Open KuroCat Studio, Quit
- Single Audio Leader coordination across Overlay, Dashboard, Studio, and Browser + real-time settings sync via `prefs.json`
- Automatic Node `server.js` attach/launch + macOS transparency support

#### macOS Auto-Start on Login (LaunchAgent)

1. Build the release binary once with `npm run desktop:release` (or build the `.app` bundle with `npm run desktop:build`, making sure `KUROCAT_SERVER_DIR` points to your cloned repo).
2. Create `~/Library/LaunchAgents/com.spiritjom.kurocat-ai-desk.plist` (replace `/path/to/KuroCat-AI-Desk` with your repo path):

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>com.spiritjom.kurocat-ai-desk</string>
  <key>ProgramArguments</key>
  <array>
    <string>/path/to/KuroCat-AI-Desk/src-tauri/target/release/kurocat-ai-desk</string>
  </array>
  <key>WorkingDirectory</key>
  <string>/path/to/KuroCat-AI-Desk</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>KUROCAT_SERVER_DIR</key>
    <string>/path/to/KuroCat-AI-Desk</string>
    <key>PATH</key>
    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
  </dict>
  <key>RunAtLoad</key>
  <true/>
</dict>
</plist>
```

3. Load or unload the LaunchAgent:

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.spiritjom.kurocat-ai-desk.plist
# To remove from startup later:
launchctl bootout gui/$(id -u) ~/Library/LaunchAgents/com.spiritjom.kurocat-ai-desk.plist
```

> **Tip:** Grant **Input Monitoring** permission (*System Settings → Privacy & Security → Input Monitoring*) to your launching terminal/IDE or the `kurocat-ai-desk` binary / `KuroCat AI Desk.app` if you want global keystroke capture when started automatically at login.

---

## Requirements & Platform Support

| Feature | Requirement | Notes |
|---|---|---|
| Core UI & Pet-Only Mode | Node.js `>= 18` | Windows, macOS, Linux |
| Antigravity / Claude Code / Codex | Node.js `>= 18` | Auto-enabled when each tool's local session folder exists |
| OpenCode Provider (`opencode.db`) | Node.js `>= 22.5` (`node:sqlite`) | Gracefully skipped if `node:sqlite` or `opencode.db` is unavailable |
| Global Key/Mouse Hook (`/api/key-events`) | Windows (Python 3 / PowerShell) or macOS (Python 3) | On macOS, `key-bridge-mac.py` uses `CGEventTap` (`ListenOnly`); grant **Input Monitoring** permission to your launching terminal/IDE or the `KuroCat AI Desk` binary/app under *System Settings → Privacy & Security → Input Monitoring*. Quietly skipped on Linux. |

---

## Optional Configuration

No configuration file is required. To customize labels, colors, ports, or paths:

```bash
cp config.example.json config.json
```

Available fields in `config.json`:
- `host` / `port` (defaults: `127.0.0.1`, `4455`)
- `petOnly` (`false` by default — forces centered cat-only UI when `true`)
- `keyBridge.enabled` (`true` by default on Windows & macOS)
- `providers.antigravity`: `enabled` (`"auto"` | `true` | `false`), `label`, `color`, `brainDir`, `activeWindowMinutes`
- `providers.opencode`: `enabled`, `label`, `color`, `dbPath`, `staleBusyMinutes`, `ignoredSessionIds`
  - **`ignoredSessionIds`:** Optional list of OpenCode `session_v2.id` values to hide from the dashboard (useful for long-running background watchers or stuck sessions). Active session IDs can be inspected via `GET /api/status` (`tasks[].id`).
- `providers.claudeCode`: `enabled`, `label`, `color`, `projectsDir` (default `~/.claude/projects`), `activeWindowMinutes`
- `providers.codex`: `enabled`, `label`, `color`, `sessionsDir` (default `~/.codex/sessions`), `activeWindowMinutes`

### CLI Flags & Environment Variables

Precedence: Defaults → `config.json` → Environment Variables → CLI Flags.

- CLI flags: `--port <n>`, `--host <ip>`, `--pet-only`, `--no-key-bridge`, `--config <path>`
- Env vars: `PORT`, `HOST`, `PET_ONLY=1`, `KEY_BRIDGE=0`, `ANTIGRAVITY_BRAIN_DIR`, `OPENCODE_DB`, `CLAUDE_PROJECTS_DIR`, `CODEX_SESSIONS_DIR`, `KUROCAT_CONFIG`

---

## API Endpoints

- `GET /` — Serves the KuroCat UI (`kurocat/index.html`)
- `GET /api/status` — Returns `{ timestamp, mode: "agents" | "pet-only", providers: [...], tasks: [...] }`
- `GET /api/health` — Returns Node version, OS, active mode, `keyBridgeSupported`, and detected provider diagnostics
- `GET /api/key-events` — SSE stream for local keyboard & mouse animations (Windows & macOS); accepts `?role=tauri-overlay|desk|studio|obs` for single audio leader election
- `GET /api/prefs` & `PUT /api/prefs` — Shared local preferences store (`prefs.json`, git-ignored) synced across browser tabs, Tauri 2 overlay/studio, and OBS Browser Source
- `GET /api/prefs-events` — Lightweight SSE stream pushing live preference updates across connected clients

---

## Adding Another Agent Provider

Drop a new module into `providers/` returning `{ id, label, color, available, enabled, working, error, tasks }` and register it in `providers/index.js`. Because the frontend renders agent pills and task badges dynamically from `/api/status`, no HTML/CSS edits are needed.

---

## Credits & Licenses

- **KuroCat Engine, 2.5D Renderer & Skins** — Built on [chanke17/KuroCat](https://github.com/chanke17/KuroCat) & [KuroCat Skin Workshop](https://workshop.kurocat.cc/) under the MIT License ([kurocat/LICENSE-KUROCAT.txt](kurocat/LICENSE-KUROCAT.txt), Copyright © 2026 chanke17)
- **Mechanical Switch Sound Packs (Mechvibes)** — Audio packs based on [hainguyents13/mechvibes](https://github.com/hainguyents13/mechvibes) under the MIT License ([kurocat/LICENSE-MECHVIBES.txt](kurocat/LICENSE-MECHVIBES.txt), Copyright © 2026 Hải Nguyễn)
- **This Wrapper & Provider Architecture** — MIT License ([LICENSE](LICENSE))
