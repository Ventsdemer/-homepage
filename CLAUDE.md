# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Build & Run

```bash
npm install          # Install dependencies (Express, multer, uuid, rate-limit)
npm start            # Start server at http://localhost:3000
npm run dev          # Dev mode with auto-restart (Node 22+)
```

Production: `NODE_ENV=production npm start` (behind Nginx reverse proxy on Alibaba Cloud ECS).

## Project Architecture

```
index.html              — Single-page site: Hero, About, Skills, Projects, File Sharing, Contact
css/style.css           — Warm modern theme: cream background, soft shadows, coral accent
js/i18n.js              — Bilingual dictionary (zh/en), persisted to localStorage
js/files.js             — File sharing frontend: drag-drop upload, list, download, delete
js/main.js              — Nav scroll effects, mobile menu, scroll-reveal animations, active-section tracking
server.js               — Express backend: static file serving + REST API (/api/files)
package.json            — Node.js dependencies (express, multer, uuid, express-rate-limit)
nginx.conf              — Nginx reverse proxy config (deployment reference)
ecosystem.config.js     — PM2 process manager config (deployment reference)
uploads/                — Uploaded files storage (gitignored, auto-created by server)
```

## Key Design Patterns

- **Color palette**: cream background (`#fef9f2`), white cards (`#fffdfa`), coral accent (`#d4734c`), soft warm shadows. See CSS `:root` variables.
- **Background**: Fixed organic blobs (`.blob-1` through `.blob-3`) with large blur and slow drift animation — purely decorative, non-interactive (`pointer-events: none`).
- **Cards**: White background + soft shadow (`--shadow-sm`/`--shadow-md`) + subtle border. Hover lifts 3px with shadow increase. No glass/blur effects.
- **i18n**: `data-i18n="section.key"` attributes. `i18n.toggle()` switches zh↔en. Language toggle button uses `[data-lang]` spans with `.active` class.
- **Scroll reveal**: Add `.reveal` (single) or `.reveal-stagger` (container) classes; IntersectionObserver adds `.in-view` to trigger CSS transitions.
- **Modules**: Revealing module pattern `const x = (() => { ... return {...}; })()` — `i18n` and `files` modules are loaded before `main.js` which calls their `init()` methods.
- **Responsive**: 860px and 640px breakpoints. Mobile nav collapses to hamburger with slide-down menu. Grid columns reduce progressively.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/files` | Upload file (multipart/form-data, max 50MB) |
| `GET` | `/api/files` | List all files (JSON array, newest first) |
| `GET` | `/api/files/:id` | Download file by ID |
| `DELETE` | `/api/files/:id` | Delete file by ID |

Allowed types: images, PDFs, archives (.zip/.rar), Office docs, text/code, JSON/XML, video, audio.
Blocked extensions: .exe, .sh, .bat, .ps1, .cmd, .com, .php, .jsp, .asp, .dll, .so, .dylib.

## Deployment (Alibaba Cloud ECS)

1. Transfer files to `/home/app/` on ECS (exclude `node_modules/`, `uploads/`)
2. `npm ci --production`
3. Copy `nginx.conf` to `/etc/nginx/conf.d/homepage.conf`, edit `server_name`
4. `nginx -t && systemctl restart nginx`
5. `pm2 start ecosystem.config.js && pm2 save && pm2 startup`
6. Ensure security group allows port 80 (and 443 for HTTPS)

## Customization Points

- **Content**: Edit translations in `js/i18n.js` (`zh` and `en` objects)
- **Colors**: CSS variables in `:root` (`css/style.css`)
- **Blob colors**: `.blob-1`, `.blob-2`, `.blob-3` background properties in `css/style.css`
- **Avatar**: Replace DiceBear URL in `index.html` `hero-avatar` section
- **Social links**: Update `href` values in Hero and Contact sections
- **Projects**: Add/remove `.proj-card` blocks; add matching i18n keys
- **File size limit**: Change `MAX_FILE_SIZE` in `server.js` and match in `nginx.conf`
