# Deployment Guide — Cekcok Office Writer

This guide covers local development builds, cryptographic updater key generation, automated cross-platform CI/CD releases (macOS Apple Silicon, macOS Intel, Windows x64), MinIO S3 publishing, and landing page deployment (`writer.cekcok.my.id`).

---

## 1. Local Development & Build

### Prerequisites

| Tool | Version | Notes |
| :--- | :--- | :--- |
| **Node.js** | `22+` | Required for Vite 7 & release scripts |
| **pnpm** | `10.28.2+` | Managed via `corepack enable` |
| **Rust** | `stable` | Install via [rustup.rs](https://rustup.rs) |
| **macOS** | Xcode Command Line Tools | `xcode-select --install` |
| **Windows** | Visual Studio Build Tools (C++) + WebView2 | WebView2 is pre-installed on Windows 10/11 |

### Run Locally (Dev Mode)

```bash
pnpm install
pnpm tauri dev
```

### Build Native Installers Locally

```bash
# Type-check & build the React frontend
pnpm run build

# Build native Tauri v2 desktop bundles for the current OS/arch
pnpm tauri build
```

Cross-compiling on macOS for both Apple Silicon and Intel:

```bash
rustup target add aarch64-apple-darwin x86_64-apple-darwin
pnpm tauri build --target aarch64-apple-darwin
pnpm tauri build --target x86_64-apple-darwin
```

Generated bundles are placed under `src-tauri/target/<target>/release/bundle/`:
- **macOS**: `.dmg` and updater `.app.tar.gz` (+ `.sig` when signed)
- **Windows**: NSIS `-setup.exe`, `.msi`, and updater `.sig`

---

## 2. Updater Signing Keys & GitHub Secrets

Cekcok Office Writer uses `@tauri-apps/plugin-updater` with Ed25519 signature verification so in-app updates cannot be tampered with.

### Generate a Signing Keypair

```bash
pnpm tauri signer generate -w ~/.tauri/cekcok-office-writer.key
```

This creates two files:
- `~/.tauri/cekcok-office-writer.key` — **Private key** (keep secret; never commit to git).
- `~/.tauri/cekcok-office-writer.key.pub` — **Public key** (embed into `src-tauri/tauri.conf.json` under `plugins.updater.pubkey`).

### Configure GitHub Repository Secrets

In **GitHub → Settings → Secrets and variables → Actions** (`jati251/cekcok-office-writer`), add:

| Secret Name | Required | Description |
| :--- | :--- | :--- |
| `TAURI_SIGNING_PRIVATE_KEY` | Yes | Contents of `~/.tauri/cekcok-office-writer.key` |
| `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` | Optional | Key password (leave unset if generated without a passphrase) |
| `MINIO_ENDPOINT` | Yes (for CDN) | MinIO S3 endpoint URL (e.g. `https://s3.cekcok.my.id`) |
| `MINIO_ACCESS_KEY` | Yes (for CDN) | MinIO S3 access key with write access to `cekcok-releases` |
| `MINIO_SECRET_KEY` | Yes (for CDN) | MinIO S3 secret key |

> **Note:** `GITHUB_TOKEN` is automatically provided by GitHub Actions with `contents: write` permission to publish GitHub Releases.

---

## 3. Automated Release Workflow (GitHub Actions)

The release pipeline is defined in [`.github/workflows/release.yml`](../.github/workflows/release.yml).

### Triggering a Release

1. Bump the version in `package.json`, `src-tauri/Cargo.toml`, and `src-tauri/tauri.conf.json` (e.g. `0.1.0`).
2. Commit the version bump and push a matching `v*` tag:

```bash
git commit -am "chore(release): v0.1.0"
git tag v0.1.0
git push origin main --tags
```

*(You can also trigger a manual build from the **Actions → Release → Run workflow** button with the `publish_minio` toggle.)*

### Pipeline Stages

1. **Matrix Build (`build` job)**:
   - `macos-latest` → `aarch64-apple-darwin` (`macos-arm64`) — runs `cargo test --locked` + builds `.dmg` & signed `.app.tar.gz`.
   - `macos-latest` → `x86_64-apple-darwin` (`macos-x64`) — builds `.dmg` & signed `.app.tar.gz`.
   - `windows-latest` → `x86_64-pc-windows-msvc` (`windows-x64`) — runs `cargo test --locked` + builds NSIS `.exe` & `.msi`.
   - Each job runs `scripts/release/stage-artifacts.mjs` to produce normalized versioned files, unversioned aliases, and a platform manifest fragment.

2. **Unified Publish (`publish` job)**:
   - Merges all platform fragments via `scripts/release/merge-manifest.mjs` into:
     - `writer-latest.json` (pointing to `https://releases.cekcok.my.id/cekcok-releases`)
     - `latest.json` (GitHub Releases fallback manifest)
   - Uploads all versioned and alias binaries to MinIO S3 bucket `cekcok-releases`, followed by an atomic upload of `writer-latest.json` with `Cache-Control: no-cache, no-store, must-revalidate`.
   - Publishes a unified GitHub Release for the tag with all versioned installers and `latest.json`.

### Published Artifact Naming

| Platform | Alias (MinIO CDN) | Versioned (MinIO & GitHub Release) |
| :--- | :--- | :--- |
| macOS Apple Silicon | `CekcokOfficeWriter-macos-arm64.dmg` | `CekcokOfficeWriter-v<ver>-macos-arm64.dmg` |
| macOS Intel | `CekcokOfficeWriter-macos-x64.dmg` | `CekcokOfficeWriter-v<ver>-macos-x64.dmg` |
| Windows x64 (NSIS) | `CekcokOfficeWriter-windows-x64-setup.exe` | `CekcokOfficeWriter-v<ver>-windows-x64-setup.exe` |
| Windows x64 (MSI) | `CekcokOfficeWriter-windows-x64.msi` | `CekcokOfficeWriter-v<ver>-windows-x64.msi` |
| Updater Manifest | `writer-latest.json` | `latest.json` (GitHub Release) |

### Local MinIO Deployment (Optional)

To build and publish the current OS directly to MinIO from your workstation (while preserving other OS entries in `writer-latest.json`):

```bash
pnpm run deploy:minio
# Or skip rebuilding if bundles already exist:
node scripts/deploy-minio.mjs --skip-build
```

The script automatically loads `~/.tauri/cekcok-office-writer.key` and uses either `aws s3` (when `MINIO_ENDPOINT` + credentials are set) or MinIO Client `mc` (`MINIO_ALIAS=public-minio`).

---

## 4. Landing Page Deployment (`writer.cekcok.my.id`)

The landing page lives in the unified [`cekcok-landing-apps`](../cekcok-landing-apps) repository alongside `draw`, `ide`, `kroma`, and `sikat`.

### Architecture

- **Site entry**: `sites/writer/index.html` + `sites/writer/public/` (`logo.svg`, `install.sh`, `install.ps1`, `robots.txt`, `sitemap.xml`).
- **React application**: `src/features/writer/` (reads live release metadata from `https://releases.cekcok.my.id/cekcok-releases/writer-latest.json` with GitHub Releases fallback).
- **Single-Pod Nginx**: `nginx/default.conf` routes `server_name writer.cekcok.my.id` to `/usr/share/nginx/html/writer`.
- **Kubernetes Ingress**: `k8s/ingress.yaml` maps `writer.cekcok.my.id` → service `cekcok-landing-apps:80`.

### Local Preview & Verification

```bash
cd ../cekcok-landing-apps
pnpm dev:writer      # http://localhost:5175
pnpm build:writer    # outputs dist/writer
pnpm build           # type-checks and builds all 5 landing sites
```

### Production Rollout (Docker / K8s GitOps)

1. Push changes to `main` in `jati251/cekcok-landing-apps`.
2. GitHub Actions (`.github/workflows/ci.yml`) automatically:
   - Builds the multi-stage Docker image (`node:22-alpine` → `nginx:alpine`) containing all 5 sites.
   - Pushes `ghcr.io/jati251/cekcok-landing-apps:<sha>` and `:latest`.
   - Updates `apps/cekcok-landing-apps/deploy.yaml` in `jati251/homelab-gitops` for ArgoCD / Flux reconciliation.
   - Ensures the Cloudflare Tunnel CNAME record for `writer.cekcok.my.id` exists and is proxied.
3. Verify live endpoints after rollout:
   - `https://writer.cekcok.my.id/`
   - `https://writer.cekcok.my.id/install.sh`
   - `https://writer.cekcok.my.id/install.ps1`
   - `https://releases.cekcok.my.id/cekcok-releases/writer-latest.json`
