// MangaSocial — Easter eggs & collection de personnages DJESSIM.
// Tout est cote client (localStorage), un dex par appareil.
(function () {
  // ---------- le roster des Djessim a collectionner ----------
  // r = rarete : 1 commun · 2 rare · 3 epique · 4 legendaire · 5 secret
  const DEX = [
    { id: 'djessim',      name: 'Djessim',            emoji: '🥷', r: 1, desc: 'Le ninja originel. Tout commence par lui.' },
    { id: 'chibi',        name: 'Chibi-Djessim',      emoji: '🐣', r: 1, desc: 'Mini version trop mignonne.' },
    { id: 'ronin',        name: 'Djessim Ronin',      emoji: '🗡️', r: 2, desc: 'Sabreur errant sans maitre.' },
    { id: 'kitsune',      name: 'Djessim Kitsune',    emoji: '🦊', r: 2, desc: 'Esprit renard a neuf queues.' },
    { id: 'mecha',        name: 'Mecha-Djessim',      emoji: '🤖', r: 3, desc: 'Pilote de robot geant. BEAM!' },
    { id: 'shinigami',    name: 'Djessim Shinigami',  emoji: '💀', r: 3, desc: 'Dieu de la mort. Carnet noir en main.' },
    { id: 'dragon',       name: 'Djessim Dragon',     emoji: '🐉', r: 4, desc: 'Forme draconique ultime.' },
    { id: 'kage',         name: 'Djessim Kage',       emoji: '👑', r: 4, desc: 'Le chef supreme du village.' },
    { id: 'sensei',       name: 'Sensei Djessim',     emoji: '🧙', r: 4, desc: 'Maitre legendaire aux 1000 techniques.' },
    { id: 'phantom',      name: 'Djessim Fantome',    emoji: '👻', r: 5, desc: 'Forme secrete. Tres peu l\'ont vu.' },
    { id: 'cosmic',       name: 'Djessim Cosmique',   emoji: '🌌', r: 5, desc: 'A transcende le manga lui-meme.' },
  ];
  const RARITY = {
    1: { label: 'COMMUN',     color: '#7a7a7a' },
    2: { label: 'RARE',       color: '#2a9d8f' },
    3: { label: 'EPIQUE',     color: '#6a4c93' },
    4: { label: 'LEGENDAIRE', color: '#e9a000' },
    5: { label: 'SECRET',     color: '#e63946' },
  };

  // ---------- stockage de la collection ----------
  const KEY = 'manga_dex';
  function owned() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function save(o) { localStorage.setItem(KEY, JSON.stringify(o)); }

  function grant(id, source) {
    const o = owned();
    const isNew = !o[id];
    o[id] = (o[id] || 0) + 1; // compte les doublons
    save(o);
    const d = DEX.find((x) => x.id === id);
    if (d) toast(d, isNew, source);
    updateBadge();
    return isNew;
  }
  // tire un perso selon la rarete (les rares sont... rares)
  function gachaRoll() {
    const weights = { 1: 50, 2: 28, 3: 14, 4: 6, 5: 2 };
    const pool = [];
    DEX.forEach((d) => { for (let i = 0; i < weights[d.r]; i++) pool.push(d.id); });
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // ---------- toast "perso debloque" ----------
  function toast(d, isNew, source) {
    const rar = RARITY[d.r];
    const el = document.createElement('div');
    el.className = 'dj-toast';
    el.style.setProperty('--rar', rar.color);
    el.innerHTML = `
      <div class="dj-toast-emoji">${d.emoji}</div>
      <div>
        <div class="dj-toast-top">${isNew ? '✦ NOUVEAU DJESSIM !' : 'DOUBLON'} <b>${rar.label}</b></div>
        <div class="dj-toast-name">${d.name}</div>
        <div class="dj-toast-src">${source || ''}</div>
      </div>`;
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 400); }, 3500);
  }

  // ---------- badge collection dans le header ----------
  function updateBadge() {
    const b = document.getElementById('dexBadge');
    if (b) {
      const n = Object.keys(owned()).length;
      b.textContent = `🎴 ${n}/${DEX.length}`;
    }
  }

  // ---------- la collection (modale "Dex") ----------
  function openDex() {
    const o = owned();
    const bg = document.getElementById('dexModal');
    const grid = document.getElementById('dexGrid');
    grid.innerHTML = '';
    DEX.forEach((d) => {
      const has = !!o[d.id];
      const rar = RARITY[d.r];
      const card = document.createElement('div');
      card.className = 'dj-card' + (has ? '' : ' locked');
      card.style.setProperty('--rar', rar.color);
      card.innerHTML = `
        <div class="dj-card-emoji">${has ? d.emoji : '❔'}</div>
        <div class="dj-card-name">${has ? d.name : '???'}</div>
        <div class="dj-card-rar">${rar.label}</div>
        ${has && o[d.id] > 1 ? `<div class="dj-card-x">x${o[d.id]}</div>` : ''}
        <div class="dj-card-desc">${has ? d.desc : 'Pas encore débloqué...'}</div>`;
      grid.appendChild(card);
    });
    const n = Object.keys(o).length;
    document.getElementById('dexCount').textContent = `${n} / ${DEX.length} Djessim collectionnés`;
    bg.classList.add('show');
  }

  // =========================================================
  //  EASTER EGGS — les declencheurs caches
  // =========================================================

  // EGG 1 — Konami code : ↑↑↓↓←→←→ B A  -> gacha garanti
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kIdx = 0;
  window.addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kIdx = (k === KONAMI[kIdx]) ? kIdx + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kIdx === KONAMI.length) {
      kIdx = 0;
      grant(gachaRoll(), 'Konami Code !');
    }
  });

  // EGG 2 — taper "djessim" n'importe ou -> gacha
  let typed = '';
  window.addEventListener('keydown', (e) => {
    if (e.target && /input|textarea/i.test(e.target.tagName)) return; // pas en train d'ecrire un post
    if (e.key.length !== 1) return;
    typed = (typed + e.key.toLowerCase()).slice(-7);
    if (typed === 'djessim') { typed = ''; grant(gachaRoll(), 'Mot magique tapé !'); }
  });

  // EGG 3 — cliquer 7 fois sur le logo -> gacha
  let logoClicks = 0, logoTimer = null;
  document.addEventListener('DOMContentLoaded', () => {
    const logo = document.querySelector('.logo');
    if (logo) logo.addEventListener('click', () => {
      logoClicks++;
      clearTimeout(logoTimer);
      logoTimer = setTimeout(() => { logoClicks = 0; }, 1500);
      if (logoClicks >= 7) { logoClicks = 0; grant(gachaRoll(), 'Logo secret !'); }
    });
  });

  // EGG 4 — premier post de la journee -> Chibi garanti (appele depuis app.js)
  window.DJESSIM_onFirstPost = function () {
    const today = new Date().toDateString();
    if (localStorage.getItem('manga_lastpost') !== today) {
      localStorage.setItem('manga_lastpost', today);
      setTimeout(() => grant('chibi', 'Premier post du jour !'), 600);
    }
  };

  // EGG 5 — uploader un fichier secret nommé "djessim.*" -> Phantom secret
  window.DJESSIM_checkUpload = function (filename) {
    if (/^djessim\./i.test(filename)) grant('phantom', 'Fichier secret djessim détecté !');
  };

  // =========================================================
  //  MINI-JEUX (chacun donne un gacha si on gagne)
  // =========================================================
  const games = {};

  // JEU 1 — Catch : attrape les Djessim qui tombent (30s, but: 15)
  games.catch = function (mount, done) {
    let score = 0, time = 30, alive = true;
    mount.innerHTML = `<div class="g-hud"><span id="gs">Score 0/15</span><span id="gt">⏱ 30</span></div><div class="g-area" id="garea"></div>`;
    const area = mount.querySelector('#garea');
    const ti = setInterval(() => { time--; mount.querySelector('#gt').textContent = '⏱ ' + time; if (time <= 0) end(); }, 1000);
    const spawn = setInterval(() => {
      if (!alive) return;
      const d = document.createElement('div');
      d.className = 'g-drop';
      d.textContent = Math.random() < 0.18 ? '💣' : '🥷';
      d.style.left = Math.random() * 88 + '%';
      d.style.animationDuration = (1.6 + Math.random()) + 's';
      d.onclick = () => {
        if (d.textContent === '💣') { d.remove(); end(); return; }
        score++; d.remove();
        mount.querySelector('#gs').textContent = `Score ${score}/15`;
        if (score >= 15) end();
      };
      area.appendChild(d);
      setTimeout(() => d.remove(), 2700);
    }, 650);
    function end() {
      if (!alive) return;
      alive = false; clearInterval(ti); clearInterval(spawn);
      done(score >= 15);
    }
  };

  // JEU 2 — Memory : retrouve les paires de Djessim
  games.memory = function (mount, done) {
    const set = ['🥷', '🦊', '🐉', '👑', '🤖', '💀'];
    const cards = [...set, ...set].sort(() => Math.random() - 0.5);
    let first = null, lock = false, found = 0;
    mount.innerHTML = `<div class="g-hud"><span>Trouve les 6 paires !</span></div><div class="g-mem" id="gmem"></div>`;
    const grid = mount.querySelector('#gmem');
    cards.forEach((c) => {
      const card = document.createElement('div');
      card.className = 'g-mcard'; card.dataset.v = c; card.textContent = '❔';
      card.onclick = () => {
        if (lock || card.classList.contains('flip')) return;
        card.textContent = c; card.classList.add('flip');
        if (!first) { first = card; return; }
        if (first.dataset.v === c) {
          found++; first = null;
          if (found === set.length) done(true);
        } else {
          lock = true;
          const a = first, b = card;
          setTimeout(() => { a.textContent = '❔'; b.textContent = '❔'; a.classList.remove('flip'); b.classList.remove('flip'); first = null; lock = false; }, 700);
        }
      };
      grid.appendChild(card);
    });
  };

  // JEU 3 — Reflexe : clique pile quand le Djessim s'illumine
  games.reflex = function (mount, done) {
    let round = 0, wins = 0;
    mount.innerHTML = `<div class="g-hud"><span id="gr">Manche 1/5</span></div><div class="g-reflex" id="grx">Attends le signal...</div>`;
    const box = mount.querySelector('#grx');
    let armed = false, tooEarly = false;
    function next() {
      round++;
      if (round > 5) { done(wins >= 4); return; }
      mount.querySelector('#gr').textContent = `Manche ${round}/5`;
      box.className = 'g-reflex'; box.textContent = 'Attends...'; armed = false; tooEarly = false;
      const wait = 800 + Math.random() * 2200;
      const t = setTimeout(() => { armed = true; box.classList.add('go'); box.textContent = '🥷 CLIQUE !'; }, wait);
      box.onclick = () => {
        if (tooEarly) return;
        if (!armed) { tooEarly = true; box.textContent = 'Trop tôt ! 💥'; clearTimeout(t); setTimeout(next, 800); return; }
        wins++; box.onclick = null; box.textContent = '✓'; setTimeout(next, 500);
      };
    }
    next();
  };

  const GAME_META = [
    { id: 'catch',  name: 'Attrape-Djessim', emoji: '🥷', desc: 'Attrape 15 ninjas, évite les bombes. (30s)' },
    { id: 'memory', name: 'Memory Manga',    emoji: '🎴', desc: 'Retrouve les 6 paires de Djessim.' },
    { id: 'reflex', name: 'Réflexe Ninja',   emoji: '⚡', desc: 'Clique au bon moment. 4 réussites sur 5.' },
  ];

  function openArcade() {
    document.getElementById('arcadeModal').classList.add('show');
    const list = document.getElementById('arcadeList');
    list.innerHTML = '';
    GAME_META.forEach((g) => {
      const last = localStorage.getItem('manga_game_' + g.id);
      const can = canPlay(g.id);
      const el = document.createElement('div');
      el.className = 'arc-item';
      el.innerHTML = `<div class="arc-emoji">${g.emoji}</div><div class="arc-meta"><b>${g.name}</b><span>${g.desc}</span><i>${can ? '🎁 Récompense dispo !' : '⏳ Revenez plus tard'}</i></div>`;
      el.onclick = () => { if (can) playGame(g.id); else flash(el); };
      list.appendChild(el);
    });
  }
  function flash(el) { el.animate([{ transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 200 }); }
  // 1 recompense par jeu toutes les 3 min (anti-farm leger)
  function canPlay(id) {
    const last = +localStorage.getItem('manga_game_' + id) || 0;
    return Date.now() - last > 3 * 60 * 1000;
  }
  function playGame(id) {
    const stage = document.getElementById('gameStage');
    const title = document.getElementById('gameTitle');
    const meta = GAME_META.find((g) => g.id === id);
    title.textContent = meta.emoji + ' ' + meta.name;
    document.getElementById('arcadeList').style.display = 'none';
    stage.style.display = 'block';
    games[id](stage, (won) => {
      stage.innerHTML = won
        ? '<div class="g-result win">🎉 GAGNÉ !<br>Tu reçois un Djessim mystère...</div>'
        : '<div class="g-result lose">💀 Perdu...<br>Réessaie !</div>';
      if (won) {
        localStorage.setItem('manga_game_' + id, Date.now());
        setTimeout(() => grant(gachaRoll(), meta.name), 700);
      }
      setTimeout(() => {
        stage.style.display = 'none';
        document.getElementById('arcadeList').style.display = '';
        title.textContent = '🕹️ ARCADE DJESSIM';
        openArcade();
      }, 2200);
    });
  }

  // ---------- expose ----------
  window.DJESSIM = { openDex, openArcade, updateBadge, grant, DEX };
  document.addEventListener('DOMContentLoaded', updateBadge);
})();
