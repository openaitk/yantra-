#!/usr/bin/env node
'use strict';

/**
 * Generate one indexable page per model.
 *
 *     MARGIN_PCT=15 node gen_model_pages.js
 *
 * WHY
 *   All 80 models currently live on a single /models.html, so the site has
 *   7 indexable URLs. Someone searching "claude opus 5 price in rupees" or
 *   "deepseek v4 pro india pricing" — real, high-intent, low-competition
 *   queries — has nothing to land on. A page per model is how OpenRouter
 *   ranks for exactly these terms.
 *
 * THE RISK, AND WHAT'S DONE ABOUT IT
 *   78 near-identical pages is textbook thin content, and Google filters it.
 *   Every page here therefore carries data that is genuinely different from
 *   every other page:
 *     · real INR price, in and out, at the live margin
 *     · real context window
 *     · a worked "what does ₹10 actually buy" figure
 *     · a runnable code sample with that exact model id
 *     · links to a cheaper and a more capable alternative, chosen from the
 *       real registry rather than templated
 *     · Product + Offer schema with the real price
 *
 *   Pages are still template-driven — the honest description is "structured
 *   data pages", not "articles". If Google ends up filtering them, the fix is
 *   fewer pages with more written content, not more pages.
 */

const fs = require('fs');
const path = require('path');

const SITE = 'https://apikeys.in';
const SITE_DIR = process.env.SITE_DIR || path.join(__dirname, 'frontend');
const OUT = path.join(SITE_DIR, 'models');
const { MODELS, getModel, PROVIDERS } = require(process.env.REGISTRY_MODULE || './backend/src/router/registry');

const esc = (s) => String(s == null ? '' : s)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// "anthropic/claude-opus-5" -> "anthropic-claude-opus-5" (flat, no nested dirs
// so GitHub Pages serves it without extra config)
const slug = (id) => id.replace(/[^a-z0-9]+/gi, '-').toLowerCase();

const fmtCtx = (n) => n >= 1e6 ? +(n / 1e6).toFixed(1) + 'M' : Math.round(n / 1000) + 'K';
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN', { maximumFractionDigits: 2 });

/** Roughly how many words of output ₹10 buys. ~0.75 words per token. */
function wordsPerTenRupees(outPricePerM) {
  if (!outPricePerM) return null;
  return Math.round((10 / (outPricePerM / 1e6)) * 0.75);
}

function pick(all, id, m) {
  // A cheaper and a stronger alternative, chosen from real registry data so the
  // links differ per page rather than pointing everywhere at the same two models.
  const cost = (x) => x.inr.in + x.inr.out;
  const mine = cost(m);
  const others = all.filter(([i]) => i !== id)
    .map(([i, x]) => [i, x, cost(x)])
    .sort((a, b) => a[2] - b[2]);
  const cheaper = others.filter(([, , c]) => c < mine).pop();      // closest below
  const stronger = others.filter(([, , c]) => c > mine)[0];        // closest above
  return { cheaper, stronger };
}

/**
 * Same model, two hosts (e.g. GLM-4.5 Air via Z.AI direct and via Fireworks)
 * would otherwise produce two pages competing for one query — worse than one
 * page, since ranking signals split. The duplicate points its canonical at the
 * primary so Google consolidates onto it.
 */
function canonicalTwinOf(id, m, all) {
  // The same Google model listed as both 'gemini/x' and 'google/x' (one provider, two ids).
  if (id.startsWith('gemini/')) {
    const g = 'google/' + id.slice('gemini/'.length);
    if (all.some(([oid]) => oid === g)) return g;
  }
  const twin = all.find(([oid, om]) =>
    oid !== id && om.label === m.label && om.provider !== m.provider);
  if (!twin) return null;
  // Prefer the direct provider over a reseller host: fewer hops, and it's the
  // route we'd rather people land on.
  const RESOLD = new Set(['fireworks', 'novita', 'openrouter', 'siliconflow']);
  const iAmResold = RESOLD.has(m.provider);
  const twinResold = RESOLD.has(twin[1].provider);
  if (iAmResold && !twinResold) return twin[0];
  // 'gemini/' is the older route to the same Google models; 'google/' is the primary.
  if (m.provider === 'gemini' && twin[1].provider === 'google') return twin[0];
  return null;
}

