// Checks the site before publishing. Usage: node check.mjs [--allow-placeholders]
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const unknown = args.filter((a) => a !== '--allow-placeholders');
if (unknown.length) {
  console.error(`Unknown option: ${unknown.join(' ')}`);
  process.exit(2);
}
const allowPlaceholders = args.includes('--allow-placeholders');
const root = dirname(fileURLToPath(import.meta.url));

// Exact-case list: GitHub Pages is case-sensitive even when this computer is not.
const files = new Set();
(function walk(rel) {
  for (const e of readdirSync(`${root}/${rel}`, { withFileTypes: true })) {
    if (e.name === '.git' || e.name === 'node_modules') continue;
    if (e.isDirectory()) walk(`${rel}${e.name}/`);
    else files.add(rel + e.name);
  }
})('');

const read = (f) => readFileSync(`${root}/${f}`, 'utf8');
const unescapeHtml = (s) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const problems = [];
const isExternal = (url) => /^(?:[a-z][a-z\d+.-]*:|[\\/]{2})/i.test(url);

// Tags whose URL is a link the visitor follows. Every other URL is loaded by the page.
const linkTags = new Set(['a', 'area', 'form']);

function checkTarget(file, url, isResource) {
  if (/^data:/i.test(url)) return;
  if (isExternal(url)) {
    if (isResource) problems.push(`${file}: loads external resource ${url}`);
    return;
  }
  if (url.startsWith('/')) {
    problems.push(`${file}: "${url}" starts with "/" and breaks when the site is in a subfolder`);
    return;
  }
  const [path, hash] = url.split('#');
  if (isResource && file === '404.html' && path) {
    problems.push(`${file}: "${url}" will not load from a nested path`);
    return;
  }
  let target = file;
  const clean = decodeURIComponent(path.split('?')[0]);
  if (clean) {
    target = posix.join(posix.dirname(file), clean);
    if (target === '.' || target === './') target = 'index.html';
    else if (target.endsWith('/')) target += 'index.html';
  }
  if (!files.has(target)) problems.push(`${file}: missing file "${url}"`);
  else if (hash && target.endsWith('.html') && !idsIn(target).has(hash)) {
    problems.push(`${file}: no id "${hash}" in ${target}`);
  }
}

function idsIn(file) {
  return new Set([...read(file).matchAll(/\sid\s*=\s*["']?([^"'\s>]+)/gi)].map((m) => m[1]));
}

function checkCss(file, css) {
  const text = css.replace(/\/\*[\s\S]*?\*\//g, '');
  for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)|@import\s+["']([^"']+)["']/gi)) {
    const url = (m[1] ?? m[2]).trim();
    if (!url.startsWith('#')) checkTarget(file, url, true);
  }
}

const tokens = [];
for (const file of files) {
  // app/ is the generated Flutter web build (base href /app/): check it exists, not its markup.
  if (file.startsWith('app/')) continue;
  if (file.endsWith('.css')) checkCss(file, read(file));
  if (!file.endsWith('.html')) continue;

  const raw = read(file);
  raw.split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/\{\{.*?\}\}/g)) tokens.push(`${file}:${i + 1}: ${m[0]}`);
  });

  let html = raw.replace(/<!--[\s\S]*?-->/g, '');
  html = html.replace(/(<style\b[^>]*>)([\s\S]*?)<\/style>/gi, (_, tag, css) => {
    checkCss(file, css);
    return tag;
  });
  html = html.replace(/(<script\b[^>]*>)([\s\S]*?)<\/script>/gi, (_, tag, js) => {
    if (/["'`](?:https?:)?\/\/[^/]/i.test(js)) problems.push(`${file}: inline script refers to an external address`);
    return tag;
  });

  for (const [, name, attrText] of html.matchAll(/<([a-z][\w:-]*)((?:"[^"]*"|'[^']*'|[^'">])*)>/gi)) {
    const tag = name.toLowerCase();
    const attrs = {};
    for (const a of attrText.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
      attrs[a[1].toLowerCase()] = unescapeHtml(a[2] ?? a[3] ?? a[4]).trim();
    }
    if (attrs.style) checkCss(file, attrs.style);
    const isResource = !linkTags.has(tag) && !(tag === 'link' && /^(canonical|alternate)$/i.test(attrs.rel ?? ''));
    for (const key of ['href', 'xlink:href', 'src', 'poster', 'data', 'action']) {
      if (attrs[key] !== undefined) checkTarget(file, attrs[key], isResource);
    }
    if (attrs.srcset) {
      for (const part of attrs.srcset.split(/,\s+/)) checkTarget(file, part.trim().split(/\s+/)[0], true);
    }
  }
}

for (const p of problems) console.error(`ERROR ${p}`);
if (!allowPlaceholders) for (const t of tokens) console.error(`TOKEN ${t}`);
const failed = problems.length > 0 || (!allowPlaceholders && tokens.length > 0);
console.log(
  `${failed ? 'FAILED' : 'OK'}: ${problems.length} problem(s), ${tokens.length} placeholder(s)` +
    (allowPlaceholders && tokens.length ? ' (allowed)' : ''),
);
process.exitCode = failed ? 1 : 0;
