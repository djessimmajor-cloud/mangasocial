// MangaSocial — frontend. Parle au serveur Node local.
const API = ''; // meme origine
let ME = localStorage.getItem('manga_me') || '';
let FOLLOWING = [];
let MODE = 'all';
let PENDING = []; // fichiers selectionnes mais pas encore postes

const $ = (s) => document.querySelector(s);
const feedEl = $('#feed');

// ---------- pseudo ----------
function openNameModal() {
  $('#modal').classList.add('show');
  $('#nameInput').value = ME;
  $('#nameInput').focus();
}
function setName(n) {
  n = (n || '').trim().slice(0, 40);
  if (!n) return;
  ME = n;
  localStorage.setItem('manga_me', ME);
  $('#meTag').textContent = '@' + ME;
  $('#modal').classList.remove('show');
  refresh();
}
$('#nameOk').onclick = () => setName($('#nameInput').value);
$('#nameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter') setName($('#nameInput').value); });
$('#meTag').onclick = openNameModal;

// ---------- boutons collection & arcade ----------
$('#dexBadge').onclick = () => window.DJESSIM && window.DJESSIM.openDex();
$('#arcadeBtn').onclick = () => window.DJESSIM && window.DJESSIM.openArcade();
document.querySelectorAll('.modal-close').forEach((c) => {
  c.onclick = () => document.getElementById(c.dataset.close).classList.remove('show');
});
document.querySelectorAll('.modal-bg').forEach((bg) => {
  bg.addEventListener('click', (e) => { if (e.target === bg && bg.id !== 'modal') bg.classList.remove('show'); });
});

// ---------- onglets ----------
document.querySelectorAll('.tab').forEach((t) => {
  t.onclick = () => {
    document.querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
    t.classList.add('active');
    MODE = t.dataset.mode;
    refresh();
  };
});

// ---------- selection fichiers ----------
$('#fileBtn').onclick = () => $('#fileInput').click();
$('#folderBtn').onclick = () => $('#folderInput').click();
$('#fileInput').onchange = (e) => addFiles(e.target.files);
$('#folderInput').onchange = (e) => addFiles(e.target.files);

function addFiles(fileList) {
  for (const f of fileList) {
    PENDING.push({ file: f, name: f.name, relPath: f.webkitRelativePath || f.name });
  }
  renderChips();
}
function renderChips() {
  const c = $('#chips');
  c.innerHTML = '';
  PENDING.forEach((p, i) => {
    const el = document.createElement('div');
    el.className = 'chip';
    el.innerHTML = `<b>${icoFor(p.name)}</b> ${esc(p.relPath)} <span style="cursor:pointer">✕</span>`;
    el.querySelector('span').onclick = () => { PENDING.splice(i, 1); renderChips(); };
    c.appendChild(el);
  });
}

// ---------- drag & drop (fichiers ET dossiers) ----------
const dropHint = $('#dropHint');
let dragDepth = 0;
window.addEventListener('dragenter', (e) => { e.preventDefault(); dragDepth++; dropHint.classList.add('show'); });
window.addEventListener('dragover', (e) => e.preventDefault());
window.addEventListener('dragleave', (e) => { dragDepth--; if (dragDepth <= 0) dropHint.classList.remove('show'); });
window.addEventListener('drop', async (e) => {
  e.preventDefault();
  dragDepth = 0; dropHint.classList.remove('show');
  const items = e.dataTransfer.items;
  if (items && items.length && items[0].webkitGetAsEntry) {
    for (const it of items) {
      const entry = it.webkitGetAsEntry();
      if (entry) await walkEntry(entry, '');
    }
    renderChips();
  } else {
    addFiles(e.dataTransfer.files);
  }
});
// parcours recursif d'un dossier deposé
function walkEntry(entry, prefix) {
  return new Promise((resolve) => {
    if (entry.isFile) {
      entry.file((f) => {
        PENDING.push({ file: f, name: f.name, relPath: prefix + f.name });
        resolve();
      });
    } else if (entry.isDirectory) {
      const reader = entry.createReader();
      reader.readEntries(async (entries) => {
        for (const child of entries) await walkEntry(child, prefix + entry.name + '/');
        resolve();
      });
    } else resolve();
  });
}

// ---------- envoi ----------
$('#sendBtn').onclick = async () => {
  if (!ME) { openNameModal(); return; }
  const text = $('#text').value.trim();
  if (!text && PENDING.length === 0) return;
  $('#sendBtn').disabled = true;
  $('#sendBtn').textContent = 'ENVOI...';

  const uploaded = [];
  for (const p of PENDING) {
    if (window.DJESSIM_checkUpload) window.DJESSIM_checkUpload(p.name); // egg fichier secret
    try {
      const r = await fetch(API + '/api/upload', {
        method: 'POST',
        headers: {
          'X-Filename': encodeURIComponent(p.name),
          'X-Relpath': encodeURIComponent(p.relPath),
        },
        body: p.file,
      });
      const j = await r.json();
      if (j.file) uploaded.push(j.file);
    } catch (err) { console.error(err); }
  }

  await fetch(API + '/api/post', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ author: ME, text, files: uploaded }),
  });

  if (window.DJESSIM_onFirstPost) window.DJESSIM_onFirstPost(); // egg premier post du jour
  $('#text').value = '';
  PENDING = [];
  renderChips();
  $('#sendBtn').disabled = false;
  $('#sendBtn').textContent = 'POSTER →';
  refresh();
};

