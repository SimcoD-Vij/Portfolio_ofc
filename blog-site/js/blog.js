const API_BASE = 'http://localhost:4000/api';

async function apiBlog(endpoint) {
  const res = await fetch(`${API_BASE}${endpoint}`);
  if (!res.ok) { const e = await res.json().catch(()=>({})); throw new Error(e.error||`HTTP ${res.status}`); }
  return res.json();
}

function urlParam(name) { return new URLSearchParams(window.location.search).get(name); }
function escHtml(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function formatDate(iso) { return iso ? new Date(iso).toLocaleDateString('en-US',{year:'numeric',month:'long',day:'numeric'}) : ''; }

const DOMAIN_BADGE = {
  'AI':'bg-purple-500/20 text-purple-300 border-purple-500/30',
  'Web':'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  'IoT':'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'Electronics':'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Mobile':'bg-pink-500/20 text-pink-300 border-pink-500/30',
  'DevOps':'bg-slate-500/20 text-slate-300 border-slate-500/30',
};
function domainBadge(domain) {
  const cls = DOMAIN_BADGE[domain]||'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
  return `<span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}">${escHtml(domain)}</span>`;
}

// Render text with basic markdown: **bold**, `code`, bullet lines, \n→<br>
function renderContent(text) {
  if (!text) return '';
  return escHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/^• (.+)$/gm, '<li>$1</li>')
    .replace(/(<li>.*<\/li>)/s, '<ul>$1</ul>')
    .replace(/\n\n/g, '</p><p>')
    .replace(/\n/g, '<br>');
}

// Reading time estimate
function readingTime(text) {
  const words = (text||'').trim().split(/\s+/).length;
  return Math.max(1, Math.round(words / 200));
}
