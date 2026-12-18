#!/usr/bin/env node
'use strict';
/**
 * Builds the GPU-compute guide pages (one HTML file each, same look as the other guides).
 * Run:  node scripts/gen_gpu_pages.js
 *
 * Content rules: no live prices are printed here (the live list needs a login). Only hardware facts and
 * rules of thumb, plus the one dated "about ₹6/hr" budget line that gpu-compute-india.html already carries.
 */
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const SITE = 'https://apikeys.in';
const MODIFIED = '2026-12-13';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const plain = (s) => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>');

const SAFETY = `<div class="box"><p><b>Read this before you store anything private.</b> These machines are hosted by independent data-center and community operators in many countries. Treat them like any shared cloud machine: do not put passwords, customer data or private keys on them. Copy your results to your own computer before you end the machine, because the disk is erased when you do.</p></div>`;
const NOTE = `<p style="font-size:12.5px;color:var(--text3);margin-top:22px">Yantra AI is an independent service and is not affiliated with or endorsed by NVIDIA. GPU names are used only to describe the hardware you can rent.</p>`;

const LINKS = {
  hub: ['gpu-compute-india.html', 'Rent a GPU in India', 'Pay by the minute with UPI'],
  r4090: ['rent-rtx-4090-india.html', 'Rent an RTX 4090', '24 GB, the all-rounder'],
  r5090: ['rent-rtx-5090-india.html', 'Rent an RTX 5090', '32 GB, newest consumer card'],
  train: ['h100-a100-gpu-rental-india.html', 'H100 and A100 rental', 'Big-memory training GPUs'],
  ft: ['gpu-for-llm-fine-tuning-india.html', 'GPU for LLM fine-tuning', 'How much VRAM you need'],
  llm: ['run-llama-on-rented-gpu-india.html', 'Run open LLMs on a rented GPU', 'Ollama and vLLM, step by step'],
  buy: ['gpu-rent-vs-buy-india.html', 'Rent vs buy a GPU', 'Break-even calculator'],
  sd: ['stable-diffusion-gpu-rental-india.html', 'Stable Diffusion and ComfyUI', 'Image generation guide'],
  stu: ['gpu-for-students-india.html', 'GPU for students', 'Projects and hackathons'],
  api: ['llm-api-pricing-india.html', 'LLM API prices in ₹', 'If you only need a model, not a GPU'],
};

const START = `<ol class="l" style="margin:0 0 14px 20px;color:var(--text2)">
<li>Create a Yantra account and top up with UPI. To start a machine your wallet must cover 2 hours of its price, so check the hourly price first and top up a little above it.</li>
<li>Open <a href="compute.html">GPU compute</a>, choose where you want the machine (all regions, Asia, or India only), pick a machine and a disk size.</li>
<li>Paste your public SSH key (the line that starts with <code>ssh-ed25519</code>). Never paste a private key.</li>
<li>Press Rent. The machine usually takes a few minutes to start. The page then shows your SSH command.</li>
<li>Press <b>End machine</b> when you are done. Billing stops and the disk is erased.</li>
</ol>`;

const BILLING = `<ul class="l">
<li><b>Per minute, in rupees.</b> The hourly price you see is the price you pay, and it is shown before you rent.</li>
<li><b>The clock starts when your machine is running</b>, not while it loads. If a machine never starts, you are not charged.</li>
<li><b>15-minute minimum.</b> Every machine that starts is billed for at least 15 minutes.</li>
<li><b>Prepaid wallet.</b> If your balance runs low, the machine is stopped automatically, so you never owe money.</li>
<li><b>Limits:</b> one machine per account at a time, up to 100 GB of disk, and a machine is ended after 72 hours.</li>
</ul>`;

const PAGES = [];

