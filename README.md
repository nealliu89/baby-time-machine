<p align="center">
  <img src="./assets/icon/time-machine.png" alt="Baby Time Machine Logo" width="128" height="128" />
</p>

<h1 align="center">Baby Time Machine</h1>

<p align="center">
  <strong>Warm-White Cozy Cyberpunk 3D Local Photo & Video Time Machine for Your Little One</strong><br/>
  暖白赛博朋克 3D 本地宝宝成长照片与视频时光机 · macOS & Windows · Automatic 00:00 Daily Curation
</p>

<p align="center">
  <strong>English</strong> · <a href="./README.zh-CN.md"><strong>简体中文</strong></a> · <a href="./AGENT_INSTALL.md"><strong>AI Agent One-Sentence Install</strong></a>
</p>

<p align="center">
  <code>100% Local-First Privacy</code> · <code>Zero Cloud Upload</code> · <code>One-Command Install</code> · <code>Native Desktop App & Shortcut</code>
</p>

---

## Previews

> All preview screenshots and animations below use **virtual 3D cartoon baby illustrations**. No real personal photos, videos, or private metadata are included in this repository.

### Live Interaction Demo (3D Desk Hover Zoom · Photo Card Pop-Out · Right Drawer & Flowing Neural Links)

<p align="center">
  <img src="./docs/previews/preview-interaction.gif" alt="Baby Time Machine Interactive Demo GIF" width="100%" />
</p>

### Core Views

| 3D Interactive Calendar Desk (3D Hover Pop-Out) | Pop-Out Photo Window & Gradient Neural Connections |
| :---: | :---: |
| <img src="./docs/previews/preview-desk-3d.png" alt="3D Calendar Desk Preview" width="100%" /> | <img src="./docs/previews/preview-drawer-neural.png" alt="Pop-Out Photo Drawer and Neural Links Preview" width="100%" /> |

### Full-Year 12-Month Overview (Year View)

<p align="center">
  <img src="./docs/previews/preview-year-view.png" alt="Baby Time Machine Year View Preview" width="100%" />
</p>

---

## Highlights

- **Warm-White Cute Cyberpunk 3D Desk Calendar**: Creamy frosted-porcelain 3D tabletop chassis accented with bright hot pink (`#FF3E9D`) and electric grass green (`#B8F526`). Rests as a tilted miniature 3D desk calendar when idle, smoothly pushes forward and flattens to 0° on hover, powered by an always-on Three.js blurred 3D bokeh particle backdrop and 12 integrated JS animation engines.
- **3D Hover Photo Pop-Out & Flowing Neural Strands**: Hovering any date lifts its photo card forward in 3D; clicking a date launches 7 animated multi-stop gradient neural fibers connecting the tile to the popped-out right window, displaying the full-resolution photo or streamable video alongside a single-line persistent baby memory note.
- **Annual 12-Month Overview (Year View)**: One click in the top-left opens a full-year thumbnail calendar wall; click any month or day to jump straight back to that moment.
- **Cross-Platform & All-Viewport Responsive**: Carefully tuned for macOS & Windows across 4K monitors, MacBooks, high-DPI 125%/150% laptops, split-screen windows, 6-row months, tablets, and mobile portrait screens—zero cell overflow or drawer overlap.
- **Native Folder Picker on First Launch**: Built-in OS folder dialog (macOS Finder / Windows Folder Browser) connects directly to your local baby photo/video folder and illuminates the entire calendar automatically.
- **Midnight 00:00 Automatic Daily Curation & Baby-Tone Captions**: The installer registers a native daily scheduler (macOS `launchd` / Windows Task Scheduler) that scans newly synced local media every night at `00:00`, deduplicates burst shots by sharpness/brightness/dHash, selects one highlight per new day, and writes a gentle first-person baby-tone note—never modifying original files and never overwriting manually edited notes.

---

## One-Command Installation (macOS & Windows)

### Option A: Paste One Sentence into Any AI Agent
Works seamlessly with **Claude Code, OpenAI Codex, Antigravity, WorkBuddy, DSH, and Doubao Work** (see [`AGENT_INSTALL.md`](./AGENT_INSTALL.md) for both English & Chinese prompts):

- **macOS (copy & paste to your AI Agent)**:
  > Please install and launch `https://github.com/nealliu89/baby-time-machine` into `~/BabyTimeMachine` on my Mac: run `bash installers/install-mac.sh` to create the `Baby Time Machine.app` icon in Applications and on the Desktop, register the midnight `00:00` `launchd` auto-update job, and open the browser so I can pick my baby's photo folder.

- **Windows (copy & paste to your AI Agent)**:
  > Please install and launch `https://github.com/nealliu89/baby-time-machine` into `%USERPROFILE%\BabyTimeMachine` on my Windows PC: run `powershell -ExecutionPolicy Bypass -File installers\install-win.ps1` to create the `Baby Time Machine` Desktop shortcut with its custom icon, register the midnight `00:00` Windows Scheduled Task, and open the browser so I can pick my baby's photo folder.

