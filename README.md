# Cekcok Office Writer

A fast, minimalist, offline-first native desktop word processor built with **Tauri v2**, **Rust**, **React 19**, **TipTap**, and **Tailwind CSS v4**.

Designed to combine the document fidelity of **Microsoft Word** with the clean, effortless flow of **Google Docs**—in a ~15 MB native binary with zero subscriptions, zero telemetry, and instant startup.

- **Website & Downloads:** [https://writer.cekcok.my.id](https://writer.cekcok.my.id)
- **Releases:** [GitHub Releases](https://github.com/jati251/cekcok-office-writer/releases/latest)

---

## Features

- **Page & Pageless Modes** — Switch between print-accurate A4/Letter/Legal page layouts (with margins, headers, footers, and zoom) and a fluid pageless drafting canvas.
- **Native `.docx` Import & Export** — Open and save Microsoft Word (`.docx`) files directly on disk, plus Markdown (`.md`), HTML, Plain Text, and clean Print-to-PDF.
- **Rich Document Editing** — Headings, fonts, sizes, text/highlight colors, alignment, line spacing, nested lists, task checklists, tables (merge/split/header rows), images, links, callouts, and syntax-highlighted code blocks.
- **Live Document Outline** — Auto-synced heading tree sidebar for one-click navigation across long documents, plus live word, character, and reading-time counts.
- **Inline Comments & Version History** — Attach threaded review comments to text selections and restore earlier local document snapshots at any time.
- **Starter Templates** — Ready-to-use templates for Product Specs, Meeting Notes, Resumes, Project Proposals, and Technical Reports.
- **Slash Commands (`/`) & Find/Replace** — Insert blocks without touching the mouse and search/replace with match highlighting.
- **Multi-Tab Workspace & Focus Mode** — Work on multiple documents in native tabs, toggle distraction-free Focus Mode, and switch smoothly between Light and Dark themes.
- **Built-in Signed Auto-Updater** — Cryptographically verified updates via `@tauri-apps/plugin-updater`.

---

## Quick Install

### macOS (Apple Silicon & Intel)

```bash
curl -fsSL https://writer.cekcok.my.id/install.sh | sh
```

### Windows 10/11 (PowerShell)

```powershell
irm https://writer.cekcok.my.id/install.ps1 | iex
```

Or download `.dmg`, `.exe`, or `.msi` installers directly from [writer.cekcok.my.id](https://writer.cekcok.my.id).

---

## Architecture

Cekcok Office Writer follows a **feature-driven (vertical slice)** frontend architecture backed by a lightweight Rust/Tauri v2 core:

```text
cekcok-office-writer/
├── src/
│   ├── app/                  # Root layout, window chrome, workspace shell
│   ├── components/           # Shared domain-agnostic UI primitives (Radix + Tailwind)
│   ├── config/               # App constants & defaults
│   ├── hooks/                # Shared reusable React hooks
│   ├── lib/                  # TipTap setup & third-party wrappers
│   ├── stores/               # Global Zustand stores (tabs, theme, layout state)
│   ├── types/                # Shared TypeScript interfaces
│   ├── utils/                # Pure formatting & conversion helpers
│   └── features/             # Vertical feature slices
│       ├── editor/           # Rich text canvas, toolbar, slash commands, Page/Pageless
│       ├── files/            # Open/save dialogs, .docx/.md/.html/PDF import & export
│       ├── outline/          # Live heading tree & document statistics
│       ├── comments/         # Inline annotations & comment threads
│       ├── history/          # Local version snapshots & restore
│       ├── find-replace/     # Search & replace bar
│       ├── templates/        # Starter document template gallery
│       └── updater/          # Signed Tauri auto-updater UI
├── src-tauri/                # Rust backend, native menus, filesystem & updater plugins
├── scripts/                  # Release staging, manifest merging, local MinIO deploy
├── docs/DEPLOYMENT.md        # Build, signing, CI/CD & landing deployment guide
└── .github/workflows/        # CI & multi-platform Release workflows
```

### Tech Stack

| Layer | Technology |
| :--- | :--- |
| Desktop Runtime | Tauri v2 + Rust |
| UI Framework | React 19 + TypeScript (strict) |
| Rich Text Engine | TipTap / ProseMirror |
| Styling | Tailwind CSS v4 + Radix UI Primitives + Lucide Icons |
| State Management | Zustand |
| Document Formats | `docx`, `mammoth`, `marked`, `turndown` |

---

## Keyboard Shortcuts

| Action | macOS | Windows |
| :--- | :--- | :--- |
| New Document | `Cmd + N` | `Ctrl + N` |
| Open File | `Cmd + O` | `Ctrl + O` |
| Save | `Cmd + S` | `Ctrl + S` |
| Save As | `Cmd + Shift + S` | `Ctrl + Shift + S` |
| Print / Export PDF | `Cmd + P` | `Ctrl + P` |
| Find & Replace | `Cmd + F` | `Ctrl + F` |
| Undo / Redo | `Cmd + Z` / `Cmd + Shift + Z` | `Ctrl + Z` / `Ctrl + Y` |
| Bold / Italic / Underline | `Cmd + B` / `Cmd + I` / `Cmd + U` | `Ctrl + B` / `Ctrl + I` / `Ctrl + U` |
| Insert Slash Command | `/` | `/` |
| Toggle Focus Mode | `Cmd + Shift + F` | `Ctrl + Shift + F` |
| Close Active Tab | `Cmd + W` | `Ctrl + W` |

---

## Development Quick Start

```bash
# 1. Install dependencies
pnpm install

# 2. Start the desktop app in development mode
pnpm tauri dev

# 3. Type-check and build production frontend
pnpm run build

# 4. Build native desktop installers
pnpm tauri build
```

For full signing, CI/CD release automation, MinIO S3 publishing, and landing page deployment instructions, see [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md).

---

## License

MIT © Jati Suryo