/* ───────────────────────── RTX 4090 ───────────────────────── */
PAGES.push({
  file: 'rent-rtx-4090-india.html',
  title: 'Rent RTX 4090 in India by the Minute (UPI) | Yantra AI',
  desc: 'Rent an NVIDIA RTX 4090 (24 GB) in India or Asia. Pay by the minute in rupees with UPI, work over SSH. Good for Stable Diffusion, Flux and LLM fine-tuning.',
  h1: 'Rent an RTX 4090 in India',
  crumb: 'RTX 4090',
  lead: 'The RTX 4090 has 24 GB of memory and is still the most popular card for hobby and startup AI work. Rent one by the minute, pay in rupees with UPI and connect over SSH.',
  kpis: [['VRAM', '24 GB GDDR6X'], ['Memory speed', '~1 TB/s'], ['Billing', 'per minute'], ['Pay with', 'UPI']],
  related: ['r5090', 'ft', 'llm', 'buy', 'sd', 'hub'],
  body: `
<h2>What the RTX 4090 is good for</h2>
<p>The 4090 has 16,384 CUDA cores and 24 GB of GDDR6X memory. For most single-machine AI work, memory size decides what you can run, and 24 GB is enough for a lot:</p>
<ul class="l">
<li><b>Image generation:</b> SDXL, Flux and ComfyUI workflows with upscalers and ControlNet fit comfortably. See the <a href="stable-diffusion-gpu-rental-india.html">Stable Diffusion setup guide</a>.</li>
<li><b>Fine-tuning:</b> QLoRA on 7B to 14B models, and LoRA on smaller ones. See <a href="gpu-for-llm-fine-tuning-india.html">how much VRAM fine-tuning needs</a>.</li>
<li><b>Running open LLMs:</b> an 8B model in 16-bit, or models up to roughly 30B when quantised to 4-bit. See <a href="run-llama-on-rented-gpu-india.html">running open LLMs on a rented GPU</a>.</li>
<li><b>Rendering and video:</b> CUDA renderers and hardware video encoding.</li>
</ul>
<h2>What it is not for</h2>
<p>A single 4090 cannot hold a 70B model in 16-bit (that needs well over 100 GB), and it has no high-speed link to other cards, so multi-GPU training across 4090s is slower than on data-center cards. For big training jobs look at <a href="h100-a100-gpu-rental-india.html">A100 and H100 machines</a>.</p>
<h2>How to find a 4090 on Yantra</h2>
<p>Open <a href="compute.html">GPU compute</a> and look for the RTX 4090 group in the list. Use the location filter to show machines in India only, in Asia (India, Vietnam, Indonesia, Taiwan, Thailand, Japan, South Korea, Malaysia), or everywhere. Machines are hosted by independent operators, so which locations have a 4090 free changes through the day. Some listings are multi-GPU machines, and the price shown is always the price for the whole machine.</p>
<p>Prices move with supply, so this page does not quote one. The exact hourly price, in rupees, is shown before you rent.</p>
<h2>How billing works</h2>
${BILLING}
${SAFETY}
<h2>How to start</h2>
${START}
<h2>Frequently asked questions</h2>`,
  faq: [
    ['How much VRAM does the RTX 4090 have?', '24 GB of GDDR6X. That is enough for SDXL and Flux image workflows, QLoRA fine-tuning of 7B to 14B models, and running quantised models up to roughly 30B.'],
    ['Can I rent an RTX 4090 in India?', 'Yes, when a host in India has one free. Use the India-only location filter on the GPU compute page to see every machine in India. If none is free, the Asia filter shows machines in nearby countries and the All filter shows everything.'],
    ['How much does it cost to rent an RTX 4090 per hour?', 'The price depends on the host and changes with supply, so it is not fixed. The exact hourly price in rupees is shown before you rent, and you are billed by the minute with a 15-minute minimum.'],
    ['Is an RTX 4090 enough to fine-tune a 7B model?', 'Yes. QLoRA fine-tuning of a 7B or 8B model fits in 24 GB with room to spare, and 13B to 14B models fit with a modest batch size and sequence length.'],
    ['Can I pay with UPI?', 'Yes. You top up your wallet with UPI and the machine is billed from that wallet in rupees. No international card is needed.'],
  ],
});

/* ───────────────────────── RTX 5090 ───────────────────────── */
PAGES.push({
  file: 'rent-rtx-5090-india.html',
  title: 'Rent RTX 5090 in India by the Minute (UPI) | Yantra AI',
  desc: 'Rent an NVIDIA RTX 5090 (32 GB) in India or Asia when hosts list one. Pay by the minute in rupees with UPI. Setup notes for Blackwell GPUs included.',
  h1: 'Rent an RTX 5090 in India',
  crumb: 'RTX 5090',
  lead: 'The RTX 5090 is NVIDIA\'s newest top consumer card, with 32 GB of memory. Rent one by the minute, pay in rupees with UPI and connect over SSH.',
  kpis: [['VRAM', '32 GB GDDR7'], ['Memory speed', '~1.8 TB/s'], ['Billing', 'per minute'], ['Pay with', 'UPI']],
  related: ['r4090', 'ft', 'llm', 'train', 'buy', 'hub'],
  body: `
<h2>Why the RTX 5090</h2>
<p>The 5090 uses NVIDIA's Blackwell design, with 21,760 CUDA cores and 32 GB of GDDR7 memory. Compared with the RTX 4090 it has 8 GB more memory and roughly 1.8 times the memory bandwidth, which matters for large language models because generation speed is mostly limited by how fast weights can be read.</p>
<ul class="l">
<li><b>More room:</b> 32 GB lets you run a 32B model in 4-bit, fine-tune 14B models with QLoRA at longer sequence lengths, and use bigger image and video model workflows.</li>
<li><b>Faster inference:</b> higher memory bandwidth means more tokens per second on the same model.</li>
<li><b>Same limits as other single cards:</b> a 70B model in 16-bit still needs far more than 32 GB. See the <a href="gpu-for-llm-fine-tuning-india.html">VRAM guide</a>.</li>
</ul>
<h2>Software notes for Blackwell cards</h2>
<p>RTX 50-series cards need a recent CUDA toolkit and a PyTorch build that supports them. When you pick an image, choose a recent CUDA 12.8 or newer image, and install a current PyTorch release. Older images and old wheel versions may fail with a message saying the GPU architecture is not supported. Check with:</p>
<pre tabindex="0">nvidia-smi
python -c "import torch; print(torch.__version__, torch.cuda.is_available(), torch.cuda.get_device_name(0))"</pre>
<p>If <code>is_available()</code> prints <code>False</code> or you see an architecture error, install a newer PyTorch build for your CUDA version from the PyTorch website.</p>
<h2>Availability</h2>
<p>RTX 5090 machines are new and hosts list them in small numbers, so there may be hours when none is free. Open <a href="compute.html">GPU compute</a> and use the location filter to see machines in India only, in Asia, or everywhere. Some listings are multi-GPU machines, and the price shown is always for the whole machine. If no 5090 is free, the <a href="rent-rtx-4090-india.html">RTX 4090</a> is the closest alternative.</p>
<p>This page does not quote a price because it changes with supply. The exact hourly price in rupees is shown before you rent.</p>
<h2>How billing works</h2>
${BILLING}
${SAFETY}
<h2>How to start</h2>
${START}
<h2>Frequently asked questions</h2>`,
  faq: [
    ['How much VRAM does the RTX 5090 have?', '32 GB of GDDR7, which is 8 GB more than the RTX 4090.'],
    ['Can I rent an RTX 5090 in India?', 'Sometimes. RTX 5090 machines are new and are listed by hosts in small numbers, so availability changes through the day. Use the India-only and Asia location filters on the GPU compute page to see what is free.'],
    ['Do I need a special CUDA or PyTorch version?', 'Yes. RTX 50-series cards need CUDA 12.8 or newer and a PyTorch build with support for them. Pick a recent image and install a current PyTorch release.'],
    ['Is the RTX 5090 better than the RTX 4090 for AI?', 'It has more memory (32 GB against 24 GB) and faster memory, so it runs larger models and generates tokens faster. Whether it is worth its hourly price depends on whether your work needs that extra memory.'],
    ['How is the RTX 5090 billed?', 'By the minute in rupees from your prepaid wallet, with a 15-minute minimum. The hourly price is shown before you rent.'],
  ],
});

