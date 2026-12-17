// Writes the five missing facts into the .html files next to this script.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const names = ['legal-name', 'contact-email', 'governing-law', 'effective-date', 'deletion-days'];
const usage = `Usage: node fill.mjs ${names.map((n) => `--${n} "..."`).join(' ')}`;
const fail = (message) => {
  console.error(`${message}\n${usage}`);
  process.exit(1);
};

let values;
try {
  const options = Object.fromEntries(names.map((n) => [n, { type: 'string' }]));
  values = { ...parseArgs({ options }).values };
} catch (e) {
  fail(e.message);
}
for (const n of names) {
  values[n] = values[n]?.trim();
  if (!values[n]) fail(`Missing --${n}`);
  if (/\{\{|\}\}/.test(values[n])) fail(`--${n} must not contain {{ or }}`);
}
if (!/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(values['contact-email'])) fail('--contact-email is not a valid email address');
if (!/^[1-9]\d*$/.test(values['deletion-days'])) fail('--deletion-days must be a whole number');

const escapes = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => escapes[c]);

const root = dirname(fileURLToPath(import.meta.url));
let total = 0;
for (const file of readdirSync(root).filter((f) => f.endsWith('.html'))) {
  const path = join(root, file);
  let html = readFileSync(path, 'utf8');
  let count = 0;
  for (const n of names) {
    const token = `{{${n.toUpperCase().replace('-', '_')}}}`;
    html = html.replaceAll(token, () => {
      count++;
      return escapeHtml(values[n]);
    });
  }
  if (count) {
    writeFileSync(path, html);
    console.log(`${file}: ${count} replaced`);
  }
  total += count;
}
console.log(total ? `Done: ${total} replaced. Now run: node check.mjs` : 'No placeholders found. Nothing changed.');
