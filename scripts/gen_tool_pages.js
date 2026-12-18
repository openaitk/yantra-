#!/usr/bin/env node
'use strict';
/**
 * Builds "use <tool> with Yantra" setup guides for tools that accept a custom OpenAI-compatible base URL.
 * Run: node scripts/gen_tool_pages.js     (writes one HTML file per tool into the repo root)
 * Same look as the other guides (CSS is copied from stable-diffusion-gpu-rental-india.html).
 * Setup steps follow each tool's documented "OpenAI-compatible" provider settings; the page tells readers
 * that menu names can change between versions.
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://apikeys.in';
const MODIFIED = '2026-12-14';
const BASE = 'https://api.aitklabs.in/v1';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const mono = (s) => `<span style="font-family:var(--fm)">${s}</span>`;

const KEY_STEPS = `<li>Create a Yantra account, add credit with UPI (minimum ₹10) and create an API key on the <a href="dashboard.html">dashboard</a>. The key starts with ${mono('yk_live_')}.</li>`;
const COMMON_TIPS = (tool) => `<h2>Tips</h2><ul class="l">
<li>Model ids look like ${mono('openai/gpt-5.5')} or ${mono('anthropic/claude-sonnet-5-5')}. The full list with rupee prices is on the <a href="models.html">models page</a>.</li>
<li>${mono('auto:cheap')} picks a low-cost model for you, which suits background steps in ${esc(tool)}.</li>
<li>Set a credit limit on the key you give ${esc(tool)} so a looping job cannot use up your balance.</li>
<li>If a model name is rejected, copy the id exactly as shown on the models page, including the part before the slash.</li>
</ul>`;

const TOOLS = [
  {
    file: 'dify-openai-india.html', name: 'Dify',
    title: 'Use Dify with GPT, Claude and Gemini from India (UPI) | Yantra AI',
    desc: 'Connect Dify to 500+ models with one Yantra key using the OpenAI-API-compatible provider. Pay in rupees with UPI. Step-by-step setup.',
    h1: 'Use Dify with GPT, Claude and Gemini from India',
    lead: 'Dify can use any OpenAI-compatible API through its OpenAI-API-compatible model provider. Add Yantra once and use GPT, Claude, Gemini and DeepSeek in your Dify apps, billed in rupees.',
    steps: `<ol class="l">${KEY_STEPS}
<li>In Dify open <b>Settings → Model Provider</b> and install the <b>OpenAI-API-compatible</b> provider if it is not already installed.</li>
<li>Choose <b>Add Model</b> on that provider.</li>
<li>Set <b>Model Type</b> to LLM and <b>Model Name</b> to a Yantra model id, for example ${mono('openai/gpt-5.5')}.</li>
<li>Paste your key into <b>API Key</b> and set <b>API endpoint URL</b> to ${mono(BASE)}.</li>
<li>Set the context size and max tokens to match the model, then save.</li>
<li>Pick the new model in your app or workflow. Repeat <b>Add Model</b> for every model id you want to use.</li>
</ol>`,
    extra: `<h2>Embeddings</h2><p>For knowledge bases, add a second model of type <b>Text Embedding</b> with an embedding model id from the <a href="models.html">models page</a> and the same endpoint and key.</p>`,
    faq: [
      ['Does Dify work with Yantra?', 'Yes. Dify\'s OpenAI-API-compatible provider accepts a custom endpoint URL and key, which is all Yantra needs.'],
      ['What endpoint URL should I enter in Dify?', `${BASE}`],
      ['Do I add every model by hand?', 'In the OpenAI-API-compatible provider you add each model id you want to use. Copy the ids from the models page.'],
      ['How do I pay for it?', 'You top up a prepaid wallet in rupees with UPI from ₹10 and pay per token. No international card is needed.'],
    ],
  },
  {
    file: 'flowise-openai-india.html', name: 'Flowise',
    title: 'Use Flowise with GPT, Claude and Gemini from India (UPI) | Yantra AI',
    desc: 'Point the Flowise ChatOpenAI node at Yantra with a custom BasePath and use 500+ models with one key. Pay in rupees with UPI.',
    h1: 'Use Flowise with GPT, Claude and Gemini from India',
    lead: 'The Flowise ChatOpenAI node lets you change the base path, so it can talk to any OpenAI-compatible API. Set it to Yantra and run GPT, Claude, Gemini or DeepSeek in your flows, billed in rupees.',
    steps: `<ol class="l">${KEY_STEPS}
<li>In Flowise create a credential of type <b>OpenAI API</b> and paste your Yantra key.</li>
<li>Add a <b>ChatOpenAI</b> node to your chatflow and select that credential.</li>
<li>Type a Yantra model id into <b>Model Name</b>, for example ${mono('openai/gpt-5.5')}.</li>
<li>Open <b>Additional Parameters</b> and set <b>BasePath</b> to ${mono(BASE)}.</li>
<li>Connect the node to your chain or agent and run the flow.</li>
</ol>`,
    extra: `<h2>If the model name is not accepted</h2><p>Some Flowise versions show a drop-down of OpenAI model names. Use the <b>ChatOpenAI Custom</b> node, or the custom model name field, when you need an id that is not in the list.</p>`,
    faq: [
      ['Does Flowise work with Yantra?', 'Yes. The ChatOpenAI node has a BasePath setting, so it works with any OpenAI-compatible API.'],
      ['What BasePath should I use?', `${BASE}`],
      ['Can I use Claude or Gemini in Flowise through Yantra?', 'Yes. Enter the Yantra model id, such as anthropic/claude-sonnet-5-5, in the ChatOpenAI node. Yantra translates the request.'],
      ['How do I pay for it?', 'You top up a prepaid wallet in rupees with UPI from ₹10 and pay per token.'],
    ],
  },
  {
    file: 'librechat-openai-india.html', name: 'LibreChat',
    title: 'Use LibreChat with GPT, Claude and Gemini from India (UPI) | Yantra AI',
    desc: 'Add Yantra as a custom endpoint in LibreChat with librechat.yaml and chat with 500+ models using one key. Pay in rupees with UPI.',
    h1: 'Use LibreChat with GPT, Claude and Gemini from India',
    lead: 'LibreChat supports custom OpenAI-compatible endpoints in its librechat.yaml file. Add Yantra there and chat with GPT, Claude, Gemini and DeepSeek from one interface, billed in rupees.',
    steps: `<ol class="l">${KEY_STEPS}
<li>Add the key to the ${mono('.env')} file next to your LibreChat install: ${mono('YANTRA_API_KEY=yk_live_xxxxxxxx')}</li>
<li>Add this to ${mono('librechat.yaml')} under <b>endpoints</b>:</li>
</ol>
<pre tabindex="0">endpoints:
  custom:
    - name: "Yantra"
      apiKey: "\${YANTRA_API_KEY}"
      baseURL: "${BASE}"
      models:
        default: ["openai/gpt-5.5", "anthropic/claude-sonnet-5-5"]
        fetch: true
      titleConvo: true
      titleModel: "auto:cheap"
      modelDisplayLabel: "Yantra"</pre>
<ol class="l" start="4"><li>Restart LibreChat (for Docker, restart the api container). The Yantra endpoint appears in the endpoint menu.</li></ol>`,
    extra: `<h2>Notes</h2><ul class="l"><li>${mono('fetch: true')} asks Yantra for the model list, so new models appear without editing the file. Keep a short ${mono('default')} list as a fallback.</li><li>${mono('titleModel: "auto:cheap"')} uses a low-cost model to name conversations.</li></ul>`,
    faq: [
      ['Does LibreChat work with Yantra?', 'Yes. LibreChat supports custom OpenAI-compatible endpoints through librechat.yaml.'],
      ['Where does the API key go?', 'In the .env file as YANTRA_API_KEY, referenced from librechat.yaml as ${YANTRA_API_KEY}, so it is not written into the config file.'],
      ['Will new models show up automatically?', 'With fetch: true, LibreChat asks the endpoint for its model list, so models appear without editing the file.'],
      ['How do I pay for it?', 'You top up a prepaid wallet in rupees with UPI from ₹10 and pay per token.'],
    ],
  },
  {
    file: 'litellm-openai-india.html', name: 'LiteLLM',
    title: 'Use LiteLLM with Yantra for GPT, Claude and Gemini (India) | Yantra AI',
    desc: 'Route LiteLLM through Yantra with api_base and one key. Use it as an SDK or proxy and pay in rupees with UPI for 500+ models.',
    h1: 'Use LiteLLM with Yantra from India',
    lead: 'LiteLLM can call any OpenAI-compatible API by setting an api_base. Point it at Yantra to use one rupee-billed key for GPT, Claude, Gemini and DeepSeek in your SDK code or your LiteLLM proxy.',
    steps: `<ol class="l">${KEY_STEPS}
<li>Set the key as an environment variable: ${mono('export YANTRA_API_KEY=yk_live_xxxxxxxx')}</li>
<li>Call it from Python. Use LiteLLM's ${mono('openai/')} prefix, then the Yantra model id:</li>
</ol>
<pre tabindex="0">import os
from litellm import completion

resp = completion(
    model="openai/openai/gpt-5.5",   # "openai/" tells LiteLLM the API style, the rest is the Yantra model id
    api_base="${BASE}",
    api_key=os.environ["YANTRA_API_KEY"],
    messages=[{"role": "user", "content": "Hello"}],
)
print(resp.choices[0].message.content)</pre>
<ol class="l" start="4"><li>For the LiteLLM proxy, add the same values to ${mono('config.yaml')}:</li></ol>
<pre tabindex="0">model_list:
  - model_name: gpt-yantra
    litellm_params:
      model: openai/openai/gpt-5.5
      api_base: ${BASE}
      api_key: os.environ/YANTRA_API_KEY</pre>`,
    extra: `<h2>Why the model id has two prefixes</h2><p>The first ${mono('openai/')} is LiteLLM's way of saying "talk to this API using the OpenAI format". What follows is the model id on Yantra, which itself starts with the lab name, such as ${mono('openai/gpt-5.5')} or ${mono('anthropic/claude-sonnet-5-5')}.</p>`,
    faq: [
      ['How do I use LiteLLM with a custom OpenAI-compatible API?', 'Use the openai/ prefix on the model name and set api_base and api_key. The steps and code are on this page.'],
      ['What api_base do I use for Yantra?', `${BASE}`],
      ['Why does the model name start with openai/ twice?', 'The first openai/ is LiteLLM\'s provider prefix. The rest is the Yantra model id, which includes the lab name.'],
      ['Can I use it with the LiteLLM proxy?', 'Yes. Put the same model, api_base and api_key values in the proxy config.yaml.'],
    ],
  },
  {
    file: 'anythingllm-openai-india.html', name: 'AnythingLLM',
    title: 'Use AnythingLLM with GPT, Claude and Gemini from India | Yantra AI',
    desc: 'Connect AnythingLLM to 500+ models with Yantra using the Generic OpenAI provider. Pay in rupees with UPI. Step-by-step setup.',
    h1: 'Use AnythingLLM with GPT, Claude and Gemini from India',
    lead: 'AnythingLLM has a Generic OpenAI provider that accepts any OpenAI-compatible endpoint. Add Yantra and chat with your documents using GPT, Claude, Gemini or DeepSeek, billed in rupees.',
    steps: `<ol class="l">${KEY_STEPS}
<li>In AnythingLLM open <b>Settings → LLM Preference</b> and choose <b>Generic OpenAI</b> as the provider.</li>
<li>Set <b>Base URL</b> to ${mono(BASE)}.</li>
<li>Paste your key into <b>API Key</b>.</li>
<li>Type a Yantra model id into <b>Chat Model Name</b>, for example ${mono('openai/gpt-5.5')}.</li>
<li>Set <b>Token context window</b> and <b>Max tokens</b> to match the model, then save.</li>
</ol>`,
    extra: `<h2>Embeddings</h2><p>AnythingLLM can also use the same endpoint for embeddings. Under <b>Embedding Preference</b> choose the Generic OpenAI option and enter the same base URL, your key and an embedding model id from the <a href="models.html">models page</a>.</p>`,
    faq: [
      ['Does AnythingLLM work with Yantra?', 'Yes. The Generic OpenAI provider accepts a custom base URL and key.'],
      ['What base URL do I enter?', `${BASE}`],
      ['Where do I find the model name?', 'On the models page. Copy the id exactly, including the lab name before the slash.'],
      ['How do I pay for it?', 'You top up a prepaid wallet in rupees with UPI from ₹10 and pay per token.'],
    ],
  },
  {
    file: 'crewai-openai-india.html', name: 'CrewAI',
    title: 'Use CrewAI with GPT, Claude and Gemini from India (UPI) | Yantra AI',
    desc: 'Run CrewAI agents on 500+ models through Yantra with a custom base_url and one key. Pay in rupees with UPI. Python example included.',
    h1: 'Use CrewAI with GPT, Claude and Gemini from India',
    lead: 'CrewAI lets you give each agent an LLM with a custom base URL. Point it at Yantra and run your agents on GPT, Claude, Gemini or DeepSeek with one rupee-billed key.',
    steps: `<ol class="l">${KEY_STEPS}
<li>Set the key: ${mono('export YANTRA_API_KEY=yk_live_xxxxxxxx')}</li>
<li>Create an LLM that points at Yantra and give it to your agents:</li>
</ol>
<pre tabindex="0">import os
from crewai import Agent, LLM

llm = LLM(
    model="openai/openai/gpt-5.5",   # "openai/" selects the OpenAI-style API, the rest is the Yantra model id
    base_url="${BASE}",
    api_key=os.environ["YANTRA_API_KEY"],
)

researcher = Agent(
    role="Researcher",
    goal="Find and summarise facts",
    backstory="Careful and concise.",
    llm=llm,
)</pre>`,
    extra: `<h2>Save money with a cheaper model for simple agents</h2><p>Give planning agents a stronger model and simple extraction agents ${mono('auto:cheap')}. Create one ${mono('LLM')} object for each and assign them per agent.</p>`,
    faq: [
      ['Does CrewAI work with Yantra?', 'Yes. CrewAI\'s LLM class takes a base_url and api_key, so any OpenAI-compatible API works.'],
      ['What base_url do I use?', `${BASE}`],
      ['Why does the model start with openai/ twice?', 'CrewAI uses LiteLLM, whose first openai/ means "OpenAI-style API". The rest is the Yantra model id.'],
      ['How do I pay for it?', 'You top up a prepaid wallet in rupees with UPI from ₹10 and pay per token.'],
    ],
  },
  {
    file: 'llamaindex-openai-india.html', name: 'LlamaIndex',
    title: 'Use LlamaIndex with GPT, Claude and Gemini from India | Yantra AI',
    desc: 'Use LlamaIndex with Yantra through OpenAILike and a custom api_base. One key for 500+ models, billed in rupees with UPI. Code example.',
    h1: 'Use LlamaIndex with GPT, Claude and Gemini from India',
    lead: 'LlamaIndex\'s OpenAILike class works with any OpenAI-compatible API. Point it at Yantra to build RAG apps on GPT, Claude, Gemini or DeepSeek with one key and rupee billing.',
    steps: `<ol class="l">${KEY_STEPS}
<li>Install the package: ${mono('pip install llama-index llama-index-llms-openai-like')}</li>
<li>Set the key: ${mono('export YANTRA_API_KEY=yk_live_xxxxxxxx')}</li>
<li>Create the LLM and use it:</li>
</ol>
<pre tabindex="0">import os
from llama_index.llms.openai_like import OpenAILike

llm = OpenAILike(
    model="openai/gpt-5.5",
    api_base="${BASE}",
    api_key=os.environ["YANTRA_API_KEY"],
    is_chat_model=True,
)
print(llm.complete("Say hello in one line."))</pre>
<ol class="l" start="4"><li>To use it everywhere in your app, set it as the default: ${mono('from llama_index.core import Settings')} then ${mono('Settings.llm = llm')}.</li></ol>`,
    extra: `<h2>Embeddings</h2><p>For embeddings, use ${mono('OpenAIEmbedding')} with ${mono('api_base')} set to the same URL, your key and an embedding model id from the <a href="models.html">models page</a>. LlamaIndex may check the model name against OpenAI's list, so if it complains, use a LlamaIndex embedding class that accepts any model name, or call the embeddings endpoint directly.</p>`,
    faq: [
      ['How do I use LlamaIndex with a custom OpenAI-compatible API?', 'Use the OpenAILike class with api_base, api_key and is_chat_model=True. The code is on this page.'],
      ['What api_base do I use?', `${BASE}`],
      ['Do I need the llama-index-llms-openai-like package?', 'Yes. OpenAILike is in that separate package, installed with pip install llama-index-llms-openai-like.'],
      ['How do I pay for it?', 'You top up a prepaid wallet in rupees with UPI from ₹10 and pay per token.'],
    ],
  },
];

const LINKS = [
  ['n8n-openai-india.html', 'n8n', 'Workflow automation'],
  ['open-webui-india.html', 'Open WebUI', 'Self-hosted chat'],
  ['langchain-openai-india.html', 'LangChain', 'Python and JS framework'],
  ['cursor-india.html', 'Cursor', 'AI code editor'],
  ['cline-india.html', 'Cline', 'VS Code agent'],
  ['openai-api-india.html', 'OpenAI API in India', 'Use GPT with UPI'],
];

const CSS = fs.readFileSync(path.join(ROOT, 'stable-diffusion-gpu-rental-india.html'), 'utf8').match(/<style>[\s\S]*?<\/style>/)[0];
const NOTE = `<p style="font-size:12.5px;color:var(--text3);margin-top:22px">Menu names can differ between versions of the tool. Yantra AI is an independent gateway and is not affiliated with or endorsed by the tools or model providers named on this page. Product names are used only to describe compatibility.</p>`;

function render(t) {
  const url = `${SITE}/${t.file}`;
  const others = LINKS.filter(([f]) => f !== t.file);
  const rel = [...TOOLS.filter((x) => x.file !== t.file).slice(0, 2).map((x) => [x.file, x.name, 'Setup guide']), ...others.slice(0, 4)]
    .map(([f, n, d]) => `<a class="alt" href="${f}"><span class="alt-n">${esc(n)}</span><span class="alt-p">${esc(d)}</span></a>`).join('');
  const ld = [
    { '@context': 'https://schema.org', '@type': 'TechArticle', headline: t.h1, description: t.desc, url, dateModified: MODIFIED, datePublished: MODIFIED, inLanguage: 'en-IN', author: { '@type': 'Organization', name: 'Yantra AI', url: SITE + '/' }, publisher: { '@type': 'Organization', name: 'Yantra AI', url: SITE + '/' } },
    { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: t.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) },
    { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: 'Guides', item: SITE + '/guides.html' },
      { '@type': 'ListItem', position: 3, name: t.name, item: url }] },
  ].map((o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 1)}\n</script>`).join('\n');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(`Use ${t.name} with GPT, Claude, Gemini in India | Yantra AI`)}</title>
<meta name="description" content="${esc(t.desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Yantra AI">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(t.h1)}">
<meta property="og:description" content="${esc(t.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/og-image.png?v=2">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(t.h1)}">
<meta name="twitter:description" content="${esc(t.desc)}">
<meta name="twitter:image" content="${SITE}/assets/og-image.png?v=2">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=Instrument+Sans:wght@400;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
${ld}
${CSS}
<script src="/assets/yk.js" defer></script>
</head>
<body>
<div class="top"><div class="wrap">
  <a class="brand" href="index.html"><span class="mark">य</span><span class="bn">Yantra <span>AI</span></span></a>
</div></div>
<main><div class="wrap">
  <div class="crumb"><a href="index.html">Home</a> › <a href="guides.html">Guides</a> › ${esc(t.name)}</div>
  <h1>${esc(t.h1)}</h1>
  <p class="lead">${esc(t.lead)}</p>
  <a class="cta" href="dashboard.html">Get your API key →</a>
  <h2>Setup</h2>
  <div class="box"><p>Base URL: ${mono(BASE)}<br>Key: your Yantra key, starting with ${mono('yk_live_')}<br>Model: any id from the <a href="models.html">models page</a></p></div>
  ${t.steps}
  ${t.extra}
  ${COMMON_TIPS(t.name)}
  <h2>How it works</h2>
  <p>You top up a balance in rupees with UPI (minimum ₹10) and get one API key. ${esc(t.name)} calls Yantra the way it calls OpenAI: the same request and response shape. You pay per token from your balance, with no subscription and no monthly fee. See <a href="llm-api-pricing-india.html">current prices in ₹</a>.</p>
  <h2>Frequently asked questions</h2>
  ${t.faq.map(([q, a]) => `<h3 class="q">${esc(q)}</h3><p>${esc(a)}</p>`).join('\n  ')}
  <h2>Keep reading</h2>
  <div class="alts">${rel}</div>
  <a class="cta" href="dashboard.html">Get your API key →</a>
  ${NOTE}
</div></main>
<footer><div class="wrap">
  <a href="index.html">Home</a> · <a href="models.html">Models</a> · <a href="guides.html">Guides</a> · <a href="faq.html">FAQ</a> · <a href="about.html">About</a> · <a href="docs.html">Docs</a> · <a href="status.html">Status</a> · <a href="legal/terms.html">Terms</a> · <a href="legal/privacy.html">Privacy</a>
  <div style="margin-top:9px">© 2026 Yantra AI · Kolhapur, Maharashtra, India</div>
</div></footer>
</body>
</html>
`;
}

for (const t of TOOLS) {
  fs.writeFileSync(path.join(ROOT, t.file), render(t));
  console.log('wrote', t.file, 'title', t.title.length, 'desc', t.desc.length);
}
module.exports = { TOOLS };