/* ───────────────────────── H100 / A100 ───────────────────────── */
PAGES.push({
  file: 'h100-a100-gpu-rental-india.html',
  title: 'H100 and A100 GPU Rental in India (₹, UPI) | Yantra AI',
  desc: 'Rent A100, H100, H200 and other big-memory training GPUs when hosts list them. Pay by the minute in rupees with UPI. Single and multi-GPU machines.',
  h1: 'A100 and H100 GPU rental in India',
  crumb: 'H100 and A100',
  lead: 'For training and running large models you need memory that consumer cards do not have. Big-memory data-center GPUs appear on Yantra when hosts list them, and you pay by the minute in rupees with UPI.',
  kpis: [['VRAM', '40 to 141 GB'], ['Machines', '1 to 8 GPUs'], ['Billing', 'per minute'], ['Pay with', 'UPI']],
  related: ['ft', 'llm', 'r5090', 'buy', 'stu', 'hub'],
  body: `
<h2>The training-class GPUs</h2>
<table><tr><th>GPU</th><th>Memory</th><th>Good for</th></tr>
<tr><td>A100</td><td>40 GB or 80 GB</td><td>Training and fine-tuning up to mid-size models, serving large models</td></tr>
<tr><td>RTX A6000 / L40S / RTX 6000 Ada</td><td>48 GB</td><td>Single-card work that outgrows 24 GB, such as QLoRA on 32B models</td></tr>
<tr><td>H100</td><td>80 GB</td><td>Faster training and inference than A100 for the same memory</td></tr>
<tr><td>H200</td><td>141 GB</td><td>Large models on fewer GPUs, long contexts</td></tr>
<tr><td>Newer data-center cards (such as B200 and B300)</td><td>more still</td><td>Frontier-scale training, when a host lists them</td></tr></table>
<p class="note">Memory sizes are the common configurations. A host may list a different variant, and the listing shows the exact model.</p>
<h2>Single GPU or several</h2>
<p>Some machines have several GPUs, for example 4× or 8×. On Yantra the price shown for a listing is for the whole machine, and the listing also shows the price per GPU so you can compare it with single-GPU machines. Data-center GPUs are normally linked with a fast interconnect (NVLink on SXM models), which is what makes multi-GPU training efficient. Consumer cards are not linked this way.</p>
<h2>What to expect</h2>
<ul class="l">
<li><b>Availability changes.</b> Data-center GPUs are listed by independent hosts, so some hours show several machines and some show none. Check <a href="compute.html">GPU compute</a> and use the India-only, Asia or All filter.</li>
<li><b>Prices are shown before you rent.</b> They are in rupees, per hour, for the whole machine, and they move with supply. This page does not quote one.</li>
<li><b>Machines are ended after 72 hours</b> and the disk is erased when a machine ends. Save checkpoints to your own computer or storage regularly. For long runs, write checkpoints often and use <code>tmux</code> so a dropped connection does not stop the job.</li>
<li><b>Do you need it?</b> If you only want to use a model, calling it by API is usually cheaper than renting a GPU. See <a href="llm-api-pricing-india.html">LLM API prices in ₹</a>.</li>
</ul>
<h2>Picking the right GPU for the job</h2>
<ul class="l">
<li><b>Fine-tune a 7B to 14B model:</b> a 24 GB or 32 GB card is enough with QLoRA. You do not need an H100. See the <a href="gpu-for-llm-fine-tuning-india.html">VRAM guide</a>.</li>
<li><b>Fine-tune a 70B model:</b> 80 GB class (A100 or H100) with QLoRA, or several GPUs.</li>
<li><b>Serve a 70B model:</b> about 40 GB or more in 4-bit, or 140 GB or more in 16-bit.</li>
<li><b>Pre-train or full fine-tune:</b> plan on memory for weights, gradients and optimiser state, roughly 16 bytes per parameter before activations, which usually means several data-center GPUs.</li>
</ul>
<h2>How billing works</h2>
${BILLING}
${SAFETY}
<h2>How to start</h2>
${START}
<h2>Frequently asked questions</h2>`,
  faq: [
    ['Can I rent an H100 or A100 in India?', 'Sometimes. Data-center GPUs are listed by independent hosts and availability changes through the day. Use the India-only filter on the GPU compute page to see every machine in India, or the Asia and All filters for more.'],
    ['How much does an H100 cost per hour?', 'The price depends on the host and changes with supply, so it is not fixed. It is shown in rupees, for the whole machine, before you rent, and you pay by the minute.'],
    ['Do you offer multi-GPU machines?', 'Machines with several GPUs appear when hosts list them. The listing shows the GPU count, the price for the whole machine and the price per GPU.'],
    ['How much memory do I need to fine-tune a 70B model?', 'With QLoRA, roughly 48 GB to 80 GB on a single GPU depending on sequence length and batch size. Full fine-tuning needs far more and normally several GPUs.'],
    ['What happens to my files when the machine ends?', 'The disk is erased. Copy checkpoints and results to your own computer before you end the machine, and save them regularly during long runs.'],
  ],
});