### Option B: Direct Terminal One-Liner

**macOS (Terminal):**
```bash
curl -fsSL https://raw.githubusercontent.com/nealliu89/baby-time-machine/main/installers/install-mac.sh | bash
```

**Windows (PowerShell):**
```powershell
irm https://raw.githubusercontent.com/nealliu89/baby-time-machine/main/installers/install-win.ps1 | iex
```

Once installed, `http://127.0.0.1:3001/` opens automatically—click **"选择文件夹" (Choose Folder)** in the welcome card to connect your local baby photo folder!

---

## Folder Organization Rules (Zero Renaming Required)

Point Baby Time Machine to any local folder on your computer. It automatically matches dates using any mix of:
1. **Date-named subfolders**: e.g. `2026-12-24/01.jpg`, `2026/12/24/clip.mp4`
2. **Dates in filenames**: e.g. `2026-12-24_park.jpg`, `IMG_20261224_153012.mp4`
3. **Plain filenames**: e.g. `IMG_1234.JPG` (falls back automatically to file creation/modification date)

Supported formats:
- **Photos**: `.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.avif` (HEIC/HEIF skipped during auto-curation for universal browser playback)
- **Videos**: `.mp4`, `.mov`, `.webm`, `.m4v` (full HTTP `Range` streaming & smooth scrubbing)

---

## Midnight 00:00 Auto-Curation & Baby-Tone Notes

- **Works Out of the Box (Zero API Keys)**: Scans newly added photos/videos every night at `00:00`, filters blurry/duplicate bursts, picks 1 highlight per new day, and adds a warm, non-fabricating first-person baby-tone note.
- **Optional Vision AI Enhancement**: Set `TIME_MACHINE_AI_API_KEY` (with optional `TIME_MACHINE_AI_BASE_URL` and `TIME_MACHINE_AI_MODEL` for any OpenAI-compatible vision API) to generate image-grounded baby-tone captions automatically, or let your AI Agent follow [`curation/DAILY_AUTOMATION.md`](./curation/DAILY_AUTOMATION.md).
- **Manual Control Always Wins**: Click any date to browse all items of that day, click `☆ 设为封面` to pick your favorite calendar cover photo, or edit the one-line message directly—automated jobs never overwrite your manual messages.

---

## Repository Structure

```text
baby-time-machine/
├── assets/icon/                # Apple flat squircle app icons (.png / .icns / .ico)
├── docs/previews/              # Virtual-baby preview screenshots & interaction GIF
├── public/icons/               # Web favicons & vector SVG mark
├── src/                        # Full Vite frontend source (3D desk, Year View, neural links, 12 FX, setup modal)
├── dist/                       # Pre-built production bundle (end-users need zero npm install)
├── server/
│   ├── index.js                # Zero-dependency Node.js server (async indexer, ETag, Range video, native folder picker, 00:00 scheduler)
│   ├── daily-trigger.js        # Standalone midnight trigger entry
│   ├── config.example.json     # Clean config template (real config.json is gitignored)
│   └── data/                   # Local metadata.json storage (gitignored)
├── curation/                   # Python incremental scanner, thumbnails, dHash deduplication & auto-daily pipeline
├── installers/                 # macOS & Windows one-command installers & safe updaters
├── scripts/                    # Cross-platform silent launchers, daily runners & optional LAN firewall helper
├── README.zh-CN.md             # Complete Simplified Chinese README (简体中文文档)
├── AGENT_INSTALL.md            # Bilingual AI Agent one-sentence install guide
└── .github/workflows/ci.yml    # Automated build, syntax & privacy guard CI
```

---

## Upgrading & Development

### Safe Upgrade (Preserves Your Photos, Config & Messages)
- **macOS**: `bash ~/BabyTimeMachine/installers/update-mac.sh`
- **Windows**: `powershell -ExecutionPolicy Bypass -File "$env:USERPROFILE\BabyTimeMachine\installers\update-win.ps1"`

### Local Frontend Development
```bash
npm install
npm run server   # Start local API server (http://127.0.0.1:3001)
npm run dev      # Start Vite HMR dev server (http://localhost:5173)
npm run build    # Rebuild dist/ for zero-install distribution
```

---

## Optional LAN / Phone Access

By default the server binds to `127.0.0.1` (local computer only). To browse from a phone on the same Wi-Fi:
1. Set `"host": "0.0.0.0"` in `server/config.json` and restart Baby Time Machine.
2. On Windows, optionally run `scripts/allow-lan-firewall-win.ps1` as Administrator to allow local-subnet TCP 3001.
3. Open `http://<your-computer-lan-ip>:3001/` on your phone browser.

---

## Privacy & License

Released under the [MIT License](./LICENSE). This repository contains only the application framework, empty templates, and virtual cartoon preview artwork—**zero personal photos, videos, messages, or local paths**. Automated `.gitignore` rules and GitHub Actions CI checks guard against accidental private commits.
