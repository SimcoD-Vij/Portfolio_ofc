// ── Shared admin sidebar renderer ────────────────────────────────────────────
// Call buildAdminShell(containerId, activeId) on every admin page

const ADMIN_LINKS = [
  { id:'dashboard',   href:'/admin/dashboard.html',    label:'Admin Panel',    icon:'M4 6h16M4 10h16M4 14h16M4 18h16' },
  { id:'profile',     href:'/admin/profile.html',      label:'Profile & Hero', icon:'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z' },
  { id:'newproject',  href:'/admin/project-editor.html',label:'New project',   icon:'M12 4v16m8-8H4' },
  { id:'domains',     href:'/admin/domains.html',      label:'Manage Domains', icon:'M7 7h.01M7 11h.01M7 15h.01M11 7h.01M11 11h.01M11 15h.01M15 7h.01M15 11h.01M15 15h.01' },
  { id:'viewsite',    href:'/',    target:'_blank',     label:'View site ↗',   icon:'M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14' },
];

function buildAdminShell(active) {
  try {
    const navItems = ADMIN_LINKS.map(l => `
      <a href="${l.href}" ${l.target?`target="${l.target}"`:''}
        class="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-all
          ${active===l.id ? 'bg-indigo-600/20 text-indigo-400 font-medium' : 'text-gray-400 hover:text-white hover:bg-gray-800'}">
        <svg class="w-4 h-4 flex-shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="${l.icon}"/>
        </svg>
        <span>${l.label}</span>
      </a>`).join('');

    const sidebar = document.createElement('aside');
    sidebar.className = 'admin-sidebar';
    sidebar.id = 'admin-sidebar';
    sidebar.innerHTML = `
      <div class="p-5 border-b border-gray-800 flex items-center justify-between">
        <a href="/" class="text-base font-semibold text-white">portfolio<span class="text-indigo-400">.</span></a>
        <button id="sidebar-close" class="lg:hidden text-gray-400 hover:text-white p-1" aria-label="Close menu">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
        </button>
      </div>
      <nav class="flex-1 p-3 space-y-0.5 overflow-y-auto">${navItems}</nav>
      <div class="p-3 border-t border-gray-800">
        <button onclick="clearToken();window.location.href='/admin/login.html'"
          class="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-gray-400 hover:text-red-400 hover:bg-red-500/10 transition-all">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 16l4-4m0 0l-4-4m4 4H7"/></svg>
          Logout
        </button>
      </div>`;

    const overlay = document.createElement('div');
    overlay.className = 'admin-overlay';
    overlay.id = 'admin-overlay';

    const topbar = document.createElement('div');
    topbar.className = 'admin-topbar';
    topbar.innerHTML = `
      <button id="sidebar-open" aria-label="Open sidebar"
        class="p-2 rounded-lg border border-gray-700 text-gray-400 hover:text-white hover:border-gray-500 transition-all">
        <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <a href="/" class="text-sm font-semibold text-white">portfolio<span class="text-indigo-400">.</span> <span class="text-gray-400 font-normal">admin</span></a>`;

    document.body.prepend(overlay);
    document.body.prepend(topbar);
    document.body.prepend(sidebar);

    document.getElementById('sidebar-open')?.addEventListener('click', () => {
      sidebar.classList.add('open'); overlay.classList.add('open'); document.body.style.overflow = 'hidden';
    });
    document.getElementById('sidebar-close')?.addEventListener('click', () => {
      sidebar.classList.remove('open'); overlay.classList.remove('open'); document.body.style.overflow = '';
    });
    overlay.addEventListener('click', () => {
      sidebar.classList.remove('open'); overlay.classList.remove('open'); document.body.style.overflow = '';
    });
  } catch (e) { console.error(e); }
}