/* ───────────────────────── Fine-tuning guide ───────────────────────── */
PAGES.push({
  file: 'gpu-for-llm-fine-tuning-india.html',
  title: 'GPU for LLM Fine-Tuning: How Much VRAM? (India) | Yantra AI',
  desc: 'How much GPU memory you need to fine-tune 7B, 14B, 32B and 70B models with LoRA and QLoRA, which GPU to rent, and the setup steps. Pay in ₹ with UPI.',
  h1: 'How much GPU memory do you need to fine-tune an LLM?',
  crumb: 'LLM fine-tuning',
  article: true,
  lead: 'Memory, not speed, decides which models you can fine-tune on one GPU. This guide gives rules of thumb for LoRA and QLoRA, what to rent for each model size, and the commands to get started.',
  kpis: [['7B to 14B', '24 GB card'], ['32B', '48 GB card'], ['70B', '80 GB card'], ['Method', 'QLoRA']],
  related: ['r4090', 'r5090', 'train', 'llm', 'buy', 'stu'],
  body: `
<h2>The short answer</h2>
<table><tr><th>Model size</th><th>QLoRA (4-bit base)</th><th>Full fine-tune</th></tr>
<tr><td>7B to 8B</td><td>about 12 to 16 GB</td><td>130 GB or more</td></tr>
<tr><td>13B to 14B</td><td>about 20 to 24 GB</td><td>230 GB or more</td></tr>
<tr><td>30B to 34B</td><td>about 40 to 48 GB</td><td>500 GB or more</td></tr>
<tr><td>70B</td><td>about 48 to 80 GB</td><td>1.1 TB or more</td></tr></table>
<p class="note">Rules of thumb, not guarantees. Real use depends on sequence length, batch size, the LoRA rank, gradient checkpointing and the library. Always leave headroom.</p>
<h2>Why these numbers</h2>
<ul class="l">
<li><b>Weights.</b> A model in 16-bit takes 2 bytes per parameter (8B is about 16 GB). In 4-bit it takes about half a byte per parameter plus a little overhead (8B is about 5 GB).</li>
<li><b>QLoRA</b> keeps the base model in 4-bit and trains small adapter layers, so you pay for the 4-bit weights plus adapters, optimiser state for the adapters, and activations. That is why a 7B model fits in a 16 GB card and a 70B model fits in one 80 GB card.</li>
<li><b>Full fine-tuning</b> trains every weight, and with mixed precision and the AdamW optimiser needs roughly 16 bytes per parameter before activations. That is why it needs several data-center GPUs for anything above a few billion parameters.</li>
<li><b>Longer sequences cost more.</b> Activation memory grows with sequence length and batch size. Gradient checkpointing trades some speed for much less memory.</li>
</ul>
<h2>Which GPU to rent</h2>
<ul class="l">
<li><b>7B to 14B with QLoRA:</b> an <a href="rent-rtx-4090-india.html">RTX 4090</a> (24 GB) or an <a href="rent-rtx-5090-india.html">RTX 5090</a> (32 GB). The 5090 gives more room for long sequences.</li>
<li><b>30B to 34B:</b> a 48 GB card (RTX A6000, L40S, RTX 6000 Ada) or an 80 GB card.</li>
<li><b>70B:</b> an 80 GB <a href="h100-a100-gpu-rental-india.html">A100 or H100</a>, or more than one GPU.</li>
<li><b>Learning and small experiments:</b> a 12 GB card is enough for models up to about 3B with QLoRA. See <a href="gpu-for-students-india.html">GPU for students</a>.</li>
</ul>
<h2>Set up a QLoRA run</h2>
<p>After renting a machine with a PyTorch image and connecting over SSH, run everything inside <code>tmux</code> so the job survives a dropped connection:</p>
<pre tabindex="0">tmux new -s train
pip install -U transformers peft trl bitsandbytes datasets accelerate
nvidia-smi</pre>
<p>Then use the Hugging Face <code>trl</code> SFT trainer with a 4-bit <code>BitsAndBytesConfig</code> and a <code>LoraConfig</code>, or a higher-level tool such as Axolotl or Unsloth if you prefer one. Start with a small number of steps to see the memory use in <code>nvidia-smi</code>, then scale up. If you run out of memory, reduce the batch size, shorten the maximum sequence length, turn on gradient checkpointing, or lower the LoRA rank.</p>
<h2>Protect your work</h2>
<ul class="l">
<li>Save checkpoints often and copy them to your own computer, because the disk is erased when the machine ends and a machine is ended after 72 hours:</li>
</ul>
<pre tabindex="0">scp -i ~/.ssh/yantra_gpu -P PORT -r root@HOST:/root/output ./checkpoints</pre>
<ul class="l">
<li>Do not upload private customer data or secrets to a rented machine. Use data you are allowed to put on shared infrastructure.</li>
<li>Check that the base model's licence allows your use.</li>
</ul>
<h2>How billing works</h2>
${BILLING}
${SAFETY}
<h2>How to start</h2>
${START}
<h2>Frequently asked questions</h2>`,
  faq: [
    ['How much VRAM do I need to fine-tune a 7B model?', 'About 12 to 16 GB with QLoRA, so a 24 GB card has room to spare. Full fine-tuning of a 7B model needs 130 GB or more.'],
    ['Can I fine-tune a 70B model on one GPU?', 'Yes, with QLoRA on an 80 GB GPU, using a short sequence length and gradient checkpointing. A 48 GB card is tight and depends on the settings.'],
    ['What is the difference between LoRA and QLoRA?', 'Both train small adapter layers instead of all the weights. QLoRA also keeps the frozen base model in 4-bit, which cuts the memory needed for the weights to about a quarter of 16-bit.'],
    ['Which GPU is best for fine-tuning on a budget?', 'For models up to about 14B, a 24 GB RTX 4090 or a 32 GB RTX 5090 is usually the best value. You only need an 80 GB data-center card for 70B-class models or for full fine-tuning.'],
    ['Should I rent a GPU or just call a model by API?', 'If you only need to use a model, an API is simpler and usually cheaper. Rent a GPU when you need to change the model itself, for example to fine-tune it, or to run an open model privately.'],
  ],
});

