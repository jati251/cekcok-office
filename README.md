# Cekcok Office

A fast, minimalist, offline-first native desktop office suite built with **Tauri v2**, **Rust**, **React 19**, **TipTap**, **SheetJS**, **PptxGenJS**, and **Tailwind CSS v4**.

Unifies **Writer** (Documents), **Sheets** (Spreadsheets), and **Slides** (Presentations) behind a sleek **Home Dashboard** and cross-app **Multi-Tab Workspace**—in a lightweight native binary with zero subscriptions, zero telemetry, and instant startup.

- **Website & Downloads:** [https://office.cekcok.my.id](https://office.cekcok.my.id)
- **Releases:** [GitHub Releases](https://github.com/jati251/cekcok-office/releases/latest)

---

## Features

### Unified Super-App Shell & Home Dashboard
- **Home Dashboard** — Quick-launch hero cards for Writer, Sheets, and Slides, unified recent files with pin/filter controls, and an all-in-one template gallery.
- **Cross-App Multi-Tab Bar** — Open documents, spreadsheets, and presentations side by side in color-coded tabs with dirty indicators and instant switching.
- **Universal File Opener** — Open `.ckdoc`, `.docx`, `.md`, `.html`, `.txt`, `.cksheet`, `.xlsx`, `.csv`, and `.ckdeck` files from one dialog and route automatically to the right app.
- **Light, Sepia & Dark Themes** — Consistent minimalist styling across all 3 apps.

### Writer (Documents)
- **Page & Pageless Modes** — Print-accurate A4/Letter/Legal layouts (margins, headers, footers, zoom) or fluid pageless drafting.
- **Native `.docx` Import & Export** — Open and save Microsoft Word (`.docx`), Markdown (`.md`), HTML, Plain Text, `.ckdoc`, and Print-to-PDF.
- **Rich Editing & Review** — Slash commands (`/`), tables, checklists, syntax-highlighted code blocks, live document outline, inline comments, version snapshots, Find & Replace, and Focus Mode.

### Sheets (Spreadsheets)
- **Formula Engine** — Live recursive formula evaluator with cycle detection (`SUM`, `AVERAGE`, `MIN`, `MAX`, `COUNT`, `IF`, `ROUND`, `MEDIAN`, `CONCAT`, etc.) and cell/range references (`A1:B10`).
- **Interactive Grid & Charts** — Resizable columns, freeze header rows, multi-sheet workbooks, number/currency formatting (`Rp IDR`, `$ USD`, `%`), sorting, TSV copy/paste, and SVG Bar/Line/Donut charts.
- **`.xlsx`, `.csv` & `.cksheet` I/O** — Open and export Excel workbooks, CSV spreadsheets, and native `.cksheet` files.

### Slides (Presentations)
- **16:9 Interactive Canvas** — Drag, resize, layer, and style text boxes, shapes, and images on a responsive `960x540` stage with speaker notes and filmstrip navigation.
- **Curated Themes & Presenter Mode** — 5 built-in presentation themes, slide transitions (`None`, `Fade`, `Slide`), and fullscreen keyboard-driven presentation mode.
- **`.pptx` & `.ckdeck` Export** — Export real PowerPoint (`.pptx`) decks via `PptxGenJS` or save native `.ckdeck` files.

### Built-in Signed Auto-Updater
- Cryptographically verified in-app updates via `@tauri-apps/plugin-updater` from `office-latest.json` (MinIO CDN) with GitHub Releases fallback.

---

## Quick Install

### macOS (Apple Silicon & Intel)

```bash
curl -fsSL https://office.cekcok.my.id/install.sh | sh
```

### Windows 10/11 (PowerShell)

```powershell
irm https://office.cekcok.my.id/install.ps1 | iex
```

Or download `.dmg`, `.exe`, or `.msi` installers directly from [office.cekcok.my.id](https://office.cekcok.my.id).

---

## Architecture

Cekcok Office follows a **feature-driven (vertical slice)** frontend architecture backed by a lightweight Rust/Tauri v2 core:

```text
cekcok-office/
├── src/
│   ├── app/                  # Unified super-app shell, global tab bar, keyboard & menu routing
│   ├── components/           # Shared domain-agnostic UI primitives (Radix + Tailwind)
│   ├── stores/               # Global Zustand stores (useOfficeStore, useWorkspaceStore)
│   ├── types/                # Shared TypeScript interfaces (office.ts, document.ts)
│   └── features/             # Vertical feature slices
│       ├── dashboard/        # Home Dashboard (launcher, recent files, unified templates)
│       ├── editor/           # Writer rich text canvas, toolbar, slash commands, Page/Pageless
│       ├── sheets/           # Spreadsheets engine, formula evaluator, charts, .xlsx/.csv I/O
│       ├── slides/           # 16:9 presentation canvas, inspector, presenter mode, .pptx export
│       ├── files/            # Universal office file opener & Writer import/export
│       ├── outline/          # Live heading tree & document statistics
│       ├── comments/         # Inline annotations & comment threads
│       ├── history/          # Local version snapshots & restore
│       ├── find-replace/     # Search & replace bar
│       ├── templates/        # Writer starter templates
│       └── updater/          # Signed Tauri auto-updater UI
├── src-tauri/                # Rust backend, native menus, filesystem & updater plugins
├── scripts/                  # Release staging, manifest merging, local MinIO deploy
├── docs/DEPLOYMENT.md        # Build, signing, CI/CD & landing deployment guide
└── .github/workflows/        # CI & multi-platform Release workflows
```

---

## Development Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Start the desktop app in development mode
pnpm tauri dev

# 3. Type-check and build production frontend
pnpm run build

# 4. Run Rust tests
(cd src-tauri && cargo test)

# 5. Build native desktop installers
pnpm tauri build
```

For full signing, CI/CD release automation, MinIO S3 publishing, and landing page deployment instructions, see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## License

MIT © Jati Suryo
