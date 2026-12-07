// Frontend logic. It never talks to Gemini directly and never sees the API key:
// every AI request goes to our own backend (/api/...), which adds the key on the server.

const $ = id => document.getElementById(id);
let fileData = null;    // { mime, b64, name } for an uploaded PDF/image
let lastResult = null;
let chatHistory = [];   // multi-turn conversation sent to /api/chat
let resumePart = null;

/* ---------- server check ---------- */
fetch('/api/health').then(r => r.json()).then(d => {
  $('serverStatus').textContent = d.keyConfigured
    ? '✅ Server connected · API key loaded securely on the server'
    : '⚠️ Server is running but GEMINI_API_KEY is missing in backend/.env';
}).catch(() => {
  $('serverStatus').textContent = '❌ Backend not reachable. Start it with "node server.js" in the backend folder and open http://localhost:3000';
});

/* ---------- file handling (multimodal) ---------- */
const drop = $('drop');
drop.onclick = () => $('file').click();
['dragover','dragenter'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.add('over'); }));
['dragleave','drop'].forEach(e => drop.addEventListener(e, ev => { ev.preventDefault(); drop.classList.remove('over'); }));
drop.addEventListener('drop', ev => ev.dataTransfer.files[0] && loadFile(ev.dataTransfer.files[0]));
$('file').onchange = e => e.target.files[0] && loadFile(e.target.files[0]);

function loadFile(f){
  if (f.size > 15*1024*1024) return showErr('File is over 15 MB — try a smaller PDF.');
  if (f.type === 'text/plain'){ f.text().then(t => { $('resumeText').value = t; }); return; }
  const r = new FileReader();
  r.onload = () => {
    fileData = { mime: f.type || 'application/pdf', b64: r.result.split(',')[1], name: f.name };
    $('filePill').innerHTML = `<span class="file-pill">📎 ${esc(f.name)} <button onclick="clearFile()">×</button></span>`;
  };
  r.readAsDataURL(f);
}
function clearFile(){ fileData = null; $('filePill').innerHTML = ''; $('file').value = ''; }

$('sampleBtn').onclick = () => {
  $('resumeText').value = `PRIYA SHARMA
priya.sharma@email.com | Bengaluru | github.com/priyasharma

EDUCATION
B.Tech Computer Science, VIT Vellore — CGPA 8.4 (2022–2026)

SKILLS
Python, C++, HTML, CSS, MySQL, Excel, Git

PROJECTS
Student Attendance System — Made a web app for attendance using PHP and MySQL.
Movie Recommender — Worked on a recommendation system using Python.
Weather App — Created a weather app using an API.

EXPERIENCE
Intern, ABC Technologies (May–Jul 2025)
- Responsible for testing the website
- Helped the team with data entry and reports
- Attended daily meetings

ACHIEVEMENTS
- Participated in Smart India Hackathon 2024
- Member of college coding club`;
  if (!$('role').value) $('role').value = 'Data Analyst';
};

/* ---------- backend calls ---------- */
async function api(path, body){
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Server error ${res.status}`);
  return data;
}

function buildResumePart(){
  if (fileData) return { inline_data: { mime_type: fileData.mime, data: fileData.b64 } };
  return { text: 'RESUME:\n' + $('resumeText').value.trim() };
}

$('go').onclick = async () => {
  hideErr();
  $('demoBanner').style.display = 'none';
  const role = $('role').value.trim();
  if (!fileData && !$('resumeText').value.trim()) return showErr('Upload a resume or paste its text.');
  if (!role) return showErr('Enter the target job role.');

  resumePart = buildResumePart();
  setLoading(true);
  try {
    const { result } = await api('/api/analyze', {
      resumePart, role,
      level: $('level').value,
      jd: $('jd').value.trim(),
      model: $('model').value
    });
    lastResult = result;
    render(result);
    chatHistory = [
      { role: 'user',  parts: [resumePart, { text: `Target role: ${role}. You are my career coach. Keep answers concise and practical.` }] },
      { role: 'model', parts: [{ text: `Got it. Here's my analysis summary: ${result.summary}` }] }
    ];
    $('chatLog').innerHTML = '';
  } catch (e) { showErr('Error: ' + e.message); }
  finally { setLoading(false); }
};

/* ---------- render ---------- */
const color = s => s >= 75 ? 'var(--good)' : s >= 50 ? 'var(--warn)' : 'var(--bad)';
function esc(s){ return String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])); }