/* ───────────────────────── Run LLMs ───────────────────────── */
PAGES.push({
  file: 'run-llama-on-rented-gpu-india.html',
  title: 'Run Llama and Open LLMs on a Rented GPU (India) | Yantra AI',
  desc: 'Run open LLMs with Ollama or vLLM on a rented GPU in India. VRAM needed for 8B to 70B models, setup commands and an SSH tunnel. Pay by the minute with UPI.',
  h1: 'Run open LLMs on a rented GPU',
  crumb: 'Run open LLMs',
  article: true,
  lead: 'Want to run Llama, Qwen, Mistral or another open model on your own GPU without buying one? Rent a machine by the minute, start Ollama or vLLM and talk to it from your laptop through an SSH tunnel.',
  kpis: [['8B model', '~5 GB (4-bit)'], ['32B model', '~20 GB (4-bit)'], ['70B model', '~40 GB (4-bit)'], ['Tools', 'Ollama, vLLM']],
  related: ['ft', 'r4090', 'r5090', 'train', 'api', 'hub'],
  body: `
<h2>How much memory the model needs</h2>
<table><tr><th>Model size</th><th>16-bit</th><th>4-bit</th><th>A card that fits (4-bit)</th></tr>
<tr><td>8B</td><td>about 16 GB</td><td>about 5 GB</td><td>12 GB card</td></tr>
<tr><td>14B</td><td>about 28 GB</td><td>about 9 GB</td><td>12 to 16 GB card</td></tr>
<tr><td>32B</td><td>about 64 GB</td><td>about 20 GB</td><td>24 GB card</td></tr>
<tr><td>70B</td><td>about 140 GB</td><td>about 40 GB</td><td>48 GB card or 80 GB</td></tr></table>
<p class="note">Weights only. Add about 20% for the context cache and runtime, and more for very long contexts or many users at once.</p>
<h2>Option 1: Ollama (quickest)</h2>
<p>Ollama is the fastest way to try a model. After you connect over SSH:</p>
<pre tabindex="0">tmux new -s llm
curl -fsSL https://ollama.com/install.sh | sh
ollama serve &amp;
ollama pull llama3.1:8b
ollama run llama3.1:8b</pre>
<p>Replace the model name with any model in the Ollama library that fits your card. To call it from your own computer, forward its port (11434) in a second terminal:</p>
<pre tabindex="0">ssh -i ~/.ssh/yantra_gpu -p PORT -L 11434:localhost:11434 root@HOST</pre>
<p>Now <code>http://localhost:11434</code> on your computer talks to the model on the rented GPU, and Ollama also offers an OpenAI-compatible endpoint at <code>/v1</code>.</p>
<h2>Option 2: vLLM (more throughput)</h2>
<p>vLLM is built for serving many requests at once and exposes an OpenAI-compatible server:</p>
<pre tabindex="0">pip install -U vllm
vllm serve Qwen/Qwen2.5-7B-Instruct --host 127.0.0.1 --port 8000</pre>
<p>Use any Hugging Face model that fits in memory, and forward port 8000 the same way as above. Some models need you to accept a licence on Hugging Face and log in with a token before they download.</p>
<h2>When a rented GPU is the wrong choice</h2>
<p>A rented GPU makes sense when you want a specific open model, full control, or to keep prompts off a shared API. If you just want answers from a good model, calling one by API is simpler: you pay per token and there is nothing to set up. Yantra offers that too, from the same wallet. See <a href="llm-api-pricing-india.html">LLM API prices in ₹</a>.</p>
<p>A GPU you rent bills for every minute it runs, even when nobody is using the model. End the machine when you are done.</p>
<h2>Which GPU to pick</h2>
<ul class="l">
<li>Up to 14B in 4-bit: a 12 to 16 GB card, or the <a href="rent-rtx-4090-india.html">RTX 4090</a> for speed.</li>
<li>32B in 4-bit: a 24 GB card such as the RTX 4090, or the 32 GB <a href="rent-rtx-5090-india.html">RTX 5090</a> for more context.</li>
<li>70B: a 48 GB card in 4-bit, or an 80 GB <a href="h100-a100-gpu-rental-india.html">A100 or H100</a>.</li>
</ul>
<h2>How billing works</h2>
${BILLING}
${SAFETY}
<h2>How to start</h2>
${START}
<h2>Frequently asked questions</h2>`,
  faq: [
    ['How much VRAM do I need to run Llama 8B?', 'About 5 GB in 4-bit or about 16 GB in 16-bit, plus some room for the context cache. A 12 GB card runs it comfortably in 4-bit.'],
    ['Can I run a 70B model on a rented GPU?', 'Yes. In 4-bit it needs about 40 GB of weights plus overhead, so a 48 GB or 80 GB card works. In 16-bit it needs about 140 GB, which means a multi-GPU machine.'],
    ['Ollama or vLLM, which should I use?', 'Ollama is the quickest way to try a model on one machine. vLLM gives higher throughput when many requests arrive at once.'],
    ['How do I use the model from my own computer?', 'Forward the server port over SSH with the -L option and use localhost on your computer. The steps are on this page.'],
    ['Is renting a GPU cheaper than using an API?', 'Not always. An API charges per token and nothing when idle. A rented GPU charges per minute while it runs, so it pays off for heavy, steady use or when you need an open model you control.'],
  ],
});