function page(id, m, all) {
  const prov = PROVIDERS[m.author || m.provider] || { label: m.author || m.provider };
  const s = slug(id);
  const twin = canonicalTwinOf(id, m, all);
  const url = `${SITE}/models/${s}.html`;
  const canonical = twin ? `${SITE}/models/${slug(twin)}.html` : url;
  // People search "<model> price in india", so the title leads with the rupee price.
  // Kept to 60 characters so search results do not cut it off.
  const priced = m.inr.in > 0;
  const title = [
    priced && `${m.label} API Price in India: ${inr(m.inr.in)} per 1M Input Tokens`,
    priced && `${m.label} API Price in India: ${inr(m.inr.in)}/1M Input`,
    `${m.label} API Price in India (₹) | Yantra AI`,
    `${m.label} API Price (₹) | Yantra AI`,
  ].find((t) => t && t.length <= 60) || `${m.label} Price (₹) | Yantra AI`;
  const words = wordsPerTenRupees(m.inr.out);
  const { cheaper, stronger } = pick(all, id, m);

  // Search results show about 155-160 characters, so try the full sentence first
  // and drop the tail until it fits.
  const descHead = `${m.label} API price in India: ${inr(m.inr.in)} per 1M input, ${inr(m.inr.out)} per 1M output tokens. `;
  const desc = [
    descHead + `${fmtCtx(m.ctx)} context. No subscription: pay by UPI from ₹10, no foreign card.`,
    descHead + 'No subscription: pay by UPI from ₹10, no foreign card.',
    descHead + 'No subscription, pay by UPI.',
  ].find((d) => d.length <= 158) || descHead.trim();

  const product = {
    '@context': 'https://schema.org', '@type': 'Product',
    name: m.label,
    description: m.blurb || `${m.label}, available through the Yantra AI gateway.`,
    brand: { '@type': 'Brand', name: prov.label },
    offers: {
      '@type': 'Offer', url: canonical,
      priceCurrency: 'INR', price: String(m.inr.out),
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: String(m.inr.out), priceCurrency: 'INR',
        unitText: 'per 1 million output tokens',
      },
      availability: 'https://schema.org/InStock',
      seller: { '@type': 'Organization', name: 'Yantra AI', url: SITE + '/' },
    },
  };
  const breadcrumb = {
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Models', item: SITE + '/models.html' },
      { '@type': 'ListItem', position: 3, name: m.label, item: url },
    ],
  };

  const altLink = (entry, kind) => {
    if (!entry) return '';
    const [aid, am] = entry;
    return `<a class="alt" href="${slug(aid)}.html">
        <span class="alt-k">${kind}</span>
        <span class="alt-n">${esc(am.label)}</span>
        <span class="alt-p">${inr(am.inr.in)} in · ${inr(am.inr.out)} out</span>
      </a>`;
  };

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1">
<meta property="og:type" content="product">
<meta property="og:title" content="${esc(m.label)} — ${inr(m.inr.in)}/${inr(m.inr.out)} per 1M tokens">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/og-image.png?v=2">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="../assets/favicon-32.png">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=Instrument+Sans:wght@400;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<script type="application/ld+json">
${JSON.stringify(product, null, 2)}
</script>
<script type="application/ld+json">
${JSON.stringify(breadcrumb, null, 2)}
</script>
<style>
:root{--bg:#eaeff7;--card:#fff;--border:rgba(15,40,90,.14);--cyan:#005fa8;
 --text:#0f1e33;--text2:#4a5a75;--text3:#566680;--green:#007a45;--saffron:#d16800;
 --fd:'Bricolage Grotesque',sans-serif;--fm:'JetBrains Mono',monospace;--fb:'Instrument Sans',sans-serif;}
