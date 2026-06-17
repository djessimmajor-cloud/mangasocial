// MangaSocial - serveur Node.js pur, zero dependance.
// Marche d'appareil en appareil sur le meme reseau WiFi.
// Lancer : node server.js  -> http://<ton-ip-locale>:3000
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const PUBLIC = path.join(ROOT, 'public');
const DATA_DIR = path.join(ROOT, 'data');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const DB_FILE = path.join(DATA_DIR, 'db.json');

// --- stockage simple sur disque ---
for (const d of [DATA_DIR, UPLOAD_DIR]) {
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
}
let db = { posts: [], users: {}, follows: {} };
if (fs.existsSync(DB_FILE)) {
  try { db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8')); } catch (e) {}
}
let saveTimer = null;
function save() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    fs.writeFile(DB_FILE, JSON.stringify(db), () => {});
  }, 200);
}

function id() { return crypto.randomBytes(8).toString('hex'); }
function now() { return Date.now(); }

// --- helpers HTTP ---
function json(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': '*',
    'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
  });
  res.end(body);
}

function readBody(req, cb, limit = 200 * 1024 * 1024) {
  const chunks = [];
  let size = 0;
  req.on('data', (c) => {
    size += c.length;
    if (size > limit) { req.destroy(); return; }
    chunks.push(c);
  });
  req.on('end', () => cb(Buffer.concat(chunks)));
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ico': 'image/x-icon',
  '.mp4': 'video/mp4', '.webm': 'video/webm', '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav', '.webp': 'image/webp', '.woff2': 'font/woff2',
};

function serveStatic(res, filePath) {
  fs.readFile(filePath, (err, data) => {
    if (err) { res.writeHead(404); res.end('404'); return; }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
}

// --- routes API ---
const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const p = url.pathname;

  if (req.method === 'OPTIONS') { json(res, 204, {}); return; }

  // GET feed (option : filtrer par auteurs suivis)
  if (p === '/api/feed' && req.method === 'GET') {
    const me = url.searchParams.get('user') || '';
    const mode = url.searchParams.get('mode') || 'all';
    let posts = db.posts.slice();
    if (mode === 'following' && me) {
      const set = new Set(db.follows[me] || []);
      set.add(me);
      posts = posts.filter((x) => set.has(x.author));
    }
    posts.sort((a, b) => b.ts - a.ts);
    return json(res, 200, { posts: posts.slice(0, 200) });
  }

  // POST nouveau message
  if (p === '/api/post' && req.method === 'POST') {
    return readBody(req, (buf) => {
      let body = {};
      try { body = JSON.parse(buf.toString('utf8')); } catch (e) {}
      const author = (body.author || 'anonyme').toString().slice(0, 40);
      const text = (body.text || '').toString().slice(0, 5000);
      const files = Array.isArray(body.files) ? body.files.slice(0, 50) : [];
      if (!text && files.length === 0) return json(res, 400, { error: 'vide' });
      const post = { id: id(), author, text, files, ts: now(), likes: 0 };
      db.posts.push(post);
      if (!db.users[author]) db.users[author] = { joined: now() };
      save();
      return json(res, 200, { post });
    });
  }

  // POST like
  if (p === '/api/like' && req.method === 'POST') {
    return readBody(req, (buf) => {
      let body = {};
      try { body = JSON.parse(buf.toString('utf8')); } catch (e) {}
      const post = db.posts.find((x) => x.id === body.id);
      if (post) { post.likes = (post.likes || 0) + 1; save(); }
      return json(res, 200, { likes: post ? post.likes : 0 });
    });
  }

  // POST follow / unfollow
  if (p === '/api/follow' && req.method === 'POST') {
    return readBody(req, (buf) => {
      let body = {};
      try { body = JSON.parse(buf.toString('utf8')); } catch (e) {}
      const me = (body.user || '').toString();
      const target = (body.target || '').toString();
      if (!me || !target || me === target) return json(res, 400, { error: 'bad' });
      if (!db.follows[me]) db.follows[me] = [];
      const i = db.follows[me].indexOf(target);
      if (i >= 0) db.follows[me].splice(i, 1);
      else db.follows[me].push(target);
      save();
      return json(res, 200, { following: db.follows[me] });
    });
  }

  // GET profil / qui je suis
  if (p === '/api/me' && req.method === 'GET') {
    const me = url.searchParams.get('user') || '';
    return json(res, 200, {
      following: db.follows[me] || [],
      users: Object.keys(db.users),
    });
  }

  // POST upload fichier (n'importe quel format). Le client envoie 1 fichier brut,
  // les metadonnees passent par les headers (nom + dossier relatif).
  if (p === '/api/upload' && req.method === 'POST') {
    return readBody(req, (buf) => {
      const rawName = decodeURIComponent(req.headers['x-filename'] || 'fichier');
      const relPath = decodeURIComponent(req.headers['x-relpath'] || rawName);
      const fileId = id();
      const safeExt = path.extname(rawName);
      const stored = fileId + safeExt;
      fs.writeFile(path.join(UPLOAD_DIR, stored), buf, (err) => {
        if (err) return json(res, 500, { error: 'write' });
        return json(res, 200, {
          file: {
            id: fileId, name: rawName, relPath,
            stored, size: buf.length, ext: safeExt.toLowerCase(),
          },
        });
      });
    });
  }

  // GET telechargement / preview d'un fichier uploade
  if (p.startsWith('/api/file/') && req.method === 'GET') {
    const stored = path.basename(p.slice('/api/file/'.length));
    const fp = path.join(UPLOAD_DIR, stored);
    if (!fp.startsWith(UPLOAD_DIR) || !fs.existsSync(fp)) {
      res.writeHead(404); return res.end('404');
    }
    const ext = path.extname(stored).toLowerCase();
    const dl = url.searchParams.get('dl');
    const headers = { 'Content-Type': MIME[ext] || 'application/octet-stream' };
    if (dl) headers['Content-Disposition'] = 'attachment';
    res.writeHead(200, headers);
    fs.createReadStream(fp).pipe(res);
    return;
  }

  // statique
  let file = p === '/' ? '/index.html' : p;
  const target = path.join(PUBLIC, path.normalize(file));
  if (!target.startsWith(PUBLIC)) { res.writeHead(403); return res.end('403'); }
  serveStatic(res, target);
});

server.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  let lan = 'localhost';
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      if (net.family === 'IPv4' && !net.internal) lan = net.address;
    }
  }
  console.log('\n  ╔══════════════════════════════════════╗');
  console.log('  ║   MANGASOCIAL  ✦  by djessim         ║');
  console.log('  ╚══════════════════════════════════════╝\n');
  console.log('  Sur cet appareil   : http://localhost:' + PORT);
  console.log('  Autres appareils   : http://' + lan + ':' + PORT);
  console.log('\n  (les autres doivent etre sur le meme WiFi)\n');
});
