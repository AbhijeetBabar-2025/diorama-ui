#!/usr/bin/env node
// Inlines the app's local CSS and scripts into one HTML file: node bundle.mjs path/to/index.html out.html
import fs from 'node:fs'; import path from 'node:path';
const [page, out] = process.argv.slice(2);
if (!page || !out) { console.error('Usage: node bundle.mjs <index.html> <out.html>'); process.exit(2); }
const dir = path.dirname(path.resolve(page)); let html = fs.readFileSync(page, 'utf8');
if (/<script[^>]+type="(module|importmap)"/.test(html)) { console.error('This page uses ES modules (the Three.js renderer). Bundle it with Vite or esbuild instead; this script only inlines classic scripts.'); process.exit(1); }
const read = (p) => { const f = path.join(dir, p); if (!fs.existsSync(f)) { console.error(`Cannot inline "${p}": ${f} does not exist.`); process.exit(1); } return fs.readFileSync(f, 'utf8'); };
html = html.replace(/<link rel="stylesheet" href="(?!https?:)([^"]+)">/g, (_, p) => `<style>\n${read(p)}</style>`)
  .replace(/<script src="(?!https?:)([^"]+)"><\/script>/g, (_, p) => `<script>\n${read(p).replace(/<\/script/gi, '<\\/script')}</script>`);
fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true }); fs.writeFileSync(out, html); console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
