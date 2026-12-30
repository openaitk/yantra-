#!/usr/bin/env node
// yantra-login: sign in through your browser and save a Yantra API key into this project's .env
// Usage (inside your project folder):  node yantra-login.mjs        Needs Node 18 or newer.
// The key is never printed. It gets the spending limit and expiry you choose on the approval page.
import http from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { accessSync, appendFileSync, constants, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import { basename } from 'node:path';

const SITE = process.env.YANTRA_SITE || 'https://apikeys.in';
const API = process.env.YANTRA_API || 'https://api.aitklabs.in';

const fail = (m) => { console.error('\n' + m); process.exit(1); };
if (typeof fetch !== 'function') fail('Please use Node.js 18 or newer.');
try { accessSync(process.cwd(), constants.W_OK); } catch { fail('This folder is read-only. Run the command inside your project folder.'); }

const verifier = randomBytes(48).toString('base64url');
const challenge = createHash('sha256').update(verifier).digest('base64url');
const state = randomBytes(16).toString('hex');

function openBrowser(url) {
  const [cmd, args] = process.env.TERMUX_VERSION ? ['termux-open-url', [url]]
    : process.platform === 'win32' ? ['rundll32', ['url.dll,FileProtocolHandler', url]]
    : process.platform === 'darwin' ? ['open', [url]]
    : ['xdg-open', [url]];
  try {
    const child = spawn(cmd, args, { stdio: 'ignore', detached: true });
    child.on('error', () => {});
    child.unref();
  } catch { /* the link is printed anyway */ }
}

function protectEnvFile() {
  const text = existsSync('.gitignore') ? readFileSync('.gitignore', 'utf8') : '';
  if (text.split(/\r?\n/).some((l) => ['.env', '/.env', '.env*', '*.env'].includes(l.trim()))) return;
  appendFileSync('.gitignore', (text && !text.endsWith('\n') ? '\n' : '') + '.env\n');
}

function saveKey(key) {
  protectEnvFile(); // before the key touches the disk
  const old = existsSync('.env') ? readFileSync('.env', 'utf8') : '';
  const kept = old.split(/\r?\n/).filter((l) => !/^\s*(export\s+)?YANTRA_(API_KEY|BASE_URL)\s*=/.test(l));
  while (kept.length && !kept[kept.length - 1].trim()) kept.pop();
  kept.push('YANTRA_API_KEY=' + key, 'YANTRA_BASE_URL=' + API + '/v1');
  writeFileSync('.env', kept.join('\n') + '\n', { mode: 0o600 });
}

async function exchange(code) {
  const res = await fetch(API + '/app/connect/exchange', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'User-Agent': 'yantra-login/1.0' },
    body: JSON.stringify({ code, code_verifier: verifier }),
  });
  const text = await res.text();
  let data = {};
  try { data = JSON.parse(text); } catch { /* not JSON */ }
  if (res.ok && data.key) return data;
  if (res.status === 403 && /1010/.test(text)) throw new Error('Cloudflare blocked the request (error 1010). Please tell Yantra support.');
  throw new Error((data.error && data.error.message) || 'Sign-in failed (status ' + res.status + ').');
}

const page = (title, text) => '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + title +
  '</title><body style="font:16px/1.6 system-ui,sans-serif;background:#eaeff7;color:#0d1528;padding:48px 24px;text-align:center"><h2>' + title + '</h2><p>' + text + '</p>';
const safe = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));

let used = false;
const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  const send = (status, title, text) => {
    res.writeHead(status, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'close' });
    res.end(page(title, text));
  };
  if (url.pathname !== '/callback' || url.searchParams.get('state') !== state) return send(404, 'Not found', 'This is not the sign-in request.');
  if (used) return send(409, 'Already used', 'Go back to your terminal.');
  used = true;
  const finish = (exitCode) => { res.on('finish', () => { server.close(); process.exitCode = exitCode; setTimeout(() => process.exit(exitCode), 200).unref(); }); clearTimeout(timer); };

  if (url.searchParams.get('error')) {
    finish(1);
    console.error('\nCancelled. No key was created.');
    return send(200, 'Cancelled', 'No key was created. You can close this tab.');
  }
  try {
    const data = await exchange(url.searchParams.get('code') || '');
    saveKey(data.key);
    finish(0);
    console.log('\nDone. Your key is saved in .env as YANTRA_API_KEY.');
    console.log('Spending limit: Rs ' + data.limit_inr + '. Expires: ' + new Date(data.expires_at).toDateString() + '.');
    const tracked = spawnSync('git', ['ls-files', '--error-unmatch', '.env'], { stdio: 'ignore' }).status === 0;
    if (tracked) console.log('\nWARNING: git already tracks .env. Run:  git rm --cached .env   before you commit.');
    send(200, 'Connected', 'The key is saved in your project. You can close this tab.');
  } catch (e) {
    finish(1);
    console.error('\n' + e.message);
    send(200, 'Could not connect', safe(e.message));
  }
});

const timer = setTimeout(() => fail('Timed out after 5 minutes. Run the command again.'), 5 * 60_000);

server.listen(0, '127.0.0.1', () => {
  const callback = 'http://127.0.0.1:' + server.address().port + '/callback?state=' + state;
  const url = SITE + '/connect.html?' + new URLSearchParams({
    callback_url: callback, code_challenge: challenge, code_challenge_method: 'S256',
    name: basename(process.cwd()).slice(0, 40),
  });
  console.log('Open this link on this computer and approve:\n\n' + url + '\n\nWaiting...');
  openBrowser(url);
});
