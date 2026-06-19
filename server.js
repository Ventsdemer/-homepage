/**
 * server.js — Express backend for personal homepage
 * Serves static files + REST API for file sharing
 * Supports permanent & temporary files with configurable expiration.
 * NOTE: File restrictions (type, size, rate) have been intentionally removed.
 * Monitor disk usage and be aware of the risks of open file hosting.
 */
const express = require('express');
const multer = require('multer');
const { v4: uuidv4 } = require('uuid');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const MANIFEST_PATH = path.join(UPLOADS_DIR, '_manifest.json');

// ---- Ensure uploads directory exists ----
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// ---- Manifest helpers ----
function readManifest() {
  try {
    if (fs.existsSync(MANIFEST_PATH)) {
      return JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf-8'));
    }
  } catch (_) { /* corrupted manifest — start fresh */ }
  return {};
}

function writeManifest(data) {
  fs.writeFileSync(MANIFEST_PATH, JSON.stringify(data, null, 2), 'utf-8');
}

// ---- Multer config (no file type or size restrictions) ----
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const safeName = uuidv4() + ext;
    cb(null, safeName);
  },
});

const upload = multer({ storage });

// ================================================
//  Periodic cleanup — remove expired temporary files
// ================================================
function cleanupExpired() {
  const manifest = readManifest();
  const now = new Date();
  let changed = false;

  for (const [id, entry] of Object.entries(manifest)) {
    if (entry.expiresAt && new Date(entry.expiresAt) <= now) {
      const filePath = path.join(UPLOADS_DIR, entry.storedName);
      if (fs.existsSync(filePath)) {
        try { fs.unlinkSync(filePath); } catch (_) { /* skip */ }
      }
      delete manifest[id];
      changed = true;
    }
  }

  if (changed) writeManifest(manifest);
}

// Run cleanup every 60 seconds
setInterval(cleanupExpired, 60 * 1000);
// Also run on startup to catch any files that expired while server was down
cleanupExpired();

// ================================================
//  Static files
// ================================================
const isProduction = process.env.NODE_ENV === 'production';
app.use(express.static(__dirname, {
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.css') || filePath.endsWith('.js')) {
      if (isProduction) {
        res.setHeader('Cache-Control', 'public, max-age=86400');
      } else {
        res.setHeader('Cache-Control', 'no-cache');
      }
    }
  },
}));

// /files — standalone file sharing page
app.get('/files', (_req, res) => {
  res.sendFile(path.join(__dirname, 'files.html'));
});

// ================================================
//  API Routes (no rate limiting)
// ================================================

// POST /api/files — Upload
app.post('/api/files', upload.single('file'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No file provided.' });
  }

  // Fix garbled UTF-8 filenames (Latin-1 misinterpretation)
  let originalName = req.file.originalname;
  try {
    const fixed = Buffer.from(originalName, 'latin1').toString('utf8');
    if (fixed.includes('�') === false || /[\xC2\xC3]/.test(originalName)) {
      originalName = fixed;
    }
  } catch (_) { /* keep original */ }

  const id = path.parse(req.file.filename).name;

  // ---- File type & expiration ----
  const fileType = req.body.fileType === 'temporary' ? 'temporary' : 'permanent';
  let expiresAt = null;
  if (fileType === 'temporary') {
    let expireHours = parseInt(req.body.expireHours, 10);
    if (isNaN(expireHours) || expireHours <= 0) expireHours = 24; // default 24h
    if (expireHours > 720) expireHours = 720; // cap at 30 days
    expiresAt = new Date(Date.now() + expireHours * 3600 * 1000).toISOString();
  }

  const entry = {
    id,
    originalName,
    size: req.file.size,
    mimeType: req.file.mimetype,
    uploadedAt: new Date().toISOString(),
    storedName: req.file.filename,
    type: fileType,
    expiresAt,
  };

  const manifest = readManifest();
  manifest[id] = entry;
  writeManifest(manifest);

  return res.status(201).json(entry);
});

// GET /api/files — List all files
app.get('/api/files', (_req, res) => {
  const manifest = readManifest();
  const list = Object.values(manifest).sort(
    (a, b) => new Date(b.uploadedAt) - new Date(a.uploadedAt)
  );
  return res.json(list);
});

// GET /api/files/:id — Download
app.get('/api/files/:id', (req, res) => {
  const manifest = readManifest();
  const entry = manifest[req.params.id];
  if (!entry) {
    return res.status(404).json({ error: 'File not found.' });
  }

  // Check if temporary file has expired
  if (entry.expiresAt && new Date(entry.expiresAt) <= new Date()) {
    const filePath = path.join(UPLOADS_DIR, entry.storedName);
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath); } catch (_) { /* skip */ }
    }
    delete manifest[req.params.id];
    writeManifest(manifest);
    return res.status(410).json({ error: 'File has expired and been removed.' });
  }

  const filePath = path.join(UPLOADS_DIR, entry.storedName);
  if (!fs.existsSync(filePath)) {
    delete manifest[req.params.id];
    writeManifest(manifest);
    return res.status(404).json({ error: 'File not found on disk.' });
  }

  // Use RFC 5987 encoding for non-ASCII filenames (e.g. Chinese)
  const encodedName = encodeURIComponent(entry.originalName);
  res.setHeader('Content-Disposition',
    `attachment; filename="${encodedName}"; filename*=UTF-8''${encodedName}`);
  res.setHeader('Content-Type', entry.mimeType);
  res.setHeader('Content-Length', entry.size);
  return res.sendFile(filePath);
});

// PATCH /api/files/:id — Rename
app.patch('/api/files/:id', (req, res) => {
  const manifest = readManifest();
  const entry = manifest[req.params.id];
  if (!entry) {
    return res.status(404).json({ error: 'File not found.' });
  }

  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', () => {
    try {
      const { originalName } = JSON.parse(body);
      if (!originalName || typeof originalName !== 'string') {
        return res.status(400).json({ error: 'Invalid name.' });
      }
      entry.originalName = originalName.trim();
      writeManifest(manifest);
      return res.json(entry);
    } catch (_) {
      return res.status(400).json({ error: 'Invalid JSON.' });
    }
  });
});

// DELETE /api/files/:id — Delete
app.delete('/api/files/:id', (req, res) => {
  const manifest = readManifest();
  const entry = manifest[req.params.id];
  if (!entry) {
    return res.status(404).json({ error: 'File not found.' });
  }

  const filePath = path.join(UPLOADS_DIR, entry.storedName);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  delete manifest[req.params.id];
  writeManifest(manifest);

  return res.json({ deleted: true, id: req.params.id });
});

// ---- Error handling ----
app.use((err, _req, res, _next) => {
  if (err instanceof multer.MulterError) {
    return res.status(400).json({ error: err.message });
  }
  console.error(err);
  return res.status(500).json({ error: 'Internal server error.' });
});

// ================================================
//  Start
// ================================================
app.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
