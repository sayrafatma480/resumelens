// ResumeLens backend — plain Node.js, no npm packages needed (Node 18+).
// It serves the frontend and is the ONLY place that knows the Gemini API key.
// Run:  node server.js   then open http://localhost:3000

const http = require('http');
const fs = require('fs');
const path = require('path');
const { SCHEMA, SYSTEM, buildTask } = require('./prompts');

/* ---------- load backend/.env ---------- */
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const i = line.indexOf('=');
    if (i < 0) continue;
    const k = line.slice(0, i).trim();
    const v = line.slice(i + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(k in process.env)) process.env[k] = v;
  }
}

const API_KEY = process.env.GEMINI_API_KEY;
const PORT = Number(process.env.PORT) || 3000;
const FRONTEND = path.join(__dirname, '..', 'frontend');
const ALLOWED_MODELS = ['gemini-3.8-flash', 'gemini-3.7-flash', 'gemini-3.5-flash-lite', 'gemini-4-argon'];
const DEFAULT_MODEL = ALLOWED_MODELS[0];
const MAX_BODY = 25 * 1024 * 1024; // ~15 MB file after base64

/* ---------- Gemini call (key added here, server-side only) ---------- */
async function callGemini(model, body) {
  let res;
  try {
    res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': API_KEY }, body: JSON.stringify(body) }
    );
  } catch {
    throw httpErr(502, 'Could not reach Gemini. Check your internet connection (college Wi-Fi may block it — try a mobile hotspot).');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error?.message || `Gemini HTTP ${res.status}`);
  const text = data.candidates?.[0]?.content?.parts?.map(p => p.text || '').join('');
  if (!text) throw new Error('Empty response from Gemini (it may have been blocked). Try again.');
  return text;
}

function pickModel(m) { return ALLOWED_MODELS.includes(m) ? m : DEFAULT_MODEL; }

function validPart(p) {
  if (!p || typeof p !== 'object') return false;
  if (typeof p.text === 'string') return true;
  return p.inline_data && typeof p.inline_data.data === 'string' && /^(application\/pdf|image\/(png|jpeg|webp))$/.test(p.inline_data.mime_type);
}

/* ---------- API routes ---------- */
async function analyze(body) {
  const { resumePart, role, level, jd, model } = body;
  if (!validPart(resumePart)) throw httpErr(400, 'Upload a resume (PDF/image) or paste its text.');
  if (!role || typeof role !== 'string') throw httpErr(400, 'Enter the target job role.');

  const base = {
    system_instruction: { parts: [{ text: SYSTEM }] },
    contents: [{ role: 'user', parts: [resumePart, { text: buildTask({ role, level: level || 'Not specified', jd: (jd || '').trim() }) }] }]
  };
  const m = pickModel(model);
  let text;
  try {
    text = await callGemini(m, { ...base, generationConfig: { temperature: 0.3, responseMimeType: 'application/json', responseJsonSchema: SCHEMA } });
  } catch (e) {
    // fallback for API versions that only accept the OpenAPI-style schema field
    if (!/schema|Unknown name|Invalid JSON payload/i.test(e.message)) throw e;
    text = await callGemini(m, { ...base, generationConfig: { temperature: 0.3, responseMimeType: 'application/json', responseSchema: SCHEMA } });
  }
  return { result: JSON.parse(text.replace(/^```json|```$/g, '').trim()) };
}

async function chat(body) {
  const { history, model } = body;
  if (!Array.isArray(history) || !history.length || history.length > 40) throw httpErr(400, 'Invalid chat history.');
  for (const turn of history) {
    if (!['user', 'model'].includes(turn.role) || !Array.isArray(turn.parts) || !turn.parts.every(validPart))
      throw httpErr(400, 'Invalid chat history.');
  }
  const reply = await callGemini(pickModel(model), { contents: history, generationConfig: { temperature: 0.7 } });
  return { reply };
}

/* ---------- tiny HTTP server ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon' };

function httpErr(status, message) { const e = new Error(message); e.status = status; return e; }
function sendJSON(res, status, obj) { res.writeHead(status, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); }

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(httpErr(413, 'File too large (max 15 MB).')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch { reject(httpErr(400, 'Invalid JSON')); } });
    req.on('error', reject);
  });
}

function serveStatic(req, res) {
  const urlPath = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  const file = path.normalize(path.join(FRONTEND, urlPath === '/' ? 'index.html' : urlPath));
  if (!file.startsWith(FRONTEND + path.sep)) { res.writeHead(403); return res.end('Forbidden'); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)] || 'application/octet-stream' });
    res.end(data);
  });
}

const routes = { '/api/analyze': analyze, '/api/chat': chat };

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://x');
  if (pathname === '/api/health') return sendJSON(res, 200, { ok: true, keyConfigured: Boolean(API_KEY) });
  if (routes[pathname]) {
    if (req.method !== 'POST') return sendJSON(res, 405, { error: 'Use POST' });
    if (!API_KEY) return sendJSON(res, 500, { error: 'GEMINI_API_KEY is missing in backend/.env' });
    try { sendJSON(res, 200, await routes[pathname](await readBody(req))); }
    catch (e) { console.error(`[${pathname}]`, e.message); sendJSON(res, e.status || 502, { error: e.message }); }
    return;
  }
  serveStatic(req, res);
}).listen(PORT, () => {
  console.log(`\n✅ ResumeLens running → http://localhost:${PORT}`);
  console.log(API_KEY ? '🔑 Gemini API key loaded from backend/.env' : '⚠️  GEMINI_API_KEY missing — add it to backend/.env');
});