function render(r){
  $('results').style.display = 'block';
  const ring = $('ring'); ring.style.setProperty('--c', color(r.match_score));
  let n = 0; const tgt = Math.max(0, Math.min(100, r.match_score));
  const t = setInterval(() => { n += 2; if (n >= tgt) { n = tgt; clearInterval(t); } $('score').textContent = n; ring.style.setProperty('--p', n); }, 18);
  $('verdict').textContent = r.verdict; $('summary').textContent = r.summary;

  $('breakdown').innerHTML = r.score_breakdown.map(b => `<div class="bar"><div class="top"><span>${esc(b.category)}</span><span>${esc(b.score)}</span></div>
    <div class="track"><div class="fill" data-w="${Number(b.score)||0}" style="background:${color(b.score)}"></div></div><small>${esc(b.comment)}</small></div>`).join('');
  setTimeout(() => document.querySelectorAll('.fill').forEach(f => f.style.width = f.dataset.w + '%'), 50);

  $('matched').innerHTML = r.matched_skills.map(s => `<span class="chip g">${esc(s)}</span>`).join('') || '<small>None detected</small>';
  $('keywords').innerHTML = r.missing_ats_keywords.map(s => `<span class="chip k">${esc(s)}</span>`).join('');
  $('gaps').innerHTML = r.skill_gaps.map(g => `<div class="gap"><div class="t"><span>${esc(g.skill)}</span><span class="pri ${esc(g.priority)}">${esc(g.priority)}</span></div>
    <p><b>Why:</b> ${esc(g.why_it_matters)}</p><p><b>How to learn:</b> ${esc(g.how_to_learn)}</p></div>`).join('');
  $('improvements').innerHTML = r.improvements.map((m, i) => `<div class="imp"><div class="num">${i+1}</div><div>
    <b>${esc(m.section)}: ${esc(m.issue)}</b><p>${esc(m.fix)}</p></div></div>`).join('');
  $('rewrites').innerHTML = r.bullet_rewrites.map(w => `<div class="rw"><div class="b"><span class="lbl">Before</span>${esc(w.original)}</div>
    <div class="a"><span class="lbl">After</span>${esc(w.improved)}</div><div class="why">💡 ${esc(w.why)}</div></div>`).join('');
  $('plan').innerHTML = r.upskilling_plan.map(p => `<div class="wk"><b>${esc(p.week)}</b><br>${esc(p.focus)}</div>`).join('');
  $('questions').innerHTML = r.interview_questions.map(q => `<details><summary>${esc(q.question)}</summary><p>💡 ${esc(q.tip)}</p></details>`).join('');
  $('results').scrollIntoView({ behavior: 'smooth' });
}

/* ---------- follow-up chat (multi-turn) ---------- */
async function sendChat(msg){
  if (!msg) return;
  if (!chatHistory.length) { addMsg('Run a real analysis first, then ask follow-up questions here.', 'm'); return; }
  addMsg(msg, 'u'); $('chatIn').value = '';
  chatHistory.push({ role: 'user', parts: [{ text: msg }] });
  const thinking = addMsg('Thinking…', 'm');
  try {
    const { reply } = await api('/api/chat', { history: chatHistory, model: $('model').value });
    chatHistory.push({ role: 'model', parts: [{ text: reply }] });
    thinking.textContent = reply.replace(/\*\*/g, '');
  } catch (e) { thinking.textContent = 'Error: ' + e.message; chatHistory.pop(); }
}
function addMsg(t, c){ const d = document.createElement('div'); d.className = 'msg ' + c; d.textContent = t; $('chatLog').append(d); $('chatLog').scrollTop = 1e9; return d; }
$('chatBtn').onclick = () => sendChat($('chatIn').value.trim());
$('chatIn').onkeydown = e => e.key === 'Enter' && sendChat($('chatIn').value.trim());
function quick(q){ sendChat(q); }

/* ---------- demo mode ---------- */
$('demoBtn').onclick = () => {
  hideErr(); lastResult = DEMO; chatHistory = [];
  $('demoBanner').style.display = 'block';
  render(DEMO);
  $('chatLog').innerHTML = '<div class="msg m">Chat works after a real analysis. Click "Analyze my resume" to use it.</div>';
};

/* ---------- helpers ---------- */
const steps = ['Reading your resume…','Extracting skills & experience…','Comparing against the role…','Scoring with recruiter rubric…','Writing improvements…'];
let stepTimer;
function setLoading(on){
  $('go').disabled = on; $('loader').style.display = on ? 'block' : 'none';
  if (on) { let i = 0; $('stepText').textContent = steps[0]; stepTimer = setInterval(() => { $('stepText').textContent = steps[++i % steps.length]; }, 1800); $('loader').scrollIntoView({ behavior: 'smooth' }); }
  else clearInterval(stepTimer);
}
function showErr(m){ $('err').textContent = m; $('err').style.display = 'block'; }
function hideErr(){ $('err').style.display = 'none'; }
function copyJSON(){ navigator.clipboard.writeText(JSON.stringify(lastResult, null, 2)); }
