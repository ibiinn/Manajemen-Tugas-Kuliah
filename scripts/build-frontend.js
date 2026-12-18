// Build frontend statis untuk hosting terpisah (mis. Render Static Site).
// Menyalin public/ ke dist/ lalu menulis dist/config.js dari env API_BASE_URL.
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const publicDir = path.join(root, 'public');
const distDir = path.join(root, 'dist');
const apiBase = (process.env.API_BASE_URL || '').replace(/\/+$/, '');

fs.rmSync(distDir, { recursive: true, force: true });
fs.cpSync(publicDir, distDir, { recursive: true });
fs.writeFileSync(
  path.join(distDir, 'config.js'),
  `window.__API_BASE__ = ${JSON.stringify(apiBase)};\n`
);

console.log(`Frontend statis dibuat di ${distDir} (API_BASE_URL=${apiBase || 'same-origin'})`);