*{box-sizing:border-box;margin:0;padding:0}
body{background:var(--bg);color:var(--text);font-family:var(--fb);line-height:1.65}
.wrap{max-width:780px;margin:0 auto;padding:0 22px}
.top{background:var(--card);border-bottom:1px solid var(--border);padding:14px 0}
.brand{display:inline-flex;align-items:center;gap:10px;text-decoration:none}
.mark{width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#00d4ff,#9d4edd);
 display:flex;align-items:center;justify-content:center;color:#fff;font-weight:800;font-family:var(--fd)}
.bn{font-family:var(--fd);font-weight:800;font-size:17px;color:var(--text)}
.bn span{color:var(--cyan)}
main{padding:30px 0 60px}
.crumb{font-size:13px;color:var(--text3);margin-bottom:16px}
.crumb a{color:var(--text2);text-decoration:underline;text-underline-offset:2px}.crumb a:hover{color:var(--cyan)}
h1{font-family:var(--fd);font-weight:800;font-size:clamp(26px,5vw,36px);letter-spacing:-1.2px;margin-bottom:8px}
.by{color:var(--text2);font-size:14.5px;margin-bottom:6px}
.mid{font-family:var(--fm);font-size:13px;color:var(--cyan);margin-bottom:20px;word-break:break-all}
.lead{font-size:16px;color:var(--text2);margin-bottom:24px}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px;margin-bottom:26px}
.kpi{background:var(--card);border:1px solid var(--border);border-radius:13px;padding:15px 16px}
.kpi .l{font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:var(--text3);font-weight:700;margin-bottom:5px}
.kpi .v{font-family:var(--fd);font-weight:800;font-size:20px;letter-spacing:-.5px}
h2{font-family:var(--fd);font-weight:700;font-size:19px;margin:28px 0 10px}
p{color:var(--text2);margin-bottom:13px}
pre{background:#0d1528;color:#e2eaff;border-radius:12px;padding:16px;overflow-x:auto;
 font-family:var(--fm);font-size:12.5px;line-height:1.6;margin-bottom:14px}
.alts{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:11px;margin:14px 0 6px}
.alt{background:var(--card);border:1px solid var(--border);border-radius:12px;padding:14px;
 text-decoration:none;display:block;transition:all .2s}
