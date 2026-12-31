#!/usr/bin/env node
'use strict';
// Builds the image and video landing pages from the LIVE catalogue (scripts/catalog.json, written by
// fetch_catalog.js). Prices, models, sizes and lengths all come from that file, so nothing is typed by hand.
//   - If the image (or video) list is empty, its pages are left exactly as they are.
//   - If one model family disappears from a non-empty list, its page says so and is marked noindex.
const fs = require('fs');
const path = require('path');

const OUT = process.env.SITE_DIR || path.join(__dirname, '..');
const SITE = 'https://apikeys.in';
const API = 'https://api.aitklabs.in/v1';
const cat = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.json'), 'utf8'));
const TODAY = String(cat.fetchedAt || new Date().toISOString()).slice(0, 10);
const images = cat.images || [];
const videos = cat.videos || [];

const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const inr = (n) => '₹' + Number(n).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const mono = 'font-family:var(--fm);font-size:11px;color:var(--text3)';

// same look as the other landing pages
const css = fs.readFileSync(path.join(OUT, 'openai-api-india.html'), 'utf8').match(/<style>[\s\S]*?<\/style>/)[0]
  .replace('</style>', 'table{width:100%;border-collapse:collapse;margin:8px 0 18px;font-size:13.5px;background:var(--card);border:1px solid var(--border);border-radius:12px;overflow:hidden}th,td{padding:10px 12px;text-align:left;border-bottom:1px solid var(--border)}th{font-size:11px;text-transform:uppercase;letter-spacing:.8px;color:var(--text3)}td.n{font-family:var(--fm);white-space:nowrap}tr:last-child td{border-bottom:none}.scroll{overflow-x:auto}ul.l{margin:0 0 14px 20px;color:var(--text2)}ul.l li{margin-bottom:6px}h3.q{font-family:var(--fd);font-size:16px;margin:14px 0 4px}p span{overflow-wrap:anywhere}.try{display:inline-block;margin:8px 0 4px 14px;color:var(--cyan);font-weight:600}pre{white-space:pre}</style>');

