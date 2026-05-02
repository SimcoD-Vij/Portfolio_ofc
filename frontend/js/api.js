const API_BASE = 'http://127.0.0.1:4000/api';

async function api(endpoint, options = {}) {
  const token = localStorage.getItem('portfolio_token');
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), 8000); // 8 second timeout

  try {
    const res = await fetch(`${API_BASE}${endpoint}`, { 
      ...options, 
      headers,
      signal: controller.signal 
    });
    clearTimeout(id);
    
    if (res.status === 401) {
      localStorage.removeItem('portfolio_token');
      if (window.location.pathname.includes('/admin/')) window.location.href = '/admin/login.html';
      throw new Error('Unauthorized');
    }
    if (!res.ok) { const e = await res.json().catch(()=>({})); throw new Error(e.error||`HTTP ${res.status}`); }
    return res.json();
  } catch (err) {
    if (err.name === 'AbortError') throw new Error('Request timed out');
    throw err;
  }
}

function getToken()  { return localStorage.getItem('portfolio_token'); }
function setToken(t) { localStorage.setItem('portfolio_token', t); }
function clearToken(){ localStorage.removeItem('portfolio_token'); }
function isLoggedIn(){ return !!getToken(); }

async function requireAuth() {
  if (!isLoggedIn()) { window.location.href = '/admin/login.html'; return false; }
  try { await api('/auth/verify'); return true; }
  catch {
    clearToken();
    window.location.href = '/admin/login.html';
    return false;
  }
}

function urlParam(name) { return new URLSearchParams(window.location.search).get(name); }
function escHtml(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function formatDate(iso) { return iso ? new Date(iso).toLocaleDateString('en-US',{year:'numeric',month:'short',day:'numeric'}) : ''; }

function renderMarkdown(text) {
  if (!text) return '';
  return escHtml(text)
    .replace(/\*\*(.+?)\*\*/g,'<strong>$1</strong>')
    .replace(/\[(.+?)\]\((https?:\/\/.+?)\)/g,'<a href="$2" target="_blank" class="text-indigo-400 hover:underline">$1</a>')
    .replace(/\n/g,'<br>');
}

function toast(msg, type='success') {
  const el = document.createElement('div');
  el.className = `fixed bottom-6 right-6 z-50 px-5 py-3 rounded-2xl text-sm font-medium shadow-2xl transition-all duration-300
    ${type==='success'?'bg-green-600 text-white':'bg-red-600 text-white'}`;
  el.textContent = msg;
  document.body.appendChild(el);
  setTimeout(()=>{ el.style.opacity='0'; setTimeout(()=>el.remove(),400); }, 2800);
}

const DOMAIN_BADGE = {
  'AI':          'bg-purple-500/20 text-purple-300 border-purple-500/30',
  'Web':         'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
  'IoT':         'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
  'Electronics': 'bg-amber-500/20 text-amber-300 border-amber-500/30',
  'Mobile':      'bg-pink-500/20 text-pink-300 border-pink-500/30',
  'DevOps':      'bg-slate-500/20 text-slate-300 border-slate-500/30',
};
function domainBadge(domain) {
  const cls = DOMAIN_BADGE[domain] || 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30';
  return `<span class="inline-block px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}">${escHtml(domain)}</span>`;
}

const CONTACT_ICONS = {
  email:'✉️', phone:'📞', linkedin:'💼', github:'🐙',
  twitter:'🐦', website:'🌐', instagram:'📸', custom:'🔗'
};
