function initChatbot() {
  const w = document.createElement('div');
  w.innerHTML = `
    <button id="ct" class="fixed bottom-6 right-6 z-40 w-14 h-14 rounded-full bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg shadow-indigo-500/30 transition-all hover:scale-105">
      <svg id="ci" class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z"/></svg>
      <svg id="cx" class="w-6 h-6 hidden" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12"/></svg>
    </button>
    <div id="cp" class="fixed bottom-24 right-6 z-40 w-80 bg-gray-900 border border-gray-700 rounded-2xl shadow-2xl hidden flex-col overflow-hidden">
      <div class="bg-gray-800 px-4 py-3 flex items-center gap-3">
        <div class="w-8 h-8 rounded-full bg-indigo-600 flex items-center justify-center text-xs font-bold">AI</div>
        <div><p class="text-sm font-medium">Portfolio Assistant</p><p class="text-xs text-gray-400">Ask about any project</p></div>
      </div>
      <div id="cm" class="overflow-y-auto p-4 space-y-3 max-h-72">
        <div><p class="text-sm text-gray-300 bg-gray-800 rounded-2xl rounded-tl-sm px-3 py-2 inline-block max-w-xs">Hi! Ask me anything about the projects here. 👋</p></div>
      </div>
      <div class="p-3 border-t border-gray-700 flex gap-2">
        <input id="ci2" type="text" placeholder="Ask a question…" class="flex-1 bg-gray-800 text-sm text-white placeholder-gray-500 rounded-xl px-3 py-2 outline-none border border-gray-700 focus:border-indigo-500"/>
        <button id="cs" class="bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl px-3 py-2 transition-colors">
          <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"/></svg>
        </button>
      </div>
    </div>`;
  document.body.appendChild(w);

  const panel=document.getElementById('cp'), toggle=document.getElementById('ct'),
        chatI=document.getElementById('ci'), closeI=document.getElementById('cx'),
        input=document.getElementById('ci2'), send=document.getElementById('cs'), msgs=document.getElementById('cm');

  toggle.onclick = () => {
    const open = !panel.classList.contains('hidden');
    panel.classList.toggle('hidden',open); panel.classList.toggle('flex',!open);
    chatI.classList.toggle('hidden',!open); closeI.classList.toggle('hidden',open);
  };

  async function sendMsg() {
    const text = input.value.trim(); if (!text) return; input.value='';
    msgs.innerHTML += `<div class="flex justify-end"><p class="text-sm text-white bg-indigo-600 rounded-2xl rounded-tr-sm px-3 py-2 inline-block max-w-xs">${escHtml(text)}</p></div>`;
    const lid='l'+Date.now();
    msgs.innerHTML += `<div id="${lid}"><p class="text-sm text-gray-400 bg-gray-800 rounded-2xl px-3 py-2 inline-block">Thinking…</p></div>`;
    msgs.scrollTop = msgs.scrollHeight;
    try {
      const data = await api('/chatbot',{method:'POST',body:JSON.stringify({query:text})});
      document.getElementById(lid).outerHTML=`<div><div class="text-sm text-gray-300 bg-gray-800 rounded-2xl rounded-tl-sm px-3 py-2 inline-block max-w-xs leading-relaxed">${renderMarkdown(data.reply)}</div></div>`;
    } catch { document.getElementById(lid).outerHTML=`<div><p class="text-sm text-red-400 bg-gray-800 rounded-2xl px-3 py-2 inline-block">Something went wrong.</p></div>`; }
    msgs.scrollTop = msgs.scrollHeight;
  }

  send.onclick = sendMsg;
  input.onkeydown = e => { if(e.key==='Enter') sendMsg(); };
}