// ---------- feed ----------
async function refresh() {
  const r = await fetch(`${API}/api/feed?user=${encodeURIComponent(ME)}&mode=${MODE}`);
  const { posts } = await r.json();
  if (ME) {
    const m = await fetch(`${API}/api/me?user=${encodeURIComponent(ME)}`).then((x) => x.json());
    FOLLOWING = m.following || [];
  }
  render(posts);
}

function render(posts) {
  if (!posts.length) {
    feedEl.innerHTML = '<div class="empty">Rien ici... sois le premier ! ✦</div>';
    return;
  }
  feedEl.innerHTML = '';
  posts.forEach((p) => feedEl.appendChild(postEl(p)));
}

function postEl(p) {
  const el = document.createElement('div');
  el.className = 'post';
  const isFollowing = FOLLOWING.includes(p.author);
  const canFollow = ME && p.author !== ME;

  el.innerHTML = `
    <div class="post-head">
      <div class="avatar">${(p.author[0] || '?').toUpperCase()}</div>
      <div>
        <div class="author">@${esc(p.author)}</div>
        <div class="time">${timeAgo(p.ts)}</div>
      </div>
      ${canFollow ? `<button class="btn follow-btn ${isFollowing ? 'on' : ''}">${isFollowing ? 'SUIVI ✓' : 'SUIVRE +'}</button>` : ''}
    </div>
    ${p.text ? `<div class="post-body">${linkify(esc(p.text))}</div>` : ''}
    <div class="attachments">${(p.files || []).map(attHtml).join('')}</div>
    <div class="post-foot">
      <button class="btn like-btn">❤ ${p.likes || 0}</button>
    </div>
  `;

  el.querySelector('.like-btn').onclick = async (e) => {
    const r = await fetch(API + '/api/like', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id }),
    }).then((x) => x.json());
    e.target.textContent = '❤ ' + r.likes;
  };

  const fb = el.querySelector('.follow-btn');
  if (fb) fb.onclick = async () => {
    const r = await fetch(API + '/api/follow', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user: ME, target: p.author }),
    }).then((x) => x.json());
    FOLLOWING = r.following || [];
    refresh();
  };

  return el;
}

// rendu d'un fichier attaché — preview selon le type, sinon telechargement
function attHtml(f) {
  // url directe Supabase (uploadée) ou fallback ancienne route locale
  const url = f.url || `${API}/api/file/${f.stored}`;
  const ext = (f.ext || '').toLowerCase();
  let preview = '';
  if (['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'].includes(ext)) {
    preview = `<div class="att-preview"><img src="${url}" loading="lazy" alt="${esc(f.name)}"></div>`;
  } else if (['.mp4', '.webm'].includes(ext)) {
    preview = `<div class="att-preview"><video src="${url}" controls></video></div>`;
  } else if (['.mp3', '.wav', '.ogg'].includes(ext)) {
    preview = `<div class="att-preview"><audio src="${url}" controls style="width:100%"></audio></div>`;
  }
  return `
    <div class="att">
      <div class="ico">${icoFor(f.name)}</div>
      <div class="meta">
        <div class="fname">${esc(f.name)}</div>
        <div class="fpath">${esc(f.relPath || '')} · ${human(f.size)}</div>
      </div>
      <a class="btn dl" href="${url}?dl=1" download="${esc(f.name)}">⬇</a>
    </div>${preview}`;
}

// ---------- utils ----------
function icoFor(name) {
  const e = (name.split('.').pop() || '').toLowerCase();
  const map = {
    png: '🖼️', jpg: '🖼️', jpeg: '🖼️', gif: '🖼️', webp: '🖼️', svg: '🖼️',
    mp4: '🎬', webm: '🎬', mov: '🎬', mp3: '🎵', wav: '🎵', ogg: '🎵',
    pdf: '📕', zip: '🗜️', rar: '🗜️', '7z': '🗜️',
    doc: '📄', docx: '📄', txt: '📄', md: '📄',
    js: '📜', py: '🐍', html: '🌐', css: '🎨', json: '🔧',
  };
  return map[e] || '📦';
}
function human(b) {
  if (!b && b !== 0) return '';
  const u = ['o', 'Ko', 'Mo', 'Go']; let i = 0;
  while (b >= 1024 && i < u.length - 1) { b /= 1024; i++; }
  return b.toFixed(b < 10 && i > 0 ? 1 : 0) + ' ' + u[i];
}
function esc(s) {
  return (s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function linkify(s) {
  return s.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
}
function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return 'à l\'instant';
  if (s < 3600) return Math.floor(s / 60) + ' min';
  if (s < 86400) return Math.floor(s / 3600) + ' h';
  return Math.floor(s / 86400) + ' j';
}

// ---------- demarrage ----------
// djessim cache #6 : message dans la console
console.log('%cMangaSocial ✦ codé par ジェッシム (djessim)', 'font-size:18px;font-weight:900;color:#e63946;text-shadow:2px 2px 0 #111');
if (ME) { $('#meTag').textContent = '@' + ME; $('#modal').classList.remove('show'); }
refresh();
setInterval(refresh, 4000); // sync auto entre appareils