/* ───────────────────────── Rent vs buy ───────────────────────── */
PAGES.push({
  file: 'gpu-rent-vs-buy-india.html',
  title: 'Rent vs Buy a GPU in India: Break-Even Calculator | Yantra AI',
  desc: 'Should you buy an RTX 4090 or 5090, or rent a GPU by the hour? Enter your numbers in this free calculator to see how many hours until buying breaks even.',
  h1: 'Rent or buy a GPU? A break-even calculator',
  crumb: 'Rent vs buy',
  article: true,
  calc: true,
  lead: 'A GPU you own costs money whether you use it or not. A rented one costs money only while it runs. Enter your own numbers below to see where buying starts to win.',
  kpis: [['Buy', 'pay once'], ['Rent', 'pay per minute'], ['Input', 'your numbers'], ['Cost', 'free']],
  related: ['r4090', 'r5090', 'ft', 'stu', 'hub', 'train'],
  body: `
<h2>Calculator</h2>
<div class="box" style="border-left-color:var(--cyan)"><p><b>The numbers below are examples only.</b> Replace them with the current price of the card you would buy and the current hourly price of the machine you would rent (shown on the <a href="compute.html">GPU compute</a> page).</p></div>
<form id="calc" onsubmit="return false" style="background:var(--card);border:1px solid var(--border);border-radius:13px;padding:18px;margin:14px 0">
<div class="fr"><label for="c-buy">Price of the card you would buy (₹)</label><input id="c-buy" type="number" min="0" step="1000" value="160000"></div>
<div class="fr"><label for="c-resale">What you could sell it for later (₹)</label><input id="c-resale" type="number" min="0" step="1000" value="90000"></div>
<div class="fr"><label for="c-rent">Rent price per hour (₹)</label><input id="c-rent" type="number" min="0" step="1" value="50"></div>
<div class="fr"><label for="c-hrs">Hours you would use it per week</label><input id="c-hrs" type="number" min="0" step="1" value="10"></div>
<div class="fr"><label for="c-watt">Power the card draws under load (watts)</label><input id="c-watt" type="number" min="0" step="10" value="450"></div>
<div class="fr"><label for="c-tariff">Electricity price (₹ per unit)</label><input id="c-tariff" type="number" min="0" step="0.5" value="8"></div>
</form>
<div id="c-out" style="background:var(--card);border:1px solid var(--border);border-radius:13px;padding:18px;margin-bottom:16px" aria-live="polite"></div>
<p class="note">This is a simple model. It ignores the cost of the rest of the computer, cooling, your time, interest on the money, and the fact that rented machines can have different speeds. If the rent price is lower than your electricity cost per hour, buying never breaks even in this model.</p>
<h2>How the calculation works</h2>
<ul class="l">
<li><b>Cost of ownership</b> = purchase price minus what you can sell it for later.</li>
<li><b>Saving per hour of use</b> = rent price per hour minus your electricity cost per hour (watts ÷ 1000 × price per unit).</li>
<li><b>Break-even hours</b> = cost of ownership ÷ saving per hour. Dividing by your hours per week gives the time in months.</li>
</ul>
<h2>Things the calculator cannot tell you</h2>
<ul class="l">
<li><b>Memory you do not own.</b> A rented machine can have 48, 80 or 141 GB of memory. A card you buy for a home PC will probably have 24 or 32 GB. See <a href="gpu-for-llm-fine-tuning-india.html">how much VRAM your work needs</a>.</li>
<li><b>Heavy, steady use favours buying.</b> If the card would run most of the day for months, owning usually wins. Occasional, bursty use favours renting.</li>
<li><b>Used and new prices change.</b> Always check current prices before deciding.</li>
</ul>
<h2>Try renting first</h2>
<p>If you are not sure how much you will use a GPU, rent one for a few hours before you spend a lakh on a card. A first try costs far less than the card, and billing stops the minute you end the machine. See <a href="rent-rtx-4090-india.html">renting an RTX 4090</a> or <a href="rent-rtx-5090-india.html">an RTX 5090</a>.</p>
<h2>Frequently asked questions</h2>`,
  faq: [
    ['Is it cheaper to rent or buy a GPU?', 'It depends on how many hours you use it. Renting is cheaper for occasional use. Buying wins when you use the card heavily for a long time. The calculator on this page finds the break-even point from your own numbers.'],
    ['How many hours until buying an RTX 4090 pays off?', 'Divide the cost of ownership (price minus resale value) by your saving per hour (rent price minus your electricity cost). The calculator does this for you with your own prices.'],
    ['What costs does the calculator leave out?', 'The rest of the computer, cooling, your time, interest on the money and differences in speed between machines.'],
    ['Why rent if I can buy a card?', 'Renting gives you more memory than a home card (48 GB to 141 GB), lets you use several GPUs, needs no upfront spend and stops billing when you stop.'],
  ],
});

