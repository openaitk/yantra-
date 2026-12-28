'use strict';
// Lets the page generators run without the backend code: it rebuilds the
// "registry" they expect from scripts/catalog.json (downloaded from the live gateway).
const fs = require('fs');
const path = require('path');
const cat = JSON.parse(fs.readFileSync(path.join(__dirname, 'catalog.json'), 'utf8'));
const isCurated = (m) => m.curated === true || (m.curated === undefined && !(m.tags || []).includes('community') && !!m.baseInr);
// Descriptions that quote dollar prices (or a claim that stopped being true), reworded for the site.
const BLURBS = {
  "openai/gpt-6.2-sol": "Newest Sol, at the same price as 6.1.",
  "openai/gpt-6.3-astra": "OpenAI's newest flagship, at the same price as 6.2 Astra.",
  "openai/gpt-6.2-astra": "OpenAI's top model, priced 20% below GPT-6 Astra.",
  "openai/gpt-6.1-sol": "Near-Astra intelligence at a fifth of the price.",
  "openai/gpt-6-luna": "The cheapest GPT-6.",
  "anthropic/claude-opus-5-5": "Opus with 1M context at flat pricing. Claude Opus 5.6 is the newer release.",
  "anthropic/claude-haiku-5-5": "Newest Haiku, very fast, for prompts up to 100K tokens.",
  "google/gemini-4-neon": "Google's newest flagship.",
  "google/gemini-4-hydrogen": "Fast tier with 1M context.",
  "openai/gpt-4o-mini": "Low-cost multimodal model — great default.",
};
const MODELS = {};
for (const m of cat.models) {
  if (!isCurated(m) || !m.inr) continue;
  MODELS[m.id] = { ...m, tags: m.tags || m.capabilities || [], blurb: BLURBS[m.id] || m.blurb || m.description || '', author: m.author || (m.openWeight ? m.id.split('/')[0] : undefined) };
}
const PROVIDERS = {};
for (const p of cat.providers) PROVIDERS[p.id] = { label: p.label, glyph: p.glyph };
const getModel = (id) => MODELS[id] || null;
module.exports = { MODELS, PROVIDERS, getModel };
