#!/usr/bin/env node
'use strict';
/**
 * Weekly site audit. Run by .github/workflows/weekly-audit.yml (Mondays), needs no packages.
 * Checks every URL in sitemap.xml on the LIVE site (status, title, description, canonical, one h1, JSON-LD),
 * checks that every internal link on those pages points at a file in the repo, and pings the API.
 * Writes audit.md (the Issue body) and audit_problems.txt (the number of problems, "0" when clean).
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://apikeys.in';
const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
const problems = [];
const note = (url, msg) => problems.push(`- ${url.replace(SITE, '') || '/'}: ${msg}`);

const fileFor = (href, fromFile) => {
  let h = href.split('#')[0].split('?')[0];
  if (!h) return null;
  if (/^(mailto:|tel:|javascript:|data:)/i.test(h) || /['+"`{}]/.test(h)) return null;   // skip links built by page scripts
  if (h.startsWith('/cdn-cgi/')) return null;   // Cloudflare rewrites e-mail addresses into these links on the live site; they are not files
  if (/^https?:\/\//i.test(h)) { if (!h.startsWith(SITE)) return null; h = h.slice(SITE.length); }
  let p = h.startsWith('/') ? path.join(ROOT, h) : path.resolve(path.dirname(fromFile), h);
  if (h === '' || h === '/') return path.join(ROOT, 'index.html');
  if (p.endsWith(path.sep) || h.endsWith('/')) p = path.join(p, 'index.html');
  return p;
};
const localFileOf = (u) => { let r = u.slice(SITE.length); if (r === '/' || r === '') r = '/index.html'; if (r.endsWith('/')) r += 'index.html'; return path.join(ROOT, r); };

async function get(url, tries = 2) {
  for (let i = 0; i < tries; i++) {
    try { const r = await fetch(url, { redirect: 'manual', headers: { 'user-agent': 'yantra-site-audit' } }); return { status: r.status, text: await r.text() }; }
    catch (e) { if (i === tries - 1) return { status: 0, text: '', err: e.message }; }
  }
}

(async () => {
  let ok = 0;
  const queue = urls.slice();
  const worker = async () => {
    while (queue.length) {
      const url = queue.shift();
      const r = await get(url);
      if (r.status !== 200) { note(url, `HTTP ${r.status || 'no response'}${r.err ? ' (' + r.err + ')' : ''}`); continue; }
      const t = r.text;
      const title = ((t.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/&amp;/g, '&');
      const desc = (t.match(/<meta name="description" content="([^"]*)"/i) || [])[1];
      const canon = (t.match(/<link rel="canonical" href="([^"]*)"/i) || [])[1];
      const h1s = (t.match(/<h1[\s>]/gi) || []).length;
      const before = problems.length;
      if (!title) note(url, 'no title'); else if (title.trim().length > 72) note(url, `title is ${title.trim().length} characters (search results cut it off after about 60)`);
      if (!desc) note(url, 'no meta description'); else if (desc.length < 60 || desc.length > 230) note(url, `description is ${desc.length} characters (aim for 70 to 200)`);
      if (!canon) note(url, 'no canonical'); else if (canon !== url) note(url, `canonical points to ${canon}`);
      if (h1s !== 1) note(url, `${h1s} h1 headings (needs exactly 1)`);
      if (!/application\/ld\+json/i.test(t)) note(url, 'no JSON-LD structured data');
      if (!/property="og:image"/i.test(t)) note(url, 'no og:image (link previews on WhatsApp, X and LinkedIn will have no picture)');
      if (!/<html[^>]*\blang=/i.test(t.slice(0, 600))) note(url, 'no lang attribute on <html>');
      if (/name="robots"[^>]*noindex/i.test(t.slice(0, 3000))) note(url, 'page is in the sitemap but marked noindex');
      // internal links, checked against the repo
      const lf = localFileOf(url);
      const seen = new Set();
      for (const m of t.matchAll(/<a\s[^>]*href="([^"]+)"/gi)) {
        const p = fileFor(m[1], lf);
        if (!p || seen.has(p)) continue; seen.add(p);
        if (!fs.existsSync(p) && !fs.existsSync(p + '.html')) note(url, `broken link: ${m[1]}`);
      }
      if (problems.length === before) ok++;
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  // API
  const api = await get('https://api.aitklabs.in/status.json');
  const apiLine = api.status === 200 ? 'API status endpoint: OK' : `API status endpoint: HTTP ${api.status || 'no response'}`;
  if (api.status !== 200) problems.push(`- API: ${apiLine}`);
  const models = await get('https://api.aitklabs.in/v1/models');
  if (models.status !== 200) problems.push(`- API: /v1/models returned HTTP ${models.status || 'no response'}`);
  const count = problems.length;
  const body = [`# Weekly site audit ${new Date().toISOString().slice(0, 10)}`, '',
    `${urls.length} sitemap pages checked, ${ok} clean. ${apiLine}.`, '',
    count ? `## ${count} problem${count === 1 ? '' : 's'}\n\n${problems.sort().join('\n')}` : 'No problems found.', ''].join('\n');
  fs.writeFileSync(path.join(ROOT, 'audit.md'), body.length > 60000 ? body.slice(0, 60000) + '\n\n(truncated)' : body);
  fs.writeFileSync(path.join(ROOT, 'audit_problems.txt'), String(count));
  console.log(body.split('\n').slice(0, 20).join('\n'));
})();
