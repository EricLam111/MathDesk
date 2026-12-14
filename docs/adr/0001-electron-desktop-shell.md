# Electron Desktop Shell Over Existing Vite SPA

MathDesk is currently a browser-based React/Vite single-file app (`localStorage`), but the Daily Quest requires an always-on-top right-edge slide-out drawer, Windows startup launch, a desktop shortcut to the full bank, and live state sharing between both views. We will wrap MathDesk in an Electron desktop shell with two windows sharing one local data file, while keeping the existing single-file web build (`MathDesk_双击直接打开.html`) intact.

## Considered Options

- **Tauri**: Smaller binary size (~10 MB), but requires a Rust toolchain and stricter filesystem asset scoping for external directories (`CrossPet` and `AI-3D-Learning-Bank`).
- **Separate companion app + local HTTP sync**: Splits codebases and introduces sync/port conflicts.
- **Patching CrossPet directly**: Fragile against CrossPet updates and mixes unrelated apps.