/* ───────────────────────── rendering ───────────────────────── */
const CSS = fs.readFileSync(path.join(ROOT, 'stable-diffusion-gpu-rental-india.html'), 'utf8').match(/<style>[\s\S]*?<\/style>/)[0];
const EXTRA_CSS = '<style>.fr{margin-bottom:12px}.fr label{display:block;font-size:13px;font-weight:600;color:var(--text2);margin-bottom:4px}.fr input{width:100%;padding:10px 12px;border:1px solid var(--border);border-radius:9px;font:inherit;background:#fff;color:var(--text)}.fr input:focus-visible,.cta:focus-visible,a:focus-visible{outline:2px solid var(--cyan);outline-offset:2px}.res b{font-family:var(--fd);font-size:22px;color:var(--cyan)}.kpi .v{font-size:17px}</style>';

const CALC_JS = `<script>
(function(){
  var ids=['c-buy','c-resale','c-rent','c-hrs','c-watt','c-tariff'];
  function v(id){var n=parseFloat(document.getElementById(id).value);return isFinite(n)&&n>=0?n:0}
  function inr(n){return '₹'+Math.round(n).toLocaleString('en-IN')}
  function run(){
    var buy=v('c-buy'),resale=Math.min(v('c-resale'),buy),rent=v('c-rent'),hrs=v('c-hrs'),w=v('c-watt'),t=v('c-tariff');
    var own=buy-resale,power=w/1000*t,save=rent-power,out=document.getElementById('c-out');
    if(save<=0){out.innerHTML='<p style="margin:0">At these numbers, electricity alone costs as much as renting for an hour, so buying does not break even. Check the rent price and power figures.</p>';return}
    var h=own/save,months=hrs>0?h/(hrs*4.345):Infinity;
    var s='<p class="res" style="margin:0 0 8px">Buying breaks even after about <b>'+Math.round(h).toLocaleString('en-IN')+' hours</b> of use.</p>';
    s+= hrs>0?'<p style="margin:0 0 8px">At '+hrs+' hours a week, that is about <b>'+(months<1?'under 1 month':months.toFixed(1)+' months')+'</b>.</p>':'<p style="margin:0 0 8px">Enter the hours you would use it per week to see the time in months.</p>';
    s+='<p style="margin:0;font-size:13px;color:var(--text3)">Cost of ownership '+inr(own)+'. Saving per hour of use '+inr(save)+' (rent '+inr(rent)+' minus electricity '+inr(power)+').</p>';
    out.innerHTML=s;
  }
  ids.forEach(function(id){document.getElementById(id).addEventListener('input',run)});
  run();
})();
</script>`;