.alt:hover{border-color:var(--cyan);transform:translateY(-2px)}
.alt-k{display:block;font-size:10.5px;text-transform:uppercase;letter-spacing:1px;color:var(--text3);font-weight:700;margin-bottom:4px}
.alt-n{display:block;font-family:var(--fd);font-weight:700;font-size:15px;color:var(--text);margin-bottom:3px}
.alt-p{display:block;font-family:var(--fm);font-size:11.5px;color:var(--text2)}
.cta{display:inline-flex;align-items:center;gap:8px;background:linear-gradient(135deg,var(--cyan),#005599);
 color:#fff;text-decoration:none;font-family:var(--fd);font-weight:700;font-size:15px;
 padding:13px 24px;border-radius:12px;margin:8px 0 4px}
.tags{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:20px}
.tag{font-size:10.5px;font-weight:700;letter-spacing:.4px;text-transform:uppercase;
 padding:4px 9px;border-radius:6px;background:rgba(0,105,184,.09);color:var(--cyan)}
footer{border-top:1px solid var(--border);padding:24px 0 50px;text-align:center;font-size:13px;color:var(--text3)}
footer a{color:var(--text2);text-decoration:none;margin:0 7px}
</style>
</head>
<body>
<div class="top"><div class="wrap">
  <a class="brand" href="../index.html"><span class="mark">य</span><span class="bn">Yantra <span>AI</span></span></a>
</div></div>

<main><div class="wrap">
  <div class="crumb"><a href="../index.html">Home</a> › <a href="../models.html">Models</a> › ${esc(m.label)}</div>

  <h1>${esc(m.label)} pricing in India</h1>
  <div class="by">by ${esc(prov.label)}</div>
  <div class="mid">${esc(id)}</div>

  <div class="tags">${(m.tags || []).map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>

  <p class="lead">${esc(m.blurb || m.label + ' via the Yantra AI gateway.')}
     Billed per token in Indian rupees, paid with UPI — no international credit card required.</p>

  <div class="grid">
    <div class="kpi"><div class="l">Input</div><div class="v">${inr(m.inr.in)}</div><div class="l" style="margin:4px 0 0">per 1M tokens</div></div>
    <div class="kpi"><div class="l">Output</div><div class="v">${inr(m.inr.out)}</div><div class="l" style="margin:4px 0 0">per 1M tokens</div></div>
    <div class="kpi"><div class="l">Context</div><div class="v">${fmtCtx(m.ctx)}</div><div class="l" style="margin:4px 0 0">tokens</div></div>
    <div class="kpi"><div class="l">Minimum top-up</div><div class="v" style="color:var(--saffron)">₹10</div><div class="l" style="margin:4px 0 0">via UPI</div></div>
  </div>

  ${words ? `<h2>What ₹10 actually buys</h2>
  <p>At ${inr(m.inr.out)} per million output tokens, a ₹10 top-up covers roughly
     <strong>${words.toLocaleString('en-IN')} words</strong> of generated text from
     ${esc(m.label)} — enough to genuinely evaluate it before committing more.</p>` : ''}

  <h2>Using ${esc(m.label)} from India</h2>
  <p>Yantra speaks the OpenAI API, so an existing integration needs two changes:
     the base URL and the key. Everything else — the SDK, the request shape, the
     response shape — stays exactly as it is.</p>

<pre tabindex="0">from openai import OpenAI

client = OpenAI(
    base_url="https://api.aitklabs.in/v1",
    api_key="yk_live_xxxxxxxxxxxx",
)

response = client.chat.completions.create(
    model="${esc(id)}",
    messages=[{"role": "user", "content": "Hello"}],
)
print(response.choices[0].message.content)</pre>

  <a class="cta" href="../index.html">Get an API key →</a>

  ${(cheaper || stronger) ? `<h2>Alternatives</h2>
  <div class="alts">
    ${altLink(cheaper, 'Cheaper')}
    ${altLink(stronger, 'More capable')}
  </div>` : ''}

  <h2>Why pay in rupees?</h2>
  <p>Most Indian debit cards decline international transactions, or have them
     disabled by default, which makes paying AI providers directly difficult.
     Yantra accepts UPI and bills in ₹, so ${esc(prov.label)}'s models are
     reachable without an international credit card.
     <a href="../models.html">Compare all models →</a></p>
</div></main>

<footer><div class="wrap">
  <a href="../index.html">Home</a>·<a href="../models.html">Models</a>·
  <a href="../docs.html">Docs</a>·<a href="../legal/terms.html">Terms</a>
  <div style="margin-top:9px">© 2026 Yantra AI · Kolhapur, Maharashtra, India</div>
</div></footer>
<script src="/assets/yk.js" defer></script>
</body>
</html>
`;
}

// ── run ───────────────────────────────────────────────────────────────────
fs.mkdirSync(OUT, { recursive: true });
const all = Object.entries(MODELS)
  .filter(([id]) => !id.startsWith('local/'))     // self-hosted: no price to rank on
  .map(([id]) => [id, getModel(id)])              // getModel applies the live margin
  // Models not yet tested live (unverifiedDeploy) get no new page; existing pages are never deleted.
  .filter(([, m]) => !m || !m.unverifiedDeploy);

let n = 0;
for (const [id, m] of all) {
  fs.writeFileSync(path.join(OUT, slug(id) + '.html'), page(id, m, all));
  n++;
}
console.log(`wrote ${n} model pages to frontend/models/`);

// A 'google/x' page left over from an earlier catalogue must not compete with the live 'gemini/x' page.
const written = new Set(all.map(([id]) => slug(id) + '.html'));
for (const f of written) {
  const old = 'google-' + f.slice('gemini-'.length);
  const p = path.join(OUT, old);
  if (!f.startsWith('gemini-') || written.has(old) || !fs.existsSync(p)) continue;
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').split(`/models/${old}`).join(`/models/${f}`));
}

// Sitemap entries, ready to paste
const urls = all.map(([id]) =>
  `  <url>\n    <loc>${SITE}/models/${slug(id)}.html</loc>\n` +
  `    <lastmod>2026-10-09</lastmod>\n    <changefreq>weekly</changefreq>\n` +
  `    <priority>0.7</priority>\n  </url>`).join('\n');
if (!process.env.SITE_DIR) fs.writeFileSync(path.join(__dirname, 'model_sitemap_entries.xml'), urls);
console.log('wrote model_sitemap_entries.xml');

// ── models/community.html: every community and open-weight model with its ₹ price ──────────
// These models load on models.html through JavaScript only, so search engines never see them.
// One crawlable page lists them all, grouped by lab. Source: scripts/known_models.json, refreshed
// from the live catalogue by diff_models.js just before this script runs. No per-model pages: the
// data per model is too thin for that.
let commCount = 0, commLabs = 0;
try {
  const escC = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const known = JSON.parse(fs.readFileSync(path.join(__dirname, 'known_models.json'), 'utf8'));
  const LAB = { openai: 'OpenAI', qwen: 'Qwen', google: 'Google', anthropic: 'Anthropic', mistralai: 'Mistral AI', 'z-ai': 'Z.AI', 'zai-org': 'Z.AI', deepseek: 'DeepSeek', 'deepseek-ai': 'DeepSeek', nvidia: 'NVIDIA', 'meta-llama': 'Meta', meta: 'Meta', inclusionai: 'inclusionAI', moonshotai: 'Moonshot AI', tencent: 'Tencent', 'x-ai': 'xAI', xiaomimimo: 'Xiaomi', xiaomi: 'Xiaomi', bytedance: 'ByteDance', 'bytedance-seed': 'ByteDance', minimax: 'MiniMax', cohere: 'Cohere', amazon: 'Amazon', perplexity: 'Perplexity', thinkingmachines: 'Thinking Machines', 'aion-labs': 'Aion Labs', fireworks: 'Fireworks' };
  const rows = Object.entries(known).filter(([id, v]) => v && !v.c && !id.startsWith('local/') && v.i != null && v.o != null)
    .map(([id, v]) => { const key = id.split('/')[0].replace(/^~/, '').toLowerCase(); const host = { openrouter: 'OpenRouter', deepinfra: 'DeepInfra', novita: 'Novita', fireworks: 'Fireworks' }[v.p] || v.p;
      return { id, key, lab: id.includes('/') ? (LAB[key] || key.charAt(0).toUpperCase() + key.slice(1)) : 'Other', name: String(v.l || id).replace(/\s*\((OpenRouter|DeepInfra|Novita|Fireworks)\)\s*$/i, ''), host, i: v.i, o: v.o }; });
  const cnt = {}; for (const r of rows) cnt[r.lab] = (cnt[r.lab] || 0) + 1;
  for (const r of rows) if (cnt[r.lab] < 3) r.lab = 'Other labs';
  const groups = {}; for (const r of rows) (groups[r.lab] = groups[r.lab] || []).push(r);
  const labs = Object.keys(groups).sort((a, b) => a === 'Other labs' ? 1 : b === 'Other labs' ? -1 : groups[b].length - groups[a].length || a.localeCompare(b));
  const price = (n) => n === 0 ? 'Free' : inr(n);
  const aid = (l) => 'lab-' + slug(l);
  const free = rows.filter((r) => r.i === 0 && r.o === 0).length;
  commCount = rows.length; commLabs = labs.length;
  if (rows.length >= 50) {
    const title = 'Community and Open-Weight AI Models with ₹ Prices | Yantra AI';
    const desc = `${rows.length} community and open-weight AI models available through Yantra, with input and output prices in Indian rupees per 1M tokens. Pay with UPI.`;
    const css = (fs.readFileSync(path.join(SITE_DIR, 'ai-api-without-credit-card.html'), 'utf8').split('<style>')[1].split('</style>')[0])
      + 'table{width:100%;border-collapse:collapse;font-size:13px;background:var(--card);border:1px solid var(--border);border-radius:12px;overflow:hidden;margin:6px 0 16px}th,td{padding:8px 11px;text-align:left;border-bottom:1px solid var(--border)}th{font-size:11px;text-transform:uppercase;letter-spacing:.8px;color:var(--text3)}td.n{font-family:var(--fm);white-space:nowrap}tr:last-child td{border-bottom:none}.scroll{overflow-x:auto}.id{font-family:var(--fm);font-size:11px;color:var(--text3);word-break:break-all}.toc{display:flex;flex-wrap:wrap;gap:6px 14px;margin:8px 0 14px;font-size:13.5px}.toc a{color:var(--cyan);text-decoration:none}#q{width:100%;max-width:420px;padding:10px 12px;border:1px solid var(--border);border-radius:10px;font:inherit;margin:6px 0 10px}.wrap{max-width:900px}main p a{color:var(--cyan)}';
    const ldPage = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: `${SITE}/models/community.html`, dateModified: new Date().toISOString().slice(0, 10), inLanguage: 'en-IN', isPartOf: { '@type': 'WebSite', name: 'Yantra AI', url: `${SITE}/` } };
    const ldBc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', `${SITE}/`], ['Models', `${SITE}/models.html`], ['Community models', `${SITE}/models/community.html`]].map(([name, item], n) => ({ '@type': 'ListItem', position: n + 1, name, item })) };
    const sec = labs.map((l) => `<h2 id="${aid(l)}">${escC(l)} <span style="font-size:13px;font-weight:400;color:var(--text3)">(${groups[l].length})</span></h2><div class="scroll" tabindex="0"><table><thead><tr><th>Model</th><th>Input / 1M</th><th>Output / 1M</th><th>Host</th></tr></thead><tbody>${groups[l].sort((a, b) => a.name.localeCompare(b.name)).map((r) => `<tr data-s="${escC((r.name + ' ' + r.id).toLowerCase())}"><td>${escC(r.name)}<div class="id">${escC(r.id)}</div></td><td class="n">${price(r.i)}</td><td class="n">${price(r.o)}</td><td>${escC(r.host)}</td></tr>`).join('')}</tbody></table></div>`).join('\n');
    const faq = [['How do I call a community model?', 'Use the model id from the table as the model field in a normal OpenAI-style request to https://api.aitklabs.in/v1/chat/completions. The same Yantra key and rupee balance work.'], ['Are community models more expensive than the main models?', 'Prices vary by model and host. Each row shows the exact price in rupees per 1M input and output tokens, so you can compare before you use one.'], ['What if a community model is unavailable?', 'Availability depends on the host. A request that fails is not charged.']];
    const ldFaq = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
    const html = `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escC(title)}</title>
<meta name="description" content="${escC(desc)}">
<link rel="canonical" href="${SITE}/models/community.html">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1">
<meta property="og:type" content="website">
<meta property="og:title" content="Community and open-weight AI models with prices in ₹">
<meta property="og:description" content="${escC(desc)}">
<meta property="og:url" content="${SITE}/models/community.html">
<meta property="og:image" content="${SITE}/assets/og-image.png?v=2">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="../assets/favicon-32.png">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=Instrument+Sans:wght@400;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<script type="application/ld+json">${JSON.stringify(ldPage)}</script>
<script type="application/ld+json">${JSON.stringify(ldBc)}</script>
<script type="application/ld+json">${JSON.stringify(ldFaq)}</script>
<style>${css}</style>
</head>
<body>
<div class="top"><div class="wrap"><a class="brand" href="../index.html"><span class="mark">य</span><span class="bn">Yantra <span>AI</span></span></a></div></div>
<main><div class="wrap">
  <div class="crumb"><a href="../index.html">Home</a> › <a href="../models.html">Models</a> › Community models</div>
  <h1>Community and open-weight AI models with prices in ₹</h1>
  <p class="lead">${rows.length} more models from ${labs.length} labs, served through OpenRouter, DeepInfra, Novita and Fireworks. Use one Yantra key and one rupee balance for all of them. ${free ? free + ' are free. ' : ''}Prices are in Indian rupees per 1M tokens.</p>
  <a class="cta" href="../dashboard.html">Get your API key →</a>
  <p style="margin-top:14px">The main models, each with its own page, are listed in the <a href="index.html">model directory</a>. Pay with UPI from ₹10.</p>
  <input id="q" type="search" placeholder="Filter, for example llama, qwen, gemma" aria-label="Filter models">
  <div class="toc">${labs.map((l) => `<a href="#${aid(l)}">${escC(l)}</a>`).join('')}</div>
${sec}
  <h2>How to use one</h2>
  <pre tabindex="0">curl https://api.aitklabs.in/v1/chat/completions \\
  -H "Authorization: Bearer yk_live_xxxxxxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '{"model":"${escC(rows.find((r) => r.i > 0 && r.lab === 'Qwen') ? rows.find((r) => r.i > 0 && r.lab === 'Qwen').id : rows[0].id)}","messages":[{"role":"user","content":"Hello"}]}'</pre>
  <h2>Frequently asked questions</h2>${faq.map(([q, a]) => `<h3 style="font-family:var(--fd);font-size:16px;margin:14px 0 4px">${escC(q)}</h3><p>${escC(a)}</p>`).join('')}
  <p style="font-size:12.5px;color:var(--text3);margin-top:22px">Prices were taken from the live Yantra catalogue on ${new Date().toISOString().slice(0, 10)} and can change; <a href="../models.html">models.html</a> shows live prices. Yantra AI is an independent gateway and is not affiliated with or endorsed by the labs or hosts named here. Names are used only to describe compatibility.</p>
</div></main>
<footer><div class="wrap">
  <a href="../index.html">Home</a> · <a href="../models.html">Models</a> · <a href="../guides.html">Guides</a> · <a href="../faq.html">FAQ</a> · <a href="../about.html">About</a> · <a href="../docs.html">Docs</a> · <a href="../status.html">Status</a> · <a href="../legal/terms.html">Terms</a>
  <div style="margin-top:9px">© 2026 Yantra AI · Kolhapur, Maharashtra, India</div>
</div></footer>
<script>document.getElementById('q').addEventListener('input',function(){var v=this.value.trim().toLowerCase();document.querySelectorAll('tbody tr').forEach(function(r){r.style.display=!v||r.getAttribute('data-s').indexOf(v)>-1?'':'none';});});</script>
<script src="/assets/yk.js" defer></script>
</body>
</html>
`;
    fs.writeFileSync(path.join(OUT, 'community.html'), html);
    console.log(`wrote models/community.html: ${rows.length} models, ${labs.length} labs`);
  } else { commCount = 0; console.log('community page skipped: fewer than 50 community models in known_models.json'); }
} catch (e) { console.error('community page skipped:', e.message); }

// ── models/index.html: a plain, crawlable list of every model page ───────────────
// models.html loads its list with JavaScript, which search engines do not follow to the individual pages.
try {
  const esc = (x) => String(x).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const items = [];
  for (const f of fs.readdirSync(OUT).filter((x) => x.endsWith('.html') && x !== 'index.html').sort()) {
    const t = fs.readFileSync(path.join(OUT, f), 'utf8');
    if (/name="robots"\s+content="[^"]*noindex/i.test(t.slice(0, 1500)) || /http-equiv="refresh"/i.test(t.slice(0, 1500))) continue;
    const can = (t.match(/<link rel="canonical" href="(.*?)"/) || [])[1];
    if (can !== `${SITE}/models/${f}`) continue;                        // twins point to another page
    const ld = [...t.matchAll(/<script type="application\/ld\+json">\s*([\s\S]*?)\s*<\/script>/g)].map((m) => { try { return JSON.parse(m[1]); } catch { return null; } });
    const prod = ld.find((o) => o && o['@type'] === 'Product');
    if (!prod) continue;
    const desc = ((t.match(/<meta name="description" content="(.*?)"/) || [])[1] || '').replace(/&amp;/g, '&');
    const pm = desc.match(/(?:costs |: )(\S+) per 1M input(?: tokens and |, )(\S+) per 1M output/);   // current and older wording
    items.push({ file: f, name: prod.name, brand: (prod.brand && prod.brand.name) || 'Other', pin: pm ? pm[1] : '', pout: pm ? pm[2] : '' });
  }
  const groups = {};
  for (const it of items) (groups[it.brand] = groups[it.brand] || []).push(it);
  const siteDir = SITE_DIR;
  let css = '';
  try { css = fs.readFileSync(path.join(siteDir, 'ai-api-without-credit-card.html'), 'utf8').split('<style>')[1].split('</style>')[0]; } catch { /* page missing: unstyled list */ }
  css += '.prov{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin:8px 0 6px}.m{background:var(--card);border:1px solid var(--border);border-radius:11px;padding:11px 13px;text-decoration:none;display:block}.m:hover{border-color:var(--cyan)}.m b{display:block;font-family:var(--fd);font-size:14.5px;color:var(--text);margin-bottom:2px}.m span{font-family:var(--fm);font-size:11.5px;color:var(--text2)}.wrap{max-width:900px}';
  const brands = Object.keys(groups).sort((a, b) => a.toLowerCase().localeCompare(b.toLowerCase()));
  const title = 'All AI Model Pages with Prices in ₹ | Yantra AI';
  const desc = `Every AI model on Yantra AI with its price in Indian rupees per 1M tokens: ${items.length} model pages from ${brands.length} providers. Pay with UPI.`;
  const ldList = { '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, url: `${SITE}/models/`, mainEntity: { '@type': 'ItemList', numberOfItems: items.length, itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/models/${it.file}`, name: it.name })) } };
  const ldBc = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` }, { '@type': 'ListItem', position: 2, name: 'Models', item: `${SITE}/models.html` }, { '@type': 'ListItem', position: 3, name: 'All model pages', item: `${SITE}/models/` }] };
  const sections = brands.map((b) => `<h2>${esc(b)}</h2><div class="prov">${groups[b].sort((x, y) => x.name.toLowerCase().localeCompare(y.name.toLowerCase())).map((it) => `<a class="m" href="${it.file}"><b>${esc(it.name)}</b><span>${esc(it.pin)} in / ${esc(it.pout)} out per 1M</span></a>`).join('')}</div>`).join('');
  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}/models/">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1">
<meta property="og:type" content="website">
<meta property="og:title" content="All AI model pages with prices in ₹">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${SITE}/models/">
<meta property="og:image" content="${SITE}/assets/og-image.png?v=2">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="../assets/favicon-32.png">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=Instrument+Sans:wght@400;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
<script type="application/ld+json">
${JSON.stringify(ldList, null, 1)}
</script>
<script type="application/ld+json">
${JSON.stringify(ldBc, null, 1)}
</script>
<style>${css}</style>
</head>
<body>
<div class="top"><div class="wrap">
  <a class="brand" href="../index.html"><span class="mark">य</span><span class="bn">Yantra <span>AI</span></span></a>
</div></div>
<main><div class="wrap">
  <div class="crumb"><a href="../index.html">Home</a> › <a href="../models.html">Models</a> › All model pages</div>
  <h1>All AI model pages with prices in ₹</h1>
  <p class="lead">${items.length} models from ${brands.length} providers. Each page shows the price per 1M input and output tokens in Indian rupees, the context size and a cost estimate. Pay with UPI from ₹10.</p>
  <a class="cta" href="../models.html">Search and filter all 500+ models →</a>
  ${commCount ? `<p style="margin-top:12px">Looking for more? <a href="community.html">${commCount} community and open-weight models</a> with ₹ prices are listed on one page.</p>` : ''}
  ${sections}
  <p style="font-size:12.5px;color:var(--text3);margin-top:22px">Yantra AI is an independent gateway and is not affiliated with or endorsed by the model providers listed. Names are used only to describe compatibility. Prices are per 1M tokens and change when providers change theirs; the models page shows live prices.</p>
</div></main>
<footer><div class="wrap">
  <a href="../index.html">Home</a> · <a href="../models.html">Models</a> · <a href="../guides.html">Guides</a> · <a href="../docs.html">Docs</a> · <a href="../status.html">Status</a> · <a href="../legal/terms.html">Terms</a>
  <div style="margin-top:9px">© 2026 Yantra AI · Kolhapur, Maharashtra, India</div>
</div></footer>
<script src="/assets/yk.js" defer></script>
</body>
</html>
`;
  fs.writeFileSync(path.join(OUT, 'index.html'), html);
  console.log(`wrote models/index.html: ${items.length} models, ${brands.length} providers`);
} catch (e) { console.error('models directory skipped:', e.message); }