function page({ file, title, desc, h1, lead, body, faq = [], related = [], tryHref, noindex = false }) {
  const url = `${SITE}/${file}`;
  const ld = (o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`;
  const faqLd = faq.length ? ld({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a.replace(/<[^>]+>/g, '') } })) }) : '';
  const crumbLd = ld({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [['Home', SITE + '/'], ['Guides', SITE + '/guides.html'], [h1, url]].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })) });
  const articleLd = ld({ '@context': 'https://schema.org', '@type': 'Article', headline: h1, description: desc, dateModified: TODAY, inLanguage: 'en-IN', author: { '@type': 'Person', name: 'Aditya Sunil Borgaonkar' }, publisher: { '@type': 'Organization', name: 'Yantra AI', url: SITE + '/' }, mainEntityOfPage: url });
  return `<!DOCTYPE html>
<html lang="en-IN">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en-IN" href="${url}">
<meta name="robots" content="${noindex ? 'noindex,follow' : 'index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1'}">
<meta property="og:type" content="article">
<meta property="og:title" content="${esc(h1)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/og-image.png?v=2">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=Instrument+Sans:wght@400;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
${faqLd}
${crumbLd}
${articleLd}
${css}
</head>
<body>
<div class="top"><div class="wrap"><a class="brand" href="index.html"><span class="mark">य</span><span class="bn">Yantra <span>AI</span></span></a></div></div>
<main><div class="wrap">
  <div class="crumb"><a href="index.html">Home</a> › <a href="guides.html">Guides</a> › ${esc(h1)}</div>
  <h1>${esc(h1)}</h1>
  <p class="lead">${lead}</p>
  <a class="cta" href="dashboard.html">Get your API key →</a>${tryHref ? `<a class="try" href="${tryHref}">Try it in the Playground</a>` : ''}
${body}
${faq.length ? '<h2>Frequently asked questions</h2>' + faq.map(([q, a]) => `<h3 class="q">${esc(q)}</h3><p>${a}</p>`).join('') : ''}
<h2>Keep reading</h2><div class="alts">${related.map(([h, t, s]) => `<a class="alt" href="${h}"><span class="alt-n">${esc(t)}</span><span class="alt-p">${esc(s)}</span></a>`).join('')}</div>
  <p style="font-size:12.5px;color:var(--text3);margin-top:22px">Prices are in Indian rupees, taken from the live Yantra catalogue on ${TODAY}, and can change. Yantra AI is an independent gateway and is not affiliated with or endorsed by OpenAI, Google, ByteDance, Alibaba, xAI, Lightricks, Black Forest Labs or any other provider named here. Product names are used only to describe compatibility.</p>
</div></main>
<footer><div class="wrap"><a href="index.html">Home</a> · <a href="models.html">Models</a> · <a href="guides.html">Guides</a> · <a href="faq.html">FAQ</a> · <a href="about.html">About</a> · <a href="docs.html">Docs</a> · <a href="status.html">Status</a> · <a href="legal/terms.html">Terms</a><div style="margin-top:9px">© 2026 Yantra AI · Kolhapur, Maharashtra, India</div></div></footer>
<script src="/assets/yk.js" defer></script>
</body>
</html>
`;
}

const written = [];
const write = (p) => { fs.writeFileSync(path.join(OUT, p.file), page(p)); written.push(p.file); };

const PAY = `<h2>How payment works</h2>
<p>You add money to a rupee wallet with UPI (minimum ₹10) and get one API key. The same key and wallet also work for chat models, speech and embeddings. There is no subscription and no monthly fee, and a failed request is not charged.</p>`;
const COMMON_FAQ = [
  ['Do I need an international credit card?', 'No. You pay with UPI in Indian rupees. The minimum top-up is ₹10.'],
  ['Is this the official provider API?', 'No. Yantra AI is an independent gateway. It sends your request to the company that hosts the model, and that company’s content rules also apply.'],
];

/* ═════════════ images ═════════════ */
const IMG_HUB = 'ai-image-generation-api-india.html';
const VID_HUB = 'ai-video-generation-api-india.html';
const IMG_FAMILIES = [
  { file: 'nano-banana-pro-api-india.html', name: 'Nano Banana Pro', match: /^google\/nano-banana/, maker: 'Google',
    title: 'Nano Banana Pro API India: Price in ₹, Pay with UPI',
    about: 'Nano Banana Pro is Google’s Gemini 3 Pro Image model. People pick it when the picture has to contain readable text, such as a poster, a menu or a label.',
    prompt: 'A shop poster that says DIWALI SALE 30% OFF, warm lamps, clean lettering',
    uses: ['Posters and banners where the words must be spelled correctly.', 'Product labels and packaging mock-ups.', 'Infographics and slides drafted from a short description.'] },
  { file: 'gpt-image-api-india.html', name: 'GPT Image 2.6', match: /^openai\/gpt-image/, maker: 'OpenAI',
    title: 'GPT Image 2.6 API India: Price in ₹, Pay with UPI',
    about: 'GPT Image 2.6 is OpenAI’s image model. Flare is the faster, cheaper version and Sunburst is the one for fine detail.',
    prompt: 'A watercolour illustration of a Western Ghats village in the rain',
    uses: ['Illustrations for blogs, lessons and storybooks.', 'Marketing artwork from a detailed written brief.', 'Apps already written for the OpenAI images API.'] },
  { file: 'flux-api-india.html', name: 'FLUX', match: /^black-forest-labs\//, maker: 'Black Forest Labs',
    title: 'FLUX API India: Schnell to FLUX.2 Max, Price in ₹',
    about: 'FLUX is the image model family from Black Forest Labs. It covers the widest price range here, from quick drafts to the highest quality tier.',
    prompt: 'A diya on a rainy window, photo',
    uses: ['Thousands of drafts or thumbnails at low cost with Schnell.', 'Editing with a reference photo on the models marked below.', 'A cheap draft first, then the same prompt on a better model for the final.'] },
  { file: 'seedream-api-india.html', name: 'Seedream', match: /^bytedance\/seedream/, maker: 'ByteDance',
    title: 'Seedream API India: 4.0 to 5.5, Price in ₹ with UPI',
    about: 'Seedream is ByteDance’s image model. Several versions are offered side by side, so you can stay on one you have tuned prompts for or move to a newer one.',
    prompt: 'A studio product photo of a steel water bottle on a stone block, soft light',
    uses: ['Product photos for online shops.', 'A series of images that should look consistent.', 'Comparing versions on your own prompts before choosing one.'] },
];

const price1 = (m) => m.pricing_inr_per_image_1024;
function imageTable(list, editCol) {
  return `<div class="scroll" tabindex="0"><table><thead><tr><th>Model</th><th>Per 1024×1024 image</th><th>100 images</th>${editCol ? '<th>Reference photo</th>' : ''}</tr></thead><tbody>${[...list].sort((a, b) => price1(a) - price1(b)).map((m) => `<tr><td>${esc(m.label)}<div style="${mono}">${esc(m.id)}</div></td><td class="n">${inr(price1(m))}${m.price_scales_with_size ? ' *' : ''}</td><td class="n">about ${inr(price1(m) * 100)}</td>${editCol ? `<td>${m.supports_reference_images ? 'Yes' : 'No'}</td>` : ''}</tr>`).join('')}</tbody></table></div>`
    + (list.some((m) => m.price_scales_with_size) ? '<p style="font-size:13px">* The price of this model changes with the image size.</p>' : '');
}
const imageCode = (id, prompt) => `<h2>Example</h2><pre tabindex="0">curl ${API}/images/generations \\
  -H "Authorization: Bearer yk_live_xxxxxxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '${esc(JSON.stringify({ model: id, prompt, size: '1024x1024' }))}'</pre>
<p>With the OpenAI Python SDK, set <span style="font-family:var(--fm)">base_url="${API}"</span> and call <span style="font-family:var(--fm)">client.images.generate(...)</span> with the same model id.</p>`;
const IMG_LIMITS = `<h2>Limits</h2><p>Up to 4 images per request. Each side can be 256 to 2048 pixels, up to about 2.4 megapixels in total (for example 2048×1152). Add <span style="font-family:var(--fm)">"response_format": "url"</span> for a hosted link that works for one hour, or keep the default base64 data.</p>`;

if (images.length) {
  const present = IMG_FAMILIES.map((f) => ({ ...f, list: images.filter((m) => f.match.test(m.id)) }));
  const cheapest = [...images].sort((a, b) => price1(a) - price1(b))[0];
  write({
    file: IMG_HUB, tryHref: 'playground.html#image',
    h1: 'AI image generation API in India: pay in ₹ with UPI',
    title: 'AI Image Generation API India: Prices in ₹, UPI | Yantra AI',
    desc: `${images.length} image models through one OpenAI-style API, from ${inr(price1(cheapest))} per 1024×1024 image. Pay with UPI, no dollar card.`,
    lead: `${images.length} image models behind one API key. The endpoint follows the OpenAI images API, and you pay per image in rupees, from ${inr(price1(cheapest))}.`,
    body: `<h2>Image models and prices</h2>${imageTable(images, false)}
<h2>By model family</h2><div class="alts">${present.filter((f) => f.list.length).map((f) => `<a class="alt" href="${f.file}"><span class="alt-n">${esc(f.name)}</span><span class="alt-p">from ${inr(Math.min(...f.list.map(price1)))} per image</span></a>`).join('')}</div>
${imageCode(cheapest.id, 'A diya on a rainy window, photo')}
${IMG_LIMITS}${PAY}`,
    faq: [['Which image models are available?', `${images.length} models at the last update, including ${present.filter((f) => f.list.length).map((f) => f.name).join(', ')}. The table above is built from the live catalogue.`], ['What is the cheapest way to generate images?', `${esc(cheapest.label)} at ${inr(price1(cheapest))} per 1024×1024 image was the lowest price at the last update.`], ['How am I charged for images?', 'Per image, in rupees, only when an image is returned. For some models the price also depends on the size.'], ...COMMON_FAQ],
    related: [[VID_HUB, 'Video generation API', 'Per second, in ₹'], ['docs.html', 'API documentation', 'Image and edit endpoints'], ['n8n-openai-india.html', 'Use it in n8n', 'Automate image posts']],
  });

  for (const f of present) {
    const others = present.filter((o) => o.file !== f.file && o.list.length).slice(0, 2).map((o) => [o.file, `${o.name} API`, `from ${inr(Math.min(...o.list.map(price1)))} per image`]);
    const related = [[IMG_HUB, 'All image models', 'Compare every price'], ...others];
    if (!f.list.length) {
      if (fs.existsSync(path.join(OUT, f.file))) write({ file: f.file, noindex: true, h1: `${f.name} API`, title: `${f.name} API | Yantra AI`, desc: `${f.name} is not available on Yantra AI right now.`, lead: `${esc(f.name)} is not available right now. See the <a href="${IMG_HUB}">image models you can use today</a>.`, body: '', related });
      continue;
    }
    const low = [...f.list].sort((a, b) => price1(a) - price1(b))[0];
    const edit = f.list.filter((m) => m.supports_reference_images);
    write({
      file: f.file, tryHref: 'playground.html#image', title: f.title,
      h1: `${f.name} API in India: pay in ₹ with UPI`,
      desc: `Use ${f.name} from ${f.maker} through an OpenAI-style API, from ${inr(price1(low))} per 1024×1024 image. Pay with UPI, no dollar card.`,
      lead: `${esc(f.about)} Here it costs from ${inr(price1(low))} per 1024×1024 image.`,
      body: `<h2>${esc(f.name)} price in rupees</h2>${imageTable(f.list, edit.length > 0)}
<h2>Good for</h2><ul class="l">${f.uses.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>
${imageCode(low.id, f.prompt)}
${edit.length ? `<p>For reference photos, send your picture to <span style="font-family:var(--fm)">/v1/images/edits</span>. Each reference photo adds a small charge. <a href="docs.html#image-edits">How to do it</a>.</p>` : ''}
${IMG_LIMITS}${PAY}`,
      faq: [[`How much does ${f.name} cost in India?`, `From ${inr(price1(low))} per 1024×1024 image at the last update, paid from a rupee wallet.`], [`Do I need an account with ${f.maker}?`, 'No. One Yantra API key is enough.'], ...COMMON_FAQ],
      related,
    });
  }
}

/* ═════════════ video ═════════════ */
const VID_FAMILIES = [
  { file: 'veo-3-1-api-india.html', name: 'Veo 3.1 Fast', match: /^google\/veo/, maker: 'Google',
    title: 'Veo 3.1 Fast API India: Price per Second in ₹',
    about: 'Veo 3.1 Fast is Google’s video model. It makes short clips with sound from a written description.',
    prompt: 'A chai seller pouring tea at a roadside stall at dawn, steam rising, street sounds',
    uses: ['Short ads and reels that need sound.', 'Scene tests before a real shoot.', 'Wide 16:9 or tall 9:16 clips for video platforms.'] },
  { file: 'wan-video-api-india.html', name: 'Wan 3.0 and HappyWan', match: /^wan-ai\//, maker: 'Alibaba',
    title: 'Wan 3.0 Video API India: Price per Second in ₹',
    about: 'Wan is Alibaba’s video model family. Wan 3.0 is the flagship, and HappyWan is a premium option. Both make clips with audio.',
    prompt: 'A kite festival over old city rooftops, camera rising slowly',
    uses: ['Square, wide or tall clips from the same prompt.', 'Story scenes where the sound should match the picture.', 'Comparing two Wan models on one idea.'] },
  { file: 'ltx-video-api-india.html', name: 'LTX Video', match: /^lightricks\//, maker: 'Lightricks',
    title: 'LTX 2.5 Video API India: Price per Second in ₹',
    about: 'LTX is the video model family from Lightricks. Fast versions keep the cost low for drafts, and Pro versions aim at higher quality.',
    prompt: 'Close-up of rain drops on a marigold, shallow focus',
    uses: ['Many low-cost drafts while you work on a prompt.', 'Social clips of 6, 8 or 10 seconds.', 'A Fast draft first, then a Pro render of the winner.'] },
  { file: 'grok-imagine-video-api-india.html', name: 'Grok Imagine Video', match: /^xai\/grok-imagine-video/, maker: 'xAI',
    title: 'Grok Imagine Video API India: Price per Second in ₹',
    about: 'Grok Imagine Video is xAI’s video model. It comes in a Lite version for drafts and higher tiers for quality.',
    prompt: 'A paper boat drifting down a rain-soaked street',
    uses: ['Testing ideas cheaply at 480p.', 'Clips of any whole number of seconds up to the limit.', 'Native 1080p on the top model.'] },
];

const rates = (m) => m.pricing_inr_per_second || {};
const lowRate = (m) => Math.min(...Object.values(rates(m)));
const clip = (m) => (m.durations && m.durations.length && !m.durations.includes(6) ? m.durations[0] : 6);
function videoTable(list) {
  const rows = [];
  for (const m of [...list].sort((a, b) => lowRate(a) - lowRate(b))) {
    for (const [res, r] of Object.entries(rates(m))) rows.push(`<tr><td>${esc(m.label)}<div style="${mono}">${esc(m.id)}</div></td><td class="n">${esc(res)}</td><td class="n">${inr(r)}</td><td class="n">about ${inr(r * clip(m))}${clip(m) !== 6 ? ` (${clip(m)} s)` : ''}</td></tr>`);
  }
  return `<div class="scroll" tabindex="0"><table><thead><tr><th>Model</th><th>Size</th><th>Per second</th><th>6-second clip</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`
    + (list.some((m) => m.input_fee) ? `<p style="font-size:13px">${list.every((m) => m.input_fee) ? 'These models add' : 'Grok models add'} a small fixed fee to each request.</p>` : '');
}
function videoChoices(list) {
  return `<div class="scroll" tabindex="0"><table><thead><tr><th>Model</th><th>Clip length</th><th>Shapes</th></tr></thead><tbody>${list.map((m) => `<tr><td>${esc(m.label)}</td><td>${m.durations ? esc(m.durations.join(', ')) + ' s' : '1 to ' + esc(m.max_seconds) + ' s'}</td><td>${esc((m.aspect_ratios || []).join(', '))}</td></tr>`).join('')}</tbody></table></div>`;
}
const videoCode = (m, prompt) => {
  const res = rates(m)['720p'] != null ? '720p' : Object.keys(rates(m))[0];
  return `<h2>Example</h2><p>Video takes a minute or more, so it has two steps: start the job, then check it until it is done.</p><pre tabindex="0">curl ${API}/videos \\
  -H "Authorization: Bearer yk_live_xxxxxxxxxxxx" \\
  -H "Content-Type: application/json" \\
  -d '${esc(JSON.stringify({ model: m.id, prompt, duration: clip(m), resolution: res, aspect_ratio: '16:9' }))}'

# use the id from the reply
curl ${API}/videos/VIDEO_ID \\
  -H "Authorization: Bearer yk_live_xxxxxxxxxxxx"</pre>
<p>When <span style="font-family:var(--fm)">status</span> is <span style="font-family:var(--fm)">completed</span>, the reply has a temporary <span style="font-family:var(--fm)">url</span>. Download the video soon. <a href="docs.html#video">Full video docs</a>.</p>`;
};
const VID_LIMITS = `<h2>Limits</h2><p>Each account can make 2 videos at a time. You are charged only when a video is finished.</p>`;

if (videos.length) {
  const present = VID_FAMILIES.map((f) => ({ ...f, list: videos.filter((m) => f.match.test(m.id)) }));
  const cheapest = [...videos].sort((a, b) => lowRate(a) - lowRate(b))[0];
  write({
    file: VID_HUB, tryHref: 'playground.html#video',
    h1: 'AI video generation API in India: pay per second in ₹',
    title: 'AI Video Generation API India: Price per Second in ₹',
    desc: `${videos.length} video models through one API, from ${inr(lowRate(cheapest))} per second. Pay with UPI, no dollar card, charged only for finished videos.`,
    lead: `${videos.length} video models behind one API key. You pay per second of finished video, in rupees, from ${inr(lowRate(cheapest))} a second.`,
    body: `<h2>Video models and prices</h2>${videoTable(videos)}
<h2>By model family</h2><div class="alts">${present.filter((f) => f.list.length).map((f) => `<a class="alt" href="${f.file}"><span class="alt-n">${esc(f.name)}</span><span class="alt-p">from ${inr(Math.min(...f.list.map(lowRate)))} per second</span></a>`).join('')}</div>
<h2>Lengths and shapes</h2>${videoChoices(videos)}
${videoCode(cheapest, 'A paper boat drifting down a rain-soaked street')}
${VID_LIMITS}${PAY}`,
    faq: [['How much does AI video cost in rupees?', `From ${inr(lowRate(cheapest))} per second at the last update, with ${esc(cheapest.label)}. Longer and sharper clips cost more.`], ['Am I charged if the video fails?', 'No. You are charged only when a finished video is ready.'], ...COMMON_FAQ],
    related: [[IMG_HUB, 'Image generation API', 'Per image, in ₹'], ['docs.html', 'API documentation', 'Video endpoints'], ['pay-for-ai-api-with-upi-india.html', 'Pay for AI APIs with UPI', 'How it works']],
  });

  for (const f of present) {
    const others = present.filter((o) => o.file !== f.file && o.list.length).slice(0, 2).map((o) => [o.file, `${o.name} API`, `from ${inr(Math.min(...o.list.map(lowRate)))} per second`]);
    const related = [[VID_HUB, 'All video models', 'Compare every price'], ...others];
    if (!f.list.length) {
      if (fs.existsSync(path.join(OUT, f.file))) write({ file: f.file, noindex: true, h1: `${f.name} API`, title: `${f.name} API | Yantra AI`, desc: `${f.name} is not available on Yantra AI right now.`, lead: `${esc(f.name)} is not available right now. See the <a href="${VID_HUB}">video models you can use today</a>.`, body: '', related });
      continue;
    }
    const low = [...f.list].sort((a, b) => lowRate(a) - lowRate(b))[0];
    write({
      file: f.file, tryHref: 'playground.html#video', title: f.title,
      h1: `${f.name} API in India: pay per second in ₹`,
      desc: `Use ${f.name} from ${f.maker} through an API, from ${inr(lowRate(low))} per second of video. Pay with UPI, no dollar card.`,
      lead: `${esc(f.about)} Here it costs from ${inr(lowRate(low))} per second of finished video.`,
      body: `<h2>${esc(f.name)} price in rupees</h2>${videoTable(f.list)}
<h2>Lengths and shapes</h2>${videoChoices(f.list)}
<h2>Good for</h2><ul class="l">${f.uses.map((u) => `<li>${esc(u)}</li>`).join('')}</ul>
${videoCode(low, f.prompt)}
${VID_LIMITS}${PAY}`,
      faq: [[`How much does ${f.name} cost in India?`, `From ${inr(lowRate(low))} per second at the last update. A ${clip(low)}-second clip at that rate is about ${inr(lowRate(low) * clip(low))}.`], [`Do I need an account with ${f.maker}?`, 'No. One Yantra API key is enough.'], ...COMMON_FAQ],
      related,
    });
  }
}

console.log('media pages:', written.length ? written.join(', ') : 'none (no media models in the catalogue)');