function render(p) {
  const url = `${SITE}/${p.file}`;
  const faqLd = { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: p.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) };
  const main = p.calc
    ? { '@context': 'https://schema.org', '@type': 'WebApplication', name: 'GPU rent vs buy calculator', applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', url, description: p.desc, offers: { '@type': 'Offer', price: '0', priceCurrency: 'INR' } }
    : p.article
      ? { '@context': 'https://schema.org', '@type': 'TechArticle', headline: p.h1, description: p.desc, url, dateModified: MODIFIED, datePublished: MODIFIED, inLanguage: 'en-IN', author: { '@type': 'Organization', name: 'Yantra AI', url: SITE + '/' }, publisher: { '@type': 'Organization', name: 'Yantra AI', url: SITE + '/' } }
      : { '@context': 'https://schema.org', '@type': 'Service', name: p.h1, provider: { '@type': 'Organization', name: 'Yantra AI', url: SITE + '/' }, areaServed: 'IN', serviceType: 'GPU rental', description: p.desc, url };
  const crumbLd = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: SITE + '/' },
    { '@type': 'ListItem', position: 2, name: 'GPU compute', item: SITE + '/gpu-compute-india.html' },
    { '@type': 'ListItem', position: 3, name: p.crumb, item: url }] };
  const ld = [main, faqLd, crumbLd].map((o) => `<script type="application/ld+json">\n${JSON.stringify(o, null, 1)}\n</script>`).join('\n');
  const kpis = p.kpis.map(([l, v]) => `<div class="kpi"><div class="l">${esc(l)}</div><div class="v">${esc(v)}</div></div>`).join('');
  const faqHtml = p.faq.map(([q, a]) => `<h3 class="q">${esc(q)}</h3><p>${esc(a)}</p>`).join('\n  ');
  const rel = p.related.map((k) => { const [f, n, d] = LINKS[k]; return `<a class="alt" href="${f}"><span class="alt-n">${esc(n)}</span><span class="alt-p">${esc(d)}</span></a>`; }).join('');
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.desc)}">
<link rel="canonical" href="${url}">
<meta name="robots" content="index,follow,max-snippet:-1,max-image-preview:large,max-video-preview:-1">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Yantra AI">
<meta property="og:locale" content="en_IN">
<meta property="og:title" content="${esc(p.h1)}">
<meta property="og:description" content="${esc(p.desc)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}/assets/og-image.png?v=2">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(p.h1)}">
<meta name="twitter:description" content="${esc(p.desc)}">
<meta name="twitter:image" content="${SITE}/assets/og-image.png?v=2">
<link rel="icon" type="image/png" sizes="32x32" href="assets/favicon-32.png">
<link href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:wght@700;800&family=Instrument+Sans:wght@400;600&family=JetBrains+Mono:wght@400;600&display=swap" rel="stylesheet">
${ld}
${CSS}
${EXTRA_CSS}
<script src="/assets/yk.js" defer></script>
</head>
<body>
<div class="top"><div class="wrap">
  <a class="brand" href="index.html"><span class="mark">य</span><span class="bn">Yantra <span>AI</span></span></a>
</div></div>
<main><div class="wrap">
  <div class="crumb"><a href="index.html">Home</a> › <a href="gpu-compute-india.html">GPU compute</a> › ${esc(p.crumb)}</div>
  <h1>${esc(p.h1)}</h1>
  <p class="lead">${esc(p.lead)}</p>
  <a class="cta" href="compute.html">See live GPUs and prices →</a>
  <div class="grid" style="margin-top:22px">${kpis}</div>${p.body}
  ${faqHtml}
  <h2>Keep reading</h2>
  <div class="alts">${rel}</div>
  <a class="cta" href="compute.html">Rent a GPU with UPI →</a>
  ${NOTE}
</div></main>
<footer><div class="wrap">
  <a href="index.html">Home</a> · <a href="compute.html">GPU compute</a> · <a href="models.html">Models</a> · <a href="guides.html">Guides</a> · <a href="docs.html">Docs</a> · <a href="status.html">Status</a> · <a href="legal/terms.html">Terms</a> · <a href="legal/privacy.html">Privacy</a>
  <div style="margin-top:9px">© 2026 Yantra AI · Kolhapur, Maharashtra, India</div>
</div></footer>${p.calc ? '\n' + CALC_JS : ''}
</body>
</html>
`;
}

for (const p of PAGES) {
  fs.writeFileSync(path.join(ROOT, p.file), render(p));
  const words = plain(p.body).split(/\s+/).length + p.faq.map((f) => f.join(' ')).join(' ').split(/\s+/).length;
  console.log('wrote', p.file, '~' + words + ' words, title ' + p.title.length + ' chars, desc ' + p.desc.length + ' chars');
}
module.exports = { PAGES, LINKS };
