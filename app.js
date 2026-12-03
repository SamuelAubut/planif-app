(function () {
  'use strict';
  var APP_VERSION = 'v2.0.1';
  var JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  var JOURS_C = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven'];
  var MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  var PALETTE = ['#2f6fed', '#e08a00', '#12a07a', '#8e5cf0', '#d6457a', '#0f9bb8', '#7a8a1a', '#c2410c'];
  var EV_LABEL = { th: 'Examen théorique', g1: 'Éval. pratique – groupe 1', g2: 'Éval. pratique – groupe 2', g3: 'Éval. pratique – groupe 3' };
  var EV_SHORT = { th: 'Examen', g1: 'Éval. G1', g2: 'Éval. G2', g3: 'Éval. G3' };
  var KIND_LABEL = { conge: 'Congé', ped: 'Journée pédagogique', float: 'Flottante tempête', recup: 'Récupération' };
  var ICONS = {
    today: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/></svg>',
    week: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>',
    month: '<svg viewBox="0 0 24 24"><rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 9h18M8 13h.01M12 13h.01M16 13h.01M8 17h.01M12 17h.01"/></svg>',
    course: '<svg viewBox="0 0 24 24"><path d="M4 5h11a3 3 0 0 1 3 3v11H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h6"/></svg>',
    stats: '<svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-7"/></svg>',
    team: '<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c2.4.2 4 1.9 4 4.5"/></svg>',
    search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>',
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
  };

  /* ---------- Réglages, données, modifications ---------- */
  // Durée d'un bloc (pauses comprises) pour 1, 2, 3 et 4 h ; au-delà de 4 h : +65 min par heure
  var DEF_SETTINGS = { group: 'all', amEnd: '11:50', pmStart: '13:00', durs: [60, 125, 200, 265], sheet: '' };
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var settings = Object.assign({}, DEF_SETTINGS, load('planif.settings', {}));
  var DATA = load('planif.data', null) || window.DEFAULT_DATA || null;
  var TEAM = load('planif.team', null);
  // Modifications de l'utilisateur : annulations, déplacements, ajouts, notes, heures
  function newED() { return { status: {}, move: {}, time: {}, note: {}, cnote: {}, adds: [], ts: {} }; }
  var ED = Object.assign(newED(), load('planif.edits', {}));

  /* ---------- Synchronisation entre appareils (Gist GitHub privé) ---------- */
  // Chaque modification est une « entrée » horodatée (id = type|clé). À la synchro, on garde l'entrée la plus récente
  // (les suppressions sont des entrées vides horodatées), ce qui fusionne proprement les changements de deux appareils.
  var SYNC_FILE = 'planif-sync.json', DAY = 864e5;
  var SYNC = Object.assign({ token: '', gistId: '', scope: '', scopeAt: 0, last: 0, err: '', skipScope: '' }, load('planif.sync', {}));
  function saveSync() { save('planif.sync', SYNC); }
  var lastFlat = {};
  function cfgVal() { return { amEnd: settings.amEnd, pmStart: settings.pmStart, durs: settings.durs.map(Number) }; }
  function flat(E) {
    var m = {};
    ['status', 'move', 'time', 'note', 'cnote'].forEach(function (k) { Object.keys(E[k] || {}).forEach(function (key) { m[k + '|' + key] = E[k][key]; }); });
    (E.adds || []).forEach(function (a) { m['add|' + a.id] = a; });
    m['cfg|times'] = cfgVal();
    return m;
  }
  function strmap(m) { var o = {}; Object.keys(m).forEach(function (k) { o[k] = JSON.stringify(m[k]); }); return o; }
  function vs(v) { return v === null || v === undefined ? '' : JSON.stringify(v); }
  function saveED() {
    var cur = flat(ED), t = Date.now(); ED.ts = ED.ts || {};
    Object.keys(cur).forEach(function (id) { if (lastFlat[id] !== JSON.stringify(cur[id])) ED.ts[id] = t; });
    Object.keys(lastFlat).forEach(function (id) { if (!(id in cur)) ED.ts[id] = t; });
    lastFlat = strmap(cur); save('planif.edits', ED); scheduleSync();
  }
  function resetED() { ED = newED(); lastFlat = strmap(flat(ED)); save('planif.edits', ED); }
  function migrateCnotes() {
    if (!DATA) return;
    ED.ts = ED.ts || {};
    Object.keys(ED.cnote).forEach(function (k) {
      var i = k.indexOf('|'), g = k.slice(0, i), nm = k.slice(i + 1), full = {};
      if (g.length > 8 || /^\d{4}/.test(g)) return; // déjà un code complet
      DATA.courses.forEach(function (c) { var cg = String(c.group).replace(/\s+/g, ''); if (c.name === nm && shortOf(cg) === g) full[cg] = 1; });
      var f = Object.keys(full); if (f.length !== 1) return;
      var nk = f[0] + '|' + nm; if (!(nk in ED.cnote)) ED.cnote[nk] = ED.cnote[k];
      delete ED.cnote[k]; ED.ts['cnote|' + k] = Date.now(); ED.ts['cnote|' + nk] = Date.now();
      save('planif.edits', ED);
    });
  }
  function initTs() {
    migrateCnotes();
    ED.ts = ED.ts || {};
    var cur = flat(ED), t = Date.now(), ch = false, def = JSON.stringify({ amEnd: DEF_SETTINGS.amEnd, pmStart: DEF_SETTINGS.pmStart, durs: DEF_SETTINGS.durs });
    Object.keys(cur).forEach(function (id) {
      if (ED.ts[id] != null) return;
      if (id === 'cfg|times' && JSON.stringify(cur[id]) === def) return;
      ED.ts[id] = t; ch = true;
    });
    lastFlat = strmap(cur); if (ch) save('planif.edits', ED);
  }
  function entriesOf(E) {
    var cur = flat(E), o = {}; E.ts = E.ts || {};
    Object.keys(cur).forEach(function (id) { o[id] = { t: E.ts[id] || 0, v: cur[id] }; });
    Object.keys(E.ts).forEach(function (id) { if (!(id in cur)) o[id] = { t: E.ts[id], v: null }; });
    return o;
  }
  function mergeEntries(L, R) {
    var out = {}, chL = false, chR = false, ids = {}, old = Date.now() - 90 * DAY;
    Object.keys(L).forEach(function (k) { ids[k] = 1; }); Object.keys(R).forEach(function (k) { ids[k] = 1; });
    Object.keys(ids).forEach(function (id) {
      var l = L[id], r = R[id], w = !r ? l : !l ? r : (l.t > r.t ? l : r);
      if (w.v === null && w.t < old) { if (l && l.v !== null) chL = true; if (r) chR = true; if (l && l.v === null) chL = true; return; } // vieilles suppressions : on les oublie
      out[id] = w;
      if (!l || vs(l.v) !== vs(w.v) || l.t !== w.t) chL = true;
      if (!r || vs(r.v) !== vs(w.v) || r.t !== w.t) chR = true;
    });
    return { out: out, chL: chL, chR: chR };
  }
  function applyMerged(out) {
    var E = newED(), cfg = null;
    Object.keys(out).forEach(function (id) {
      var e = out[id], i = id.indexOf('|'), k = id.slice(0, i), key = id.slice(i + 1);
      E.ts[id] = e.t; if (e.v === null) return;
      if (k === 'add') E.adds.push(e.v); else if (k === 'cfg') cfg = e.v; else if (E[k]) E[k][key] = e.v;
    });
    if (cfg && cfg.durs && cfg.durs.length === 4) {
      settings.amEnd = cfg.amEnd || settings.amEnd; settings.pmStart = cfg.pmStart || settings.pmStart; settings.durs = cfg.durs.map(Number); save('planif.settings', settings);
    }
    ED = E; lastFlat = strmap(flat(ED)); save('planif.edits', ED); reindex();
  }
  function scopeOf() { return DATA ? (DATA.sheet || settings.sheet) + '|' + (DATA.days.length ? DATA.days[0].date : '') : ''; }
  function SyncErr(msg, status, soft) { var e = new Error(msg); e.status = status; e.soft = soft; return e; }
  function gh(path, method, body) {
    return fetch('https://api.github.com' + path, {
      method: method || 'GET', cache: 'no-store',
      headers: Object.assign({ Authorization: 'Bearer ' + SYNC.token, Accept: 'application/vnd.github+json' }, body ? { 'Content-Type': 'application/json' } : {}),
      body: body ? JSON.stringify(body) : undefined
    }).then(function (r) {
      if (r.status === 401) throw SyncErr('Jeton refusé par GitHub : vérifie-le ou crée-en un nouveau.', 401);
      if (r.status === 403 || r.status === 429) throw SyncErr('GitHub limite les requêtes : réessaie plus tard.', r.status);
      if (r.status === 404) throw SyncErr('Introuvable', 404);
      if (!r.ok) throw SyncErr('Erreur GitHub ' + r.status, r.status);
      return r.json();
    }, function () { throw SyncErr('Hors ligne', 0); });
  }
  function docOf(g) {
    var f = g && g.files && g.files[SYNC_FILE]; if (!f) return {};
    try { return JSON.parse(f.content); } catch (x) { return {}; }
  }
  function getRemote() {
    function byList() {
      return gh('/gists?per_page=100').then(function (list) {
        var hit = null; list.forEach(function (g) { if (!hit && g.files && g.files[SYNC_FILE]) hit = g; });
        if (!hit) return null;
        return gh('/gists/' + hit.id).then(function (g) { SYNC.gistId = g.id; return { id: g.id, doc: docOf(g) }; });
      });
    }
    if (SYNC.gistId) return gh('/gists/' + SYNC.gistId).then(function (g) { return { id: g.id, doc: docOf(g) }; }, function (e) { if (e.status === 404) { SYNC.gistId = ''; return byList(); } throw e; });
    return byList();
  }
  var syncing = false, again = false, syncTimer = null, warned401 = false;
  function scheduleSync() {
    if (!SYNC.token || !DATA) return;
    clearTimeout(syncTimer); syncTimer = setTimeout(function () { syncNow(false); }, 2500);
  }
  function syncNow(manual) {
    if (!SYNC.token || !DATA) return;
    if (syncing) { again = true; return; }
    syncing = true; clearTimeout(syncTimer);
    var sc = scopeOf(), summary = '';
    if (SYNC.scope !== sc) { SYNC.scope = sc; SYNC.scopeAt = Date.now(); saveSync(); }
    getRemote().then(function (rem) {
      var doc = (rem && rem.doc) || {}, R = doc.entries || {}, L = entriesOf(ED), force = !rem, scopeAt = SYNC.scopeAt;
      if (doc.scope && doc.scope !== sc) {
        if ((doc.scopeAt || 0) > SYNC.scopeAt) throw SyncErr('La synchronisation contient une autre planification (« ' + String(doc.scope).split('|')[0] + ' », début ' + String(doc.scope).split('|')[1] + '). Importe le dernier fichier Excel sur cet appareil.', 0, true);
        var has = Object.keys(R).some(function (id) { return R[id].v !== null && id.indexOf('cfg|') !== 0; }), tag = doc.scope + '|' + doc.scopeAt;
        if (has) {
          if (SYNC.skipScope === tag) throw SyncErr('Synchro en pause : une ancienne planification est encore dans le Gist.', 0, true);
          if (!window.confirm('Le Gist de synchronisation contient les modifications d’une autre planification (début ' + String(doc.scope).split('|')[1] + '). Les remplacer par celles de cet appareil (début ' + sc.split('|')[1] + ') ?')) { SYNC.skipScope = tag; saveSync(); throw SyncErr('Synchro en pause : une ancienne planification est encore dans le Gist.', 0, true); }
        }
        R = {}; force = true;
      } else if (doc.scope === sc) scopeAt = doc.scopeAt || scopeAt;
      var m = mergeEntries(L, R);
      if (m.chL) { applyMerged(m.out); summary = 'modifications reçues'; }
      if (m.chR || force) {
        var nd = { app: 'planif-app', v: 1, scope: sc, scopeAt: scopeAt, updated: new Date().toISOString(), entries: m.out }, files = {}; files[SYNC_FILE] = { content: JSON.stringify(nd) };
        if (rem) return gh('/gists/' + rem.id, 'PATCH', { files: files }).then(function () { summary = (summary ? summary + ' et ' : '') + 'modifications envoyées'; });
        return gh('/gists', 'POST', { description: 'Mon horaire : synchronisation (ne pas modifier)', public: false, files: files }).then(function (g) { SYNC.gistId = g.id; summary = 'Gist privé créé'; });
      }
    }).then(function () {
      SYNC.last = Date.now(); SYNC.err = ''; saveSync(); syncing = false;
      if (manual) toast(summary ? 'Synchronisé : ' + summary + '.' : 'Déjà à jour.');
      afterSync(manual);
    }, function (e) {
      syncing = false; SYNC.err = e.message || 'Erreur de synchronisation'; saveSync();
      if (e.status === 401 && !warned401) { warned401 = true; toast(SYNC.err); }
      else if (manual) toast(SYNC.err);
      afterSync(manual);
    });
  }
  function afterSync(manual) {
    var ae = document.activeElement, typing = ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT');
    if (!typing && (manual || (!state.sheet && !state.edit && !state.search))) render();
    if (again) { again = false; syncNow(false); }
  }
  function syncLabel() {
    if (!SYNC.token) return '';
    var d = SYNC.last ? new Date(SYNC.last) : null;
    return ' · ☁ ' + (SYNC.err && SYNC.err !== 'Hors ligne' ? 'erreur' : d ? pad(d.getHours()) + ':' + pad(d.getMinutes()) : '…');
  }
  function syncStatus() {
    var d = SYNC.last ? new Date(SYNC.last) : null, t = d ? (iso(d) === iso(new Date()) ? '' : shortDate(iso(d)) + ' à ') + pad(d.getHours()) + ' h ' + pad(d.getMinutes()) : '';
    return SYNC.err ? '⚠ ' + SYNC.err + (t ? ' (dernière synchro : ' + t + ')' : '') : t ? 'Dernière synchro : ' + t + '.' : 'Pas encore synchronisé.';
  }
  function syncConnect() {
    var el = document.getElementById('sync-tok'), tok = el ? el.value.trim() : '';
    if (!tok) return toast('Colle ton jeton GitHub.');
    var prev = SYNC.token; SYNC.token = tok;
    gh('/gists?per_page=1').then(function () {
      SYNC.err = ''; SYNC.gistId = ''; SYNC.scope = scopeOf(); SYNC.scopeAt = Date.now(); SYNC.skipScope = ''; warned401 = false; saveSync();
      state.syncForm = false; render(); toast('Connecté à GitHub.'); syncNow(true);
    }, function (e) { SYNC.token = prev; toast(e.status === 401 ? 'Jeton refusé par GitHub. Vérifie qu’il a la permission « gist ».' : e.message); });
  }

  var qs = new URLSearchParams(location.search);
  function nowDate() {
    var d = new Date();
    if (qs.get('date')) {
      var p = qs.get('date').split('-'), t = (qs.get('t') || '09:00').split(':');
      d = new Date(+p[0], +p[1] - 1, +p[2], +t[0], +t[1] || 0);
    }
    return d;
  }

  /* ---------- Utilitaires ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function mondayOf(d) { var wd = (d.getDay() + 6) % 7; return addDays(d, -wd); }
  function fmtNum(n) { return (Math.round(n * 10) / 10).toString().replace('.', ','); }
  function fmtH(n) { return fmtNum(n) + ' h'; }
  function longDate(d) { return JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]; }
  var MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function shortDate(s) { var d = parse(s); return JOURS[d.getDay()].slice(0, 3) + '. ' + d.getDate() + ' ' + MOIS_C[d.getMonth()]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plural(n, a, b) { return n > 1 ? b : a; }
  function toMin(t) { var p = t.split(':'); return +p[0] * 60 + +p[1]; }
  function fromMin(n) { n = Math.round(n); return pad(Math.floor(n / 60)) + ':' + pad(n % 60); }
  function fmtT(t) { var p = t.split(':'), m = p[1]; return (+p[0]) + ' h' + (m === '00' ? '' : ' ' + m); }
  function dur(h) {
    var D = settings.durs.map(Number);
    if (h <= 1) return D[0] * h;
    if (h >= 4) return D[3] + 65 * (h - 4);
    var lo = Math.floor(h), f = h - lo;
    return D[lo - 1] + (D[lo] - D[lo - 1]) * f;
  }

  var courseById = {}, colorByName = {};
  function shortOf(g) { return (String(g).match(/EL[CN]\d$/) || [g])[0]; }
  function indexCourses() {
    courseById = {}; colorByName = {};
    if (!DATA) return;
    // Deux groupes d'années différentes (ex. 2508ELC1 et 2608ELC1) ne doivent pas être confondus : on garde le code complet en cas de doublon
    var fulls = {};
    DATA.courses.forEach(function (c) { var g = String(c.group).replace(/\s+/g, ''), sh = shortOf(g); (fulls[sh] = fulls[sh] || {})[g] = 1; });
    var clash = Object.keys(fulls).some(function (k) { return Object.keys(fulls[k]).length > 1; });
    DATA.courses.forEach(function (c) { var g = String(c.group).replace(/\s+/g, ''), sh = shortOf(g); c.groupShort = clash ? g : sh; });
    if (settings.group !== 'all' && !DATA.courses.some(function (c) { return c.groupShort === settings.group; })) { settings.group = 'all'; save('planif.settings', settings); }
    var i = 0;
    DATA.courses.forEach(function (c) {
      courseById[c.id] = c;
      if (!(c.name in colorByName)) colorByName[c.name] = PALETTE[i++ % PALETTE.length];
      c.color = colorByName[c.name];
    });
  }

  /* ---------- Horaire effectif (planification + modifications) ---------- */
  var EFF = {}, EFFDAYS = [];
  function counted(s) { return s.st === 'ok'; }
  function buildEff() {
    EFF = {}; EFFDAYS = [];
    if (!DATA) return;
    function day(date) {
      if (!EFF[date]) EFF[date] = { date: date, kind: null, note: '', notes: { Am: '', Pm: '' }, slots: { Am: [], Pm: [] } };
      return EFF[date];
    }
    DATA.days.forEach(function (d) { var o = day(d.date); o.kind = d.kind; o.note = d.note; o.notes = d.notes; });
    DATA.days.forEach(function (d) {
      ['Am', 'Pm'].forEach(function (per) {
        d.slots[per].forEach(function (s) {
          var key = d.date + '|' + per + '|' + s.c, st = ED.status[key];
          var base = { c: s.c, h: s.h, ev: s.ev, key: key, date: d.date, per: per };
          if (st === 'cancel') day(d.date).slots[per].push(Object.assign(base, { st: 'cancel' }));
          else if (st === 'move' && ED.move[key]) {
            var m = ED.move[key];
            day(d.date).slots[per].push(Object.assign({}, base, { st: 'moved', to: m }));
            day(m.date).slots[m.per].push(Object.assign({}, base, { date: m.date, per: m.per, st: 'ok', from: { date: d.date, per: per } }));
          } else day(d.date).slots[per].push(Object.assign(base, { st: 'ok' }));
        });
      });
    });
    ED.adds.forEach(function (a) {
      if (!courseById[a.c]) return;
      day(a.date).slots[a.per].push({ c: a.c, h: a.h, ev: null, key: 'add:' + a.id, date: a.date, per: a.per, st: 'ok', added: true });
    });
    EFFDAYS = Object.keys(EFF).sort().map(function (k) { return EFF[k]; });
    // heures de début/fin et notes
    EFFDAYS.forEach(function (d) {
      ['Am', 'Pm'].forEach(function (per) {
        var list = d.slots[per].filter(function (s) { return s.st !== 'moved'; });
        var tot = list.reduce(function (a, s) { return a + s.h; }, 0);
        if (tot) {
          var D = dur(tot), start = per === 'Am' ? toMin(settings.amEnd) - D : toMin(settings.pmStart), cum = 0;
          list.forEach(function (s) {
            s.start = fromMin(start + D * cum / tot); cum += s.h; s.end = fromMin(start + D * cum / tot);
          });
        }
        d.slots[per].forEach(function (s) {
          if (s.st === 'moved') { s.start = s.end = ''; }
          var t = ED.time[s.key]; if (t && s.st !== 'moved') { s.start = t[0]; s.end = t[1]; s.manual = true; }
          if (ED.note[s.key]) s.note = ED.note[s.key];
        });
      });
    });
  }
  function reindex() { indexCourses(); buildEff(); }

  function visible(c) { return c && (settings.group === 'all' || c.groupShort === settings.group); }
  function slotsOf(day, per) { return ((day && day.slots[per]) || []).filter(function (s) { return visible(courseById[s.c]); }); }
  function cslots(day, per) { return slotsOf(day, per).filter(counted); }
  function hasCounted(day) { return day && (cslots(day, 'Am').length || cslots(day, 'Pm').length); }
  function toDate(dateISO, hhmm) { var p = hhmm.split(':'); var d = parse(dateISO); d.setHours(+p[0], +p[1], 0, 0); return d; }
  function slotState(s, now) {
    if (s.st !== 'ok') return 'off';
    if (toDate(s.date, s.end) <= now) return 'done';
    if (toDate(s.date, s.start) <= now) return 'now';
    return 'todo';
  }
  function groups() {
    var g = {}; if (DATA) DATA.courses.forEach(function (c) { g[c.groupShort] = 1; });
    return Object.keys(g).sort();
  }
  function findSlot(key, ghost) {
    for (var i = 0; i < EFFDAYS.length; i++) {
      var d = EFFDAYS[i];
      for (var j = 0; j < 2; j++) {
        var per = j ? 'Pm' : 'Am', list = d.slots[per];
        for (var k = 0; k < list.length; k++) if (list[k].key === key && ((list[k].st === 'moved') === !!ghost)) return list[k];
      }
    }
    return null;
  }

  /* Statistiques par cours */
  function courseStats(now) {
    var st = {}, evAll = {};
    DATA.days.forEach(function (d) { ['Am', 'Pm'].forEach(function (per) { d.slots[per].forEach(function (s) { if (s.ev) evAll[s.c] = (evAll[s.c] || 0) + s.h; }); }); });
    DATA.courses.forEach(function (c) {
      var e = evAll[c.id] || 0;
      st[c.id] = { c: c, done: 0, todo: 0, nowH: 0, doneE: 0, todoE: 0, nowE: 0, evalTotal: e, teachTotal: Math.max(0, c.total - e), list: [], nLeft: 0, next: null, last: null };
    });
    EFFDAYS.forEach(function (d) {
      ['Am', 'Pm'].forEach(function (per) {
        d.slots[per].forEach(function (s) {
          var o = st[s.c]; if (!o || s.st === 'moved') return;
          var state = slotState(s, now);
          o.list.push({ date: s.date, per: per, h: s.h, ev: s.ev, state: state, s: s });
          if (state === 'off') return;
          o.last = s.date;
          if (state === 'done') { if (s.ev) o.doneE += s.h; else o.done += s.h; }
          else {
            if (s.ev) { if (state === 'now') o.nowE += s.h; else o.todoE += s.h; }
            else { if (state === 'now') o.nowH += s.h; else o.todo += s.h; }
            o.nLeft++; if (!o.next) o.next = s.date;
          }
        });
      });
    });
    return st;
  }

  /* ---------- État ---------- */
  var state = { syncForm: false, team: null, tab: 'today', weekStart: null, month: null, sel: null, open: null, sheet: false, edit: null, showMove: false, search: null };
  var now = nowDate();
  function resetNav() {
    var t = iso(now);
    state.weekStart = iso(mondayOf(parse(t)));
    state.month = t.slice(0, 7);
    state.sel = t;
    var old = state.team || {};
    state.team = { mode: old.mode || 'free', date: nextBizDay(t, 0), per: old.per || 'day', only: !!old.only, sel: old.sel || {}, fper: old.fper || 'Am', grp: old.grp || '', hsel: old.hsel || '', hws: old.hws || state.weekStart };
  }
  function nextBizDay(dateISO, dir) {
    var d = parse(dateISO); if (dir) d = addDays(d, dir);
    while (d.getDay() === 0 || d.getDay() === 6) d = addDays(d, dir < 0 ? -1 : 1);
    return iso(d);
  }
  resetNav();
  reindex();
  initTs();

  /* ---------- Éléments de rendu ---------- */
  function slotChips(s, stt) {
    return '<span class="chip">' + esc(courseById[s.c].groupShort) + '</span>' +
      (s.ev ? '<span class="chip ev">' + EV_LABEL[s.ev] + '</span>' : '') +
      (s.st === 'cancel' ? '<span class="chip bad">Annulée</span>' : '') +
      (s.st === 'moved' ? '<span class="chip mv">Déplacée au ' + shortDate(s.to.date) + (s.to.per === 'Am' ? ' (matin)' : ' (après-midi)') + '</span>' : '') +
      (s.from ? '<span class="chip mv">Déplacée depuis le ' + shortDate(s.from.date) + '</span>' : '') +
      (s.added ? '<span class="chip mv">Ajoutée</span>' : '') +
      (stt === 'now' ? '<span class="chip live">En cours</span>' : '');
  }
  function slotCard(s, nowD) {
    var c = courseById[s.c], stt = slotState(s, nowD);
    var when = s.st === 'moved' ? '' : fmtT(s.start) + ' – ' + fmtT(s.end);
    return '<div class="slot ' + (stt === 'done' ? 'done ' : stt === 'now' ? 'now ' : '') + (s.st !== 'ok' ? 'off' : '') + '" style="--c:' + c.color + '" data-a="slot" data-k="' + esc(s.key) + '" data-g="' + (s.st === 'moved' ? 1 : 0) + '">' +
      '<div class="when"><b>' + (s.per === 'Am' ? 'Matin' : 'Après-midi') + '</b>' + when + '</div>' +
      '<div class="what"><div class="t">' + esc(c.name) + '</div><div>' + slotChips(s, stt) + '</div>' +
      (s.manual ? '' : '') + (s.note ? '<div class="snote">' + esc(s.note) + '</div>' : '') + '</div>' +
      '<div class="hrs">' + fmtH(s.h) + '</div></div>';
  }
  function slotRow(s) {
    var c = courseById[s.c];
    return '<div class="r' + (s.st !== 'ok' ? ' off' : '') + '" data-a="slot" data-k="' + esc(s.key) + '" data-g="' + (s.st === 'moved' ? 1 : 0) + '"><em>' + (s.per === 'Am' ? 'AM' : 'PM') + '</em><span class="dot" style="--c:' + c.color + '"></span>' +
      '<span style="flex:1">' + esc(c.name) + ' ' + slotChips(s) + (s.note ? '<div class="snote">' + esc(s.note) + '</div>' : '') + '</span><b>' + fmtH(s.h) + '</b></div>';
  }
  function addBtn(date) { return '<button class="btn alt addbtn" data-a="add" data-v="' + date + '">+ Ajouter une séance</button>'; }
  function dayBlock(dateISO, nowD) {
    var d = EFF[dateISO], out = '', any = false;
    if (d) ['Am', 'Pm'].forEach(function (per) {
      slotsOf(d, per).forEach(function (s) { any = true; out += slotCard(s, nowD); });
      if (d.notes[per]) out += '<div class="note" style="margin:-2px 4px 6px">' + (per === 'Am' ? 'Matin' : 'Après-midi') + ' : ' + esc(d.notes[per]) + '</div>';
    });
    if (d && d.kind && !any) out = '<div class="banner ' + d.kind + '">' + esc(d.note || KIND_LABEL[d.kind]) + (d.note && d.note !== KIND_LABEL[d.kind] ? '<div class="note">' + KIND_LABEL[d.kind] + '</div>' : '') + '</div>';
    else if (!any) out = '<div class="banner none">Aucune séance prévue' + (d && d.note ? ' — ' + esc(d.note) : '') + '.</div>';
    return out + addBtn(dateISO);
  }
  function nextTeachingDays(fromISO, n) {
    var arr = [];
    EFFDAYS.forEach(function (d) { if (d.date > fromISO && hasCounted(d) && arr.length < n) arr.push(d.date); });
    return arr;
  }
  function filterBar() {
    var gs = groups();
    if (gs.length < 2) return '';
    var h = '<div class="seg" style="margin:4px 0 4px">';
    [['all', 'Tous']].concat(gs.map(function (g) { return [g, g]; })).forEach(function (p) {
      h += '<button data-a="group" data-v="' + p[0] + '" class="' + (settings.group === p[0] ? 'on' : '') + '">' + p[1] + '</button>';
    });
    return h + '</div>';
  }
  function top(title, sub) {
    return '<div class="top"><div><h1>' + title + '</h1><div class="sub">' + sub + '</div></div>' +
      '<div class="tbtns"><button class="icon-btn" data-a="search" aria-label="Rechercher">' + ICONS.search + '</button><button class="icon-btn" data-a="settings" aria-label="Réglages">' + ICONS.gear + '</button></div></div>';
  }
  function cnKey(c) { return String(c.group).replace(/\s+/g, '') + '|' + c.name; }
  function remainingOf(o) { return Math.max(0, o.teachTotal - o.done); }
  function evalLeftOf(o) { return Math.max(0, o.evalTotal - o.doneE); }

  /* ---------- Écrans ---------- */
  function nextEval(fromISO) {
    var out = null;
    EFFDAYS.forEach(function (d) {
      if (out || d.date < fromISO) return;
      ['Am', 'Pm'].forEach(function (per) {
        cslots(d, per).forEach(function (s) { if (!out && s.ev && slotState(s, now) !== 'done') out = s; });
      });
    });
    return out;
  }
  function viewToday() {
    var t = iso(now), st = courseStats(now);
    var firstDate = EFFDAYS[0].date, wk = Math.floor((mondayOf(now) - mondayOf(parse(firstDate))) / (7 * 864e5)) + 1;
    var lastDay = EFFDAYS[EFFDAYS.length - 1].date;
    var daysLeft = Math.max(0, Math.round((parse(lastDay) - parse(t)) / 864e5));
    var teachLeft = EFFDAYS.filter(function (x) { return x.date >= t && hasCounted(x); }).length;
    var remH = 0, remE = 0, unplaced = 0;
    DATA.courses.filter(visible).forEach(function (c) {
      var o = st[c.id]; remH += remainingOf(o); remE += evalLeftOf(o);
      unplaced += Math.max(0, remainingOf(o) - o.todo - o.nowH) + Math.max(0, evalLeftOf(o) - o.todoE - o.nowE);
    });
    var h = top(cap(longDate(now)), 'Semaine ' + wk + ' de la session' + (settings.group !== 'all' ? ' · ' + settings.group : ''));
    h += filterBar();
    h += '<div class="kpis"><div class="kpi"><b>' + fmtNum(remH) + '</b><span>h de cours à donner</span>' + (remE > 0 ? '<span class="sub2">+ ' + fmtNum(remE) + ' h d’éval.</span>' : '') + '</div>' +
      '<div class="kpi"><b>' + teachLeft + '</b><span>' + plural(teachLeft, 'jour de cours', 'jours de cours') + '</span></div>' +
      '<div class="kpi"><b>' + daysLeft + '</b><span>jours avant la fin</span></div></div>';
    if (unplaced > 0.05) h += '<div class="banner warn" data-a="tab" data-v="courses">⚠ ' + fmtH(unplaced) + ' à replacer : séances annulées ou déplacées sans nouvelle date. <u>Voir les cours</u></div>';
    var nEd = editCount(), lb = settings.lastBackup;
    if (nEd >= 3 && (!lb || (parse(iso(now)) - parse(lb)) / 864e5 > 14)) h += '<div class="banner warn" data-a="bkexp">💾 ' + nEd + ' modifications seulement sur cet appareil. <u>Sauvegarder</u></div>';
    h += '<div class="section-title">Aujourd’hui</div>' + dayBlock(t, now);
    var nx = nextTeachingDays(t, 4);
    if (nx.length) {
      h += '<div class="section-title">Prochaines séances</div>';
      nx.forEach(function (ds) {
        var day = EFF[ds], rows = '';
        ['Am', 'Pm'].forEach(function (per) { slotsOf(day, per).forEach(function (s) { rows += slotRow(s); }); });
        var dd = parse(ds);
        h += '<div class="day"><div class="dn"><span>' + JOURS[dd.getDay()].slice(0, 3) + '</span><b>' + dd.getDate() + '</b><span>' + MOIS_C[dd.getMonth()] + '</span></div><div class="rows">' + rows + '</div></div>';
      });
    }
    var ev = nextEval(t);
    if (ev) h += '<div class="card"><h2>Prochaine évaluation</h2><div class="list-row"><div><b>' + esc(courseById[ev.c].name) + '</b><small>' + esc(courseById[ev.c].groupShort) + ' · ' + EV_LABEL[ev.ev] + '</small></div><div style="text-align:right"><b>' + cap(shortDate(ev.date)) + '</b><small>' + (ev.per === 'Am' ? 'matin' : 'après-midi') + '</small></div></div></div>';
    return h + '<div class="ver">' + APP_VERSION + syncLabel() + '</div>';
  }

  function viewWeek() {
    var ws = parse(state.weekStart), we = addDays(ws, 4), t = iso(now);
    var h = top('Semaine', '') + filterBar();
    h += '<div class="nav"><button data-a="wk" data-v="-1">‹</button><div class="mid">' + ws.getDate() + ' ' + MOIS_C[ws.getMonth()] + ' – ' + we.getDate() + ' ' + MOIS_C[we.getMonth()] + '<small id="wkh"></small></div><button data-a="wk" data-v="0">Auj.</button><button data-a="wk" data-v="1">›</button></div>';
    var tot = 0, per = {};
    h += '<div class="wk5">';
    for (var i = 0; i < 5; i++) {
      var ds = iso(addDays(ws, i)), d = EFF[ds], dd = parse(ds), rows = '', any = false;
      ['Am', 'Pm'].forEach(function (p) {
        slotsOf(d, p).forEach(function (s) {
          any = true; rows += slotRow(s);
          if (counted(s)) { tot += s.h; per[s.c] = (per[s.c] || 0) + s.h; }
        });
        if (d && d.notes[p] && !(d.kind && !any)) rows += '<div class="note">' + (p === 'Am' ? 'AM' : 'PM') + ' : ' + esc(d.notes[p]) + '</div>';
      });
      var cls = 'day' + (ds === t ? ' today' : '') + (d && d.kind && !any ? ' off ' + d.kind : '');
      if (!any) rows = '<div class="empty">' + (d && d.kind ? esc(d.note || KIND_LABEL[d.kind]) : (d && d.note ? esc(d.note) : 'Pas de séance')) + '</div>' + (d && d.note && d.kind && d.note !== KIND_LABEL[d.kind] ? '<div class="note">' + KIND_LABEL[d.kind] + '</div>' : '');
      rows += '<div style="text-align:right"><button class="mini" data-a="add" data-v="' + ds + '">+ séance</button></div>';
      h += '<div class="' + cls + '"><div class="dn"><span>' + JOURS[dd.getDay()].slice(0, 3) + '</span><b>' + dd.getDate() + '</b></div><div class="rows">' + rows + '</div></div>';
    }
    h += '</div>';
    var sum = '';
    Object.keys(per).forEach(function (id) { var c = courseById[id]; sum += '<span style="--c:' + c.color + '"><i></i>' + esc(c.name.split(':')[0]) + ' ' + esc(c.groupShort) + ' · ' + fmtH(per[id]) + '</span>'; });
    h += '<div class="card"><h2>Total de la semaine : ' + fmtH(tot) + '</h2><div class="sum">' + (sum || 'Rien de prévu') + '</div></div>';
    return h;
  }

  function viewMonth() {
    var p = state.month.split('-'), y = +p[0], m = +p[1] - 1, t = iso(now);
    var h = top('Calendrier', '') + filterBar();
    h += '<div class="nav"><button data-a="mo" data-v="-1">‹</button><div class="mid">' + cap(MOIS[m]) + ' ' + y + '</div><button data-a="mo" data-v="0">Auj.</button><button data-a="mo" data-v="1">›</button></div>';
    h += '<div class="grid">' + JOURS_C.map(function (j) { return '<div class="h">' + j + '</div>'; }).join('');
    var first = new Date(y, m, 1), last = new Date(y, m + 1, 0), mTot = 0, d = mondayOf(first);
    while (d <= last) {
      if (d.getDay() >= 1 && d.getDay() <= 5) {
        var ds = iso(d), day = EFF[ds], bars = '', lbl = '', any = false;
        if (day) {
          ['Am', 'Pm'].forEach(function (per) {
            slotsOf(day, per).forEach(function (s) {
              if (s.st === 'moved') return;
              any = true; var c = courseById[s.c]; if (d.getMonth() === m && counted(s)) mTot += s.h;
              bars += '<i class="' + (s.st === 'cancel' ? 'x' : '') + '" style="--c:' + c.color + '">' + esc(c.name.split(/[ :’']/)[0]) + ' ' + fmtNum(s.h) + '</i>';
            });
          });
          if (!any && (day.kind || day.note)) lbl = '<div class="lbl">' + esc(day.note || KIND_LABEL[day.kind]) + '</div>';
        }
        h += '<div class="cell' + (d.getMonth() !== m ? ' out' : '') + (ds === t ? ' today' : '') + (ds === state.sel ? ' sel' : '') + (day && day.kind && !any ? ' off ' + day.kind : '') + '" data-a="sel" data-v="' + ds + '"><div class="n">' + d.getDate() + '</div><div class="bars">' + bars + '</div>' + lbl + '</div>';
      }
      d = addDays(d, 1);
    }
    h += '</div>';
    h += '<div class="section-title">' + cap(longDate(parse(state.sel))) + '</div>' + dayBlock(state.sel, now);
    h += '<div class="card"><h2>Total de ' + MOIS[m] + ' : ' + fmtH(mTot) + '</h2></div>';
    return h;
  }

  function viewCourses() {
    var st = courseStats(now), h = top('Cours', 'Heures restantes par cours') + filterBar();
    var arr = DATA.courses.filter(visible).map(function (c) { return st[c.id]; });
    function rank(o) { var left = remainingOf(o); return left <= 0 ? 2 : (o.done > 0 || o.nowH > 0 ? 0 : 1); }
    arr.sort(function (a, b) { return rank(a) - rank(b) || (a.next || 'z').localeCompare(b.next || 'z'); });
    var tot = 0, done = 0;
    var totT = 0, doneT = 0, totE = 0, doneE = 0;
    h += '<div class="cgrid">';
    arr.forEach(function (o) {
      var c = o.c, left = remainingOf(o), evLeft = evalLeftOf(o), total = o.teachTotal, pct = total ? Math.min(100, Math.round(o.done / total * 100)) : 0;
      totT += total; doneT += o.done; totE += o.evalTotal; doneE += o.doneE;
      var gap = Math.round(((o.todo + o.nowH) - left) * 10) / 10, gapE = Math.round(((o.todoE + o.nowE) - evLeft) * 10) / 10;
      var gapTxt = gap === 0 ? '<b class="badge-ok">OK</b>cours planifiés = restants' : gap < 0 ? '<b class="badge-warn">' + fmtH(-gap) + '</b>de cours à replacer' : '<b class="badge-warn">+' + fmtH(gap) + '</b>de cours en trop';
      var finished = left <= 0 && evLeft <= 0;
      h += '<div class="card course" style="--c:' + c.color + '" data-a="open" data-v="' + c.id + '">' +
        '<div class="head"><div><div class="name">' + esc(c.name) + '</div><div class="meta"><span class="chip">' + esc(c.groupShort) + '</span> ' + esc(c.ministry) + ' · module ' + esc(c.module) + '</div></div>' +
        '<div class="big">' + (finished ? '<b style="color:var(--ok)">✓</b><span>terminé</span>' : left <= 0 ? '<b style="color:var(--ok)">✓</b><span>cours donnés</span>' : '<b>' + fmtNum(left) + '</b><span>h de cours restantes</span>') + '</div></div>' +
        '<div class="prog"><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
        (ED.cnote[cnKey(c)] && state.open !== c.id ? '<div class="snote">📝 ' + esc(ED.cnote[cnKey(c)]) + '</div>' : '') +
        '<div class="stats"><div><b>' + fmtH(o.done) + '</b>données (' + pct + ' %)</div><div><b>' + fmtH(total) + '</b>de cours (hors éval.)</div>' +
        '<div><b>' + (o.next ? cap(shortDate(o.next)) : '—') + '</b>prochaine séance</div></div>' +
        (o.evalTotal ? '<div class="evbox"><div><b>Évaluations</b> : ' + fmtH(o.doneE) + ' faites sur ' + fmtH(o.evalTotal) + (evLeft > 0 ? ' · <b>' + fmtH(evLeft) + ' restantes</b>' : ' · <span class="badge-ok">terminées</span>') + '</div>' +
          (gapE !== 0 ? '<div class="badge-warn" style="font-size:12px;margin-top:2px">' + (gapE < 0 ? fmtH(-gapE) + ' d’évaluation à replacer' : '+' + fmtH(gapE) + ' d’évaluation en trop') + '</div>' : '') + '</div>' : '') +
        '<div class="stats" style="margin-top:6px"><div><b>' + o.nLeft + '</b>' + plural(o.nLeft, 'séance restante', 'séances restantes') + '</div>' +
        '<div><b>' + (o.last ? cap(shortDate(o.last)) : '—') + '</b>dernière séance</div><div>' + gapTxt + '</div></div>';
      if (state.open === c.id) {
        h += '<div data-a="stop" class="cnote"><label>Note du cours</label><textarea data-cn="' + esc(cnKey(c)) + '" rows="3" placeholder="Idées, matériel à commander, points à reprendre avec le groupe…">' + esc(ED.cnote[cnKey(c)] || '') + '</textarea></div>';
        h += '<div class="sessions">';
        var nxDone = false;
        o.list.forEach(function (s) {
          var isNext = !nxDone && s.state !== 'done' && s.state !== 'off'; if (isNext) nxDone = true;
          h += '<div class="' + (s.state === 'done' ? 'd' : s.state === 'off' ? 'x' : (isNext ? 'nx' : '')) + '" data-a="slot" data-k="' + esc(s.s.key) + '" data-g="0"><span>' + cap(shortDate(s.date)) + ' · ' + (s.per === 'Am' ? 'matin' : 'après-midi') + (s.ev ? ' · ' + EV_SHORT[s.ev] : '') + (s.s.st === 'cancel' ? ' · annulée' : '') + (s.s.note ? ' · 📝' : '') + '</span><span>' + fmtH(s.h) + '</span></div>';
        });
        h += '</div>';
      }
      h += '</div>';
    });
    h += '</div>';
    var cell = function (v, l) { return '<div><b style="color:var(--ink);font-size:15px;display:block">' + v + '</b>' + l + '</div>'; };
    h += '<div class="card"><h2>Ensemble — cours</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);font-size:12px;color:var(--muted)">' + cell(fmtH(doneT), 'données') + cell(fmtH(Math.max(0, totT - doneT)), 'restantes') + cell(fmtH(totT), 'au total') + '</div>' +
      '<h2 style="margin-top:12px">Ensemble — évaluations</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);font-size:12px;color:var(--muted)">' + cell(fmtH(doneE), 'faites') + cell(fmtH(Math.max(0, totE - doneE)), 'restantes') + cell(fmtH(totE), 'au total') + '</div></div>';
    return h;
  }

  function viewStats() {
    var h = top('Bilan', 'Charge par semaine et jalons') + filterBar();
    var weeks = {};
    EFFDAYS.forEach(function (d) {
      var wk = iso(mondayOf(parse(d.date)));
      ['Am', 'Pm'].forEach(function (per) { cslots(d, per).forEach(function (s) { weeks[wk] = weeks[wk] || {}; weeks[wk][s.c] = (weeks[wk][s.c] || 0) + s.h; }); });
    });
    var keys = Object.keys(weeks).sort();
    if (!keys.length) return h + '<div class="card">Aucune séance à afficher.</div>';
    var all = []; for (var k = parse(keys[0]); k <= parse(keys[keys.length - 1]); k = addDays(k, 7)) all.push(iso(k));
    var max = 10; all.forEach(function (k) { var s = 0, w = weeks[k] || {}; Object.keys(w).forEach(function (id) { s += w[id]; }); max = Math.max(max, s); });
    var W = 640, H = 190, bw = W / all.length, svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '">', thisWk = iso(mondayOf(now));
    [0.5, 1].forEach(function (f) { var y = 20 + (H - 44) * (1 - f); svg += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)"/>'; });
    all.forEach(function (k, i) {
      var w = weeks[k] || {}, y = H - 24, x = i * bw + 2, sum = 0;
      Object.keys(w).forEach(function (id) {
        var hh = w[id] / max * (H - 44); y -= hh; sum += w[id];
        svg += '<rect x="' + x + '" y="' + y + '" width="' + (bw - 4) + '" height="' + hh + '" fill="' + courseById[id].color + '" rx="2"/>';
      });
      if (sum) svg += '<text x="' + (x + (bw - 4) / 2) + '" y="' + (y - 4) + '" font-size="10" text-anchor="middle" fill="var(--ink)">' + fmtNum(sum) + '</text>';
      if (k === thisWk) svg += '<rect x="' + (x - 1) + '" y="14" width="' + (bw - 2) + '" height="' + (H - 36) + '" fill="none" stroke="var(--accent)" stroke-width="2" rx="4" stroke-dasharray="4 3"/>';
      if (i % 2 === 0 || all.length < 14) svg += '<text x="' + (x + (bw - 4) / 2) + '" y="' + (H - 8) + '" font-size="9" text-anchor="middle" fill="var(--muted)">' + parse(k).getDate() + '/' + (parse(k).getMonth() + 1) + '</text>';
    });
    h += '<div class="card"><h2>Heures par semaine (lundi de la semaine)</h2>' + svg + '</div>';
    var legend = '', seen = {};
    DATA.courses.filter(visible).forEach(function (c) { if (seen[c.name]) return; seen[c.name] = 1; legend += '<span style="--c:' + c.color + '"><i></i>' + esc(c.name) + '</span>'; });
    h += '<div class="card"><div class="sum">' + legend + '</div></div>';
    var t = iso(now), items = [];
    EFFDAYS.forEach(function (d) {
      if (d.date < t) return;
      ['Am', 'Pm'].forEach(function (per) { cslots(d, per).forEach(function (s) { if (s.ev) items.push({ d: d.date, t: courseById[s.c].name + ' (' + courseById[s.c].groupShort + ')', s: EV_LABEL[s.ev] + ' · ' + (per === 'Am' ? 'matin' : 'après-midi') }); }); });
      if (!hasCounted(d) && (d.kind || d.note)) items.push({ d: d.date, t: d.note || KIND_LABEL[d.kind], s: d.note && d.kind ? KIND_LABEL[d.kind] : '' });
    });
    h += '<div class="card"><h2>À venir : évaluations et congés</h2>';
    if (!items.length) h += '<div class="note">Rien à signaler.</div>';
    items.slice(0, 30).forEach(function (it) {
      var dd = Math.round((parse(it.d) - parse(t)) / 864e5);
      h += '<div class="list-row"><div><b>' + esc(it.t) + '</b><small>' + esc(it.s) + '</small></div><div style="text-align:right"><b>' + cap(shortDate(it.d)) + '</b><small>' + (dd === 0 ? 'aujourd’hui' : dd === 1 ? 'demain' : 'dans ' + dd + ' jours') + '</small></div></div>';
    });
    return h + '</div>';
  }


  /* ---------- Équipe : qui est libre ? ---------- */
  function busyList(kind, name, date, per) {
    if (kind === 't' && DATA && name === DATA.teacher) {
      var d = EFF[date], out = [];
      if (d) d.slots[per].forEach(function (s) { var c = courseById[s.c]; if (counted(s) && c) out.push([c.name + ' · ' + c.group, s.h]); });
      return out;
    }
    var m = TEAM[kind === 't' ? 'teachers' : 'groups'][name], e = m && m[date];
    return e ? e[per === 'Am' ? 0 : 1] : [];
  }
  function groupActive(name, date) {
    var m = TEAM.groups[name], lo = iso(addDays(parse(date), -60)), hi = iso(addDays(parse(date), 60));
    for (var k in m) if (k >= lo && k <= hi) return true;
    return false;
  }
  function calSet() {
    if (!DATA || !DATA.dates) return null;
    var o = {}; DATA.dates.forEach(function (d) { o[d] = 1; }); return o;
  }
  function teamEnd() {
    var mx = '';
    ['teachers', 'groups'].forEach(function (g) { for (var n in TEAM[g]) for (var k in TEAM[g][n]) if (k > mx) mx = k; });
    return mx;
  }
  function personRow(kind, name, date, pers) {
    var lines = '', freeN = 0;
    pers.forEach(function (p) {
      var b = busyList(kind, name, date, p);
      if (!b.length) freeN++;
      else lines += '<div class="pline"><b>' + (p === 'Am' ? 'Matin' : 'Après-midi') + '</b> ' + b.map(function (x) { return esc(x[0]) + ' (' + fmtH(x[1]) + ')'; }).join(' ; ') + '</div>';
    });
    var cls = freeN === pers.length ? 'free' : freeN === 0 ? 'busy' : 'part';
    var free = pers.filter(function (p) { return !busyList(kind, name, date, p).length; });
    var txt = cls === 'free' ? 'Libre' : cls === 'busy' ? 'Occupé' : 'Libre ' + (free[0] === 'Am' ? 'le matin' : 'l’après-midi');
    return { cls: cls, name: name, html: '<div class="prow ' + cls + '" data-a="hgo" data-k="' + esc(kind + ':' + name) + '" data-d="' + date + '" style="cursor:pointer"><div class="pmain"><div class="pname">' + esc(name) + (kind === 't' && DATA && name === DATA.teacher ? ' <span class="chip">toi</span>' : '') + '</div>' + lines + '</div><span class="pstat ' + cls + '">' + txt + '</span></div>' };
  }

  /* ---------- Équipe : heures restantes de tous les cours d'un groupe ---------- */
  function colorFor(name) {
    if (colorByName[name]) return colorByName[name];
    var x = 0; for (var i = 0; i < name.length; i++) x = (x * 31 + name.charCodeAt(i)) % 997;
    return PALETTE[x % PALETTE.length];
  }
  function slotEndedG(date, pi, h) {
    var t = iso(now);
    if (date < t) return true;
    if (date > t) return false;
    var end = pi === 0 ? toMin(settings.amEnd) : toMin(settings.pmStart) + dur(h);
    return now.getHours() * 60 + now.getMinutes() >= end;
  }
  function gcStats(gc) {
    var o = { done: 0, todo: 0, doneE: 0, todoE: 0, evalTotal: 0, next: null, last: null, nLeft: 0 };
    gc.sl.slice().sort(function (a, b) { return (a[0] + a[1]).localeCompare(b[0] + b[1]); }).forEach(function (s) {
      var ev = !!s[3]; if (ev) o.evalTotal += s[2];
      var ended = slotEndedG(s[0], s[1], s[2]);
      if (ended) { if (ev) o.doneE += s[2]; else o.done += s[2]; }
      else { if (ev) o.todoE += s[2]; else o.todo += s[2]; o.nLeft++; if (!o.next) o.next = s[0]; }
      o.last = s[0];
    });
    o.teachTotal = Math.max(0, gc.tot - o.evalTotal);
    return o;
  }
  function groupsView() {
    var T = state.team;
    if (!TEAM.gcourses) return '<div class="card"><p style="margin:0 0 12px">Les cours des groupes ne sont pas encore chargés. Réimporte ton fichier Excel (réglages, Importer).</p><button class="btn" data-a="pick">Importer mon fichier Excel</button></div>';
    var names = Object.keys(TEAM.gcourses).sort();
    var today = iso(now);
    names.sort(function (a, b) { return (groupActive(b, today) ? 1 : 0) - (groupActive(a, today) ? 1 : 0) || a.localeCompare(b); });
    if (!T.grp || names.indexOf(T.grp) < 0) {
      var mine = DATA && DATA.courses.length ? DATA.courses[DATA.courses.length - 1].group : '';
      T.grp = names.indexOf(mine) >= 0 ? mine : names[0];
    }
    var h = '<div class="row" style="border:0;padding:4px 0 8px"><label>Groupe</label><select data-a="tgrp">' + names.map(function (n) { return '<option value="' + esc(n) + '"' + (n === T.grp ? ' selected' : '') + '>' + esc(n) + (groupActive(n, today) ? '' : ' (inactif)') + '</option>'; }).join('') + '</select></div>';
    var list = (TEAM.gcourses[T.grp] || []).map(function (gc) { return { gc: gc, o: gcStats(gc) }; });
    list.sort(function (a, b) {
      var fa = a.o.nLeft === 0 ? 1 : 0, fb = b.o.nLeft === 0 ? 1 : 0;
      return fa - fb || (a.o.next || 'z').localeCompare(b.o.next || 'z') || a.gc.n.localeCompare(b.gc.n);
    });
    var tc = 0, dc = 0, te = 0, de = 0;
    h += '<div class="cgrid">';
    list.forEach(function (it) {
      var gc = it.gc, o = it.o, left = Math.max(0, o.teachTotal - o.done), evLeft = Math.max(0, o.evalTotal - o.doneE);
      var pct = o.teachTotal ? Math.min(100, Math.round(o.done / o.teachTotal * 100)) : 0, fin = left <= 0 && evLeft <= 0;
      tc += o.teachTotal; dc += o.done; te += o.evalTotal; de += o.doneE;
      var gap = Math.round(((o.todo) - left) * 10) / 10;
      h += '<div class="card course" style="--c:' + colorFor(gc.n) + ';cursor:default"><div class="head"><div><div class="name">' + esc(gc.n) + '</div><div class="meta">' + esc(gc.t || 'Enseignant non indiqué') + (gc.k ? ' · ' + esc(gc.k) : '') + '</div></div>' +
        '<div class="big">' + (fin ? '<b style="color:var(--ok)">✓</b><span>terminé</span>' : left <= 0 ? '<b style="color:var(--ok)">✓</b><span>cours donnés</span>' : '<b>' + fmtNum(left) + '</b><span>h de cours restantes</span>') + '</div></div>' +
        '<div class="prog"><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="stats"><div><b>' + fmtH(o.done) + '</b>données (' + pct + ' %)</div><div><b>' + fmtH(o.teachTotal) + '</b>de cours (hors éval.)</div><div><b>' + (o.next ? cap(shortDate(o.next)) : '—') + '</b>prochaine séance</div></div>' +
        (o.evalTotal ? '<div class="evbox"><b>Évaluations</b> : ' + fmtH(o.doneE) + ' faites sur ' + fmtH(o.evalTotal) + (evLeft > 0 ? ' · <b>' + fmtH(evLeft) + ' restantes</b>' : ' · <span class="badge-ok">terminées</span>') + '</div>' : '') +
        (gap !== 0 ? '<div class="badge-warn" style="font-size:12px;margin-top:8px">' + (gap < 0 ? fmtH(-gap) + ' de cours pas encore planifiées' : '+' + fmtH(gap) + ' de cours planifiées en trop') + '</div>' : '') +
        '</div>';
    });
    h += '</div>';
    if (!list.length) h += '<div class="banner none">Aucun cours trouvé pour ce groupe.</div>';
    else {
      var cell = function (v, l) { return '<div><b style="color:var(--ink);font-size:15px;display:block">' + v + '</b>' + l + '</div>'; };
      h += '<div class="card"><h2>Groupe ' + esc(T.grp) + ' — cours</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);font-size:12px;color:var(--muted)">' + cell(fmtH(dc), 'données') + cell(fmtH(Math.max(0, tc - dc)), 'restantes') + cell(fmtH(tc), 'au total') + '</div>' +
        '<h2 style="margin-top:12px">Groupe ' + esc(T.grp) + ' — évaluations</h2><div style="display:grid;grid-template-columns:repeat(3,1fr);font-size:12px;color:var(--muted)">' + cell(fmtH(de), 'faites') + cell(fmtH(Math.max(0, te - de)), 'restantes') + cell(fmtH(te), 'au total') + '</div></div>';
    }
    return h;
  }

  /* ---------- Équipe : horaire de la semaine d'un enseignant ou d'un groupe ---------- */
  function horaireView(tn, gn) {
    var T = state.team;
    if (!T.hsel) T.hsel = DATA && DATA.teacher ? 't:' + DATA.teacher : (tn[0] ? 't:' + tn[0] : '');
    var kind = T.hsel.charAt(0), name = T.hsel.slice(2), ws = parse(T.hws), we = addDays(ws, 4), t = iso(now);
    var opt = function (k, n) { var v = k + ':' + n; return '<option value="' + esc(v) + '"' + (v === T.hsel ? ' selected' : '') + '>' + esc(n) + (k === 't' && DATA && n === DATA.teacher ? ' (toi)' : '') + '</option>'; };
    var gl = gn.filter(function (n) { return groupActive(n, T.hws) || n === name; });
    var h = '<div class="row" style="border:0;padding:4px 0 8px"><label>Voir l’horaire de</label><select data-a="hsel"><optgroup label="Enseignants">' + tn.map(function (n) { return opt('t', n); }).join('') + '</optgroup><optgroup label="Groupes">' + gl.map(function (n) { return opt('g', n); }).join('') + '</optgroup></select></div>';
    var tot = 0, rowsH = '', cal = calSet();
    for (var i = 0; i < 5; i++) {
      var ds = iso(addDays(ws, i)), dd = parse(ds), d = EFF[ds], rows = '', any = false;
      ['Am', 'Pm'].forEach(function (per) {
        var b = busyList(kind, name, ds, per);
        b.forEach(function (x) { any = true; tot += x[1]; rows += '<div class="r"><em>' + (per === 'Am' ? 'AM' : 'PM') + '</em><span style="flex:1">' + esc(x[0]) + '</span><b>' + fmtH(x[1]) + '</b></div>'; });
      });
      var off = d && d.kind && !any, outCal = cal && !cal[ds];
      if (!any) rows = '<div class="empty">' + (outCal ? 'Hors calendrier' : d && d.kind ? esc(d.note || KIND_LABEL[d.kind]) : 'Libre toute la journée') + '</div>';
      else {
        var amFree = !busyList(kind, name, ds, 'Am').length, pmFree = !busyList(kind, name, ds, 'Pm').length;
        if (amFree || pmFree) rows += '<div class="empty">Libre ' + (amFree ? 'le matin' : 'l’après-midi') + '</div>';
      }
      rowsH += '<div class="day' + (ds === t ? ' today' : '') + (off ? ' off ' + d.kind : '') + '"><div class="dn"><span>' + JOURS[dd.getDay()].slice(0, 3) + '</span><b>' + dd.getDate() + '</b></div><div class="rows">' + rows + '</div></div>';
    }
    h += '<div class="nav"><button data-a="hwk" data-v="-1">‹</button><div class="mid">' + ws.getDate() + ' ' + MOIS_C[ws.getMonth()] + ' – ' + we.getDate() + ' ' + MOIS_C[we.getMonth()] + '<small>' + fmtH(tot) + ' cette semaine</small></div><button data-a="hwk" data-v="0">Auj.</button><button data-a="hwk" data-v="1">›</button></div>';
    return h + '<div class="wk5">' + rowsH + '</div>';
  }

  function viewTeam() {
    var T = state.team, h = top('Équipe', 'Qui est libre, et quand');
    if (!TEAM) return h + '<div class="card"><h2>Horaires de l’équipe</h2><p style="margin:0 0 12px">Les horaires des autres enseignants et des groupes ne sont pas encore chargés. Réimporte ton fichier Excel : ils sont lus dans le même fichier, sur cet appareil seulement.</p><button class="btn" data-a="pick">Importer mon fichier Excel</button></div>';
    h += '<div class="seg seg4" style="margin:4px 0 8px"><button data-a="tmode" data-v="free" class="' + (T.mode === 'free' ? 'on' : '') + '">Libre ?</button><button data-a="tmode" data-v="find" class="' + (T.mode === 'find' ? 'on' : '') + '">Date commune</button><button data-a="tmode" data-v="groups" class="' + (T.mode === 'groups' ? 'on' : '') + '">Groupes</button><button data-a="tmode" data-v="horaire" class="' + (T.mode === 'horaire' ? 'on' : '') + '">Horaire</button></div>';
    var tn = Object.keys(TEAM.teachers).sort(function (a, b) { return a.localeCompare(b, 'fr'); });
    var gn = Object.keys(TEAM.groups).sort();
    if (T.mode === 'free') {
      var pers = T.per === 'day' ? ['Am', 'Pm'] : [T.per], day = EFF[T.date];
      h += '<div class="nav"><button data-a="tday" data-v="-1">‹</button><div class="mid"><input type="date" data-a="tdate" value="' + T.date + '"><small>' + cap(longDate(parse(T.date))) + '</small></div><button data-a="tday" data-v="0">Auj.</button><button data-a="tday" data-v="1">›</button></div>';
      h += '<div class="seg" style="margin:2px 0 8px"><button data-a="tper" data-v="day" class="' + (T.per === 'day' ? 'on' : '') + '">Journée</button><button data-a="tper" data-v="Am" class="' + (T.per === 'Am' ? 'on' : '') + '">Matin</button><button data-a="tper" data-v="Pm" class="' + (T.per === 'Pm' ? 'on' : '') + '">Après-midi</button></div>';
      if (calSet() && !calSet()[T.date]) h += '<div class="banner none">Aucune journée de cours à cette date (hors calendrier).</div>';
      if (day && day.kind) h += '<div class="banner ' + day.kind + '">' + esc(day.note || KIND_LABEL[day.kind]) + '</div>';
      h += '<label class="chk"><input type="checkbox" data-a="tonly"' + (T.only ? ' checked' : '') + '> Seulement les personnes libres</label>';
      [['Enseignants', tn.map(function (n) { return personRow('t', n, T.date, pers); })],
       ['Groupes', gn.filter(function (n) { return groupActive(n, T.date); }).map(function (n) { return personRow('g', n, T.date, pers); })]].forEach(function (sec) {
        var rows = sec[1], nf = rows.filter(function (r) { return r.cls === 'free'; }).length;
        rows.sort(function (a, b) { var o = { free: 0, part: 1, busy: 2 }; return o[a.cls] - o[b.cls] || a.name.localeCompare(b.name, 'fr'); });
        if (T.only) rows = rows.filter(function (r) { return r.cls !== 'busy'; });
        h += '<div class="section-title">' + sec[0] + ' — ' + nf + ' libre' + (nf > 1 ? 's' : '') + ' sur ' + sec[1].length + '</div><div class="card" style="padding:4px 14px">' + (rows.map(function (r) { return r.html; }).join('') || '<div class="note" style="padding:10px 0">Personne.</div>') + '</div>';
      });
    } else if (T.mode === 'groups') {
      h += groupsView();
    } else if (T.mode === 'horaire') {
      h += horaireView(tn, gn);
    } else {
      var chips = function (kind, arr) { return arr.map(function (n) { var k = kind + ':' + n; return '<button class="pick' + (T.sel[k] ? ' on' : '') + '" data-a="tsel" data-v="' + esc(k) + '">' + esc(n) + '</button>'; }).join(''); };
      h += '<div class="card"><h2>Qui doit être libre ?</h2><div class="picks">' + chips('t', tn) + '</div><div class="section-title" style="margin:10px 0 6px">Groupes</div><div class="picks">' + chips('g', gn.filter(function (n) { return groupActive(n, iso(now)); })) + '</div><div style="margin-top:8px"><button class="mini" data-a="tclear">Tout désélectionner</button></div></div>';
      h += '<div class="seg" style="margin:4px 0 8px"><button data-a="tfper" data-v="Am" class="' + (T.fper === 'Am' ? 'on' : '') + '">Matin</button><button data-a="tfper" data-v="Pm" class="' + (T.fper === 'Pm' ? 'on' : '') + '">Après-midi</button><button data-a="tfper" data-v="day" class="' + (T.fper === 'day' ? 'on' : '') + '">Journée entière</button></div>';
      var keys = Object.keys(T.sel).filter(function (k) { return T.sel[k]; });
      if (!keys.length) return h + '<div class="banner none">Choisis au moins une personne ou un groupe.</div>';
      var need = T.fper === 'day' ? ['Am', 'Pm'] : [T.fper], end = teamEnd(), res = [], inCalendar = calSet();
      for (var d = parse(iso(now)); iso(d) <= end && res.length < 40; d = addDays(d, 1)) {
        if (d.getDay() === 0 || d.getDay() === 6) continue;
        var ds = iso(d), dy = EFF[ds];
        if (dy && (dy.kind === 'conge' || dy.kind === 'ped')) continue;
        if (inCalendar && !inCalendar[ds]) continue;
        var ok = keys.every(function (k) { var kind = k.charAt(0), nm = k.slice(2); return need.every(function (p) { return !busyList(kind, nm, ds, p).length; }); });
        if (ok) res.push(ds);
      }
      h += '<div class="section-title">' + res.length + ' date' + (res.length > 1 ? 's' : '') + ' en commun' + (res.length === 40 ? ' (40 premières)' : '') + '</div>';
      if (!res.length) h += '<div class="banner none">Aucune date où tout le monde est libre jusqu’à la fin de la session.</div>';
      else h += '<div class="card" style="padding:4px 14px">' + res.map(function (ds) { var dd = Math.round((parse(ds) - parse(iso(now))) / 864e5); return '<div class="list-row" data-a="tgo" data-v="' + ds + '" style="cursor:pointer"><div><b>' + cap(longDate(parse(ds))) + '</b><small>' + (T.fper === 'day' ? 'matin et après-midi' : T.fper === 'Am' ? 'matin' : 'après-midi') + '</small></div><small>' + (dd === 0 ? 'aujourd’hui' : dd === 1 ? 'demain' : 'dans ' + dd + ' jours') + '</small></div>'; }).join('') + '</div>';
    }
    return h;
  }

  function viewEmpty() {
    return top('Mon horaire', 'Aucune planification chargée') +
      '<div class="card"><h2>Pour commencer</h2><p style="margin:0 0 12px">Importe ton fichier de planification Excel (.xlsx), puis choisis ton onglet. Tes données restent sur cet appareil : elles ne sont envoyées nulle part.</p><button class="btn" data-a="pick">Importer mon fichier Excel</button></div>';
  }

  /* ---------- Recherche ---------- */
  function norm(x) { return String(x || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  function snippet(txt, q) {
    txt = String(txt).replace(/\s+/g, ' ');
    var i = norm(txt).indexOf(q); if (i < 0) i = 0;
    var a = Math.max(0, i - 25), b = Math.min(txt.length, i + q.length + 45);
    return (a > 0 ? '…' : '') + txt.slice(a, b) + (b < txt.length ? '…' : '');
  }
  function searchResults(raw) {
    var q = norm(raw.trim());
    if (q.length < 2) return '<div class="note" style="padding:10px 2px">Tape au moins 2 lettres : cours, groupe, enseignant, note ou texte du calendrier.</div>';
    var out = [], sec = {};
    function add(cat, title, sub, attrs) { (sec[cat] = sec[cat] || []).push('<div class="list-row sres" ' + attrs + '><div><b>' + esc(title) + '</b><small>' + esc(sub) + '</small></div></div>'); }
    DATA.courses.forEach(function (c) {
      var hay = norm([c.name, c.group, c.groupShort, c.teacher, c.module, c.ministry].join(' '));
      if (hay.indexOf(q) >= 0) add('Cours', c.name + ' · ' + c.groupShort, (c.teacher || '') + (c.module ? ' · module ' + c.module : ''), 'data-a="sgo" data-t="course" data-v="' + c.id + '"');
      var cn = ED.cnote[cnKey(c)];
      if (cn && norm(cn).indexOf(q) >= 0) add('Notes', 'Note du cours · ' + c.name + ' (' + c.groupShort + ')', snippet(cn, q), 'data-a="sgo" data-t="course" data-v="' + c.id + '"');
    });
    Object.keys(ED.note).forEach(function (k) {
      var n = ED.note[k]; if (norm(n).indexOf(q) < 0) return;
      var sl = findSlot(k, false), c = sl && courseById[sl.c]; if (!sl || !c) return;
      add('Notes', cap(shortDate(sl.date)) + ' · ' + c.name + ' (' + c.groupShort + ')', snippet(n, q), 'data-a="sgo" data-t="slot" data-v="' + esc(k) + '"');
    });
    EFFDAYS.forEach(function (d) {
      [['', d.note], ['Matin', d.notes.Am], ['Après-midi', d.notes.Pm]].forEach(function (x) {
        if (x[1] && norm(x[1]).indexOf(q) >= 0) add('Calendrier', cap(shortDate(d.date)) + (x[0] ? ' · ' + x[0] : ''), snippet(x[1], q), 'data-a="sgo" data-t="day" data-v="' + d.date + '"');
      });
      if (d.kind && norm(KIND_LABEL[d.kind]).indexOf(q) >= 0 && !(d.note && norm(d.note).indexOf(q) >= 0)) add('Calendrier', cap(shortDate(d.date)), KIND_LABEL[d.kind] + (d.note ? ' · ' + d.note : ''), 'data-a="sgo" data-t="day" data-v="' + d.date + '"');
    });
    if (TEAM) {
      Object.keys(TEAM.teachers).forEach(function (n) { if (norm(n).indexOf(q) >= 0) add('Équipe', n, 'Enseignant · voir son horaire', 'data-a="sgo" data-t="team" data-v="' + esc('t:' + n) + '"'); });
      Object.keys(TEAM.groups).forEach(function (n) { if (norm(n).indexOf(q) >= 0) add('Équipe', n, 'Groupe · voir son horaire', 'data-a="sgo" data-t="team" data-v="' + esc('g:' + n) + '"'); });
      Object.keys(TEAM.gcourses || {}).forEach(function (g) {
        TEAM.gcourses[g].forEach(function (gc) {
          if (norm(gc.n + ' ' + gc.t).indexOf(q) >= 0 && !DATA.courses.some(function (c) { return c.group.replace(/\s+/g, '') === g && c.name === gc.n; }) && (sec['Équipe'] || []).length < 25)
            add('Équipe', gc.n + ' · ' + g, (gc.t || 'Enseignant non indiqué') + ' · voir le groupe', 'data-a="sgo" data-t="grp" data-v="' + esc(g) + '"');
        });
      });
    }
    ['Cours', 'Notes', 'Calendrier', 'Équipe'].forEach(function (cat) {
      if (!sec[cat]) return;
      out.push('<div class="section-title" style="margin-top:12px">' + cat + ' · ' + sec[cat].length + '</div>' + sec[cat].slice(0, 12).join(''));
    });
    return out.length ? out.join('') : '<div class="note" style="padding:10px 2px">Aucun résultat pour « ' + esc(raw.trim()) + ' ».</div>';
  }
  function searchView() {
    return '<div class="sheet-bg" data-a="closesearch"><div class="sheet tall" data-a="stop"><div class="srow"><input id="sq" type="search" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" placeholder="Rechercher…" value="' + esc(state.search.q) + '"><button class="btn alt" data-a="closesearch">Fermer</button></div><div id="sres">' + searchResults(state.search.q) + '</div></div></div>';
  }
  function searchGo(t, v) {
    state.search = null;
    if (t === 'course') { settings.group = 'all'; save('planif.settings', settings); state.tab = 'courses'; state.open = v; }
    else if (t === 'slot') { state.edit = { key: v, ghost: false }; state.showMove = false; }
    else if (t === 'day') { state.tab = 'month'; state.month = v.slice(0, 7); state.sel = v; }
    else if (t === 'team') { state.tab = 'team'; state.team.mode = 'horaire'; state.team.hsel = v; state.team.hws = state.weekStart; }
    else if (t === 'grp') { state.tab = 'team'; state.team.mode = 'groups'; state.team.grp = v; }
    render();
    if (t === 'course') setTimeout(function () { var el = document.querySelector('.course[data-v="' + v + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' }); }, 30);
  }

  /* ---------- Feuilles (réglages, séance, ajout) ---------- */
  function sheetView() {
    var gs = groups();
    var h = '<div class="sheet-bg" data-a="closesheet"><div class="sheet" data-a="stop">' +
      '<h3>Réglages</h3><div class="note" style="margin-bottom:6px">' + (DATA ? 'Données : onglet « ' + esc(DATA.sheet || settings.sheet) + ' » · importé le ' + esc(DATA.importedAt || '') : 'Aucune planification chargée') + '</div>';
    if (DATA) h += '<div class="row"><label>Groupe affiché<small>Filtre toutes les vues</small></label><select data-a="groupsel"><option value="all">Tous</option>' + gs.map(function (g) { return '<option' + (settings.group === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></div>';
    h += '<div class="row"><label>Fin du cours du matin<small>Le début se calcule selon le nombre d’heures</small></label><input type="time" data-a="t" data-v="amEnd" value="' + settings.amEnd + '"></div>';
    h += '<div class="row"><label>Début du cours de l’après-midi</label><input type="time" data-a="t" data-v="pmStart" value="' + settings.pmStart + '"></div>';
    h += '<div class="row" style="display:block"><label>Durée d’un bloc selon les heures<small>En minutes, pauses comprises. Ex. : 3 h = 8 h 30 → 11 h 50 = 200 min</small></label><div style="display:flex;gap:8px;margin-top:6px">' + [1, 2, 3, 4].map(function (n, i) { return '<label style="flex:1;font-size:12px;color:var(--muted)">' + n + ' h<input type="number" min="30" max="400" step="5" class="num" style="width:100%" data-a="dur" data-v="' + i + '" value="' + settings.durs[i] + '"></label>'; }).join('') + '</div></div>';
    h += '<div class="row"><label>Mettre à jour la planification<small>Choisis le nouveau fichier Excel (.xlsx). Tes annulations, déplacements et notes sont conservés.</small></label><button class="btn" data-a="pick">Importer</button></div>';
    h += '<div id="sheetpick"></div>';
    if (DATA) h += '<div class="note" style="padding:6px 0">' + (TEAM ? 'Équipe : ' + Object.keys(TEAM.teachers).length + ' enseignants et ' + Object.keys(TEAM.groups).length + ' groupes chargés (sur cet appareil seulement).' : 'Horaires de l’équipe non chargés : réimporte ton fichier.') + '</div>';
    if (DATA) {
      var nm = Object.keys(ED.status).length + Object.keys(ED.note).length + Object.keys(ED.cnote).length + Object.keys(ED.time).length + ED.adds.length;
      h += '<div class="row"><label>Sauvegarder mes modifications<small>' + nm + ' modification' + (nm > 1 ? 's' : '') + ' (annulations, déplacements, ajouts, notes, heures).' + (settings.lastBackup ? ' Dernière sauvegarde : ' + esc(settings.lastBackup) + '.' : ' Jamais sauvegardées.') + '</small></label><button class="btn alt" data-a="bkexp">Sauvegarder</button></div>';
      h += '<div class="row"><label>Restaurer une sauvegarde<small>Importe d’abord ton Excel, puis choisis le fichier .json</small></label><button class="btn alt" data-a="bkpick">Restaurer</button></div>';
    }
    if (DATA) {
      if (SYNC.token) h += '<div class="row"><label>Synchronisation entre appareils<small>Connecté à GitHub (Gist privé). ' + esc(syncStatus()) + '</small></label><span class="btns2"><button class="btn alt" data-a="syncnow">Synchroniser</button><button class="btn danger" data-a="syncoff">Déconnecter</button></span></div>';
      else if (!state.syncForm) h += '<div class="row"><label>Synchroniser mes appareils<small>Garde tes modifications identiques sur le téléphone et l’ordinateur, grâce à un Gist privé de ton compte GitHub (gratuit).</small></label><button class="btn alt" data-a="syncform">Configurer</button></div>';
      else h += '<div class="syncform"><b>Connecter GitHub</b><ol><li>Ouvre <a href="https://github.com/settings/tokens/new?scopes=gist&description=Mon%20horaire" target="_blank" rel="noopener">cette page GitHub</a> (connecte-toi si besoin). Si GitHub dit que la note existe déjà, change son nom (ex. « Mon horaire 2 »).</li><li>Choisis une expiration (ex. 1 an), garde seulement la case <b>gist</b> cochée, puis « Generate token ».</li><li>Copie le jeton qui commence par <i>ghp_</i> et colle-le ici :</li></ol><input type="password" id="sync-tok" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="ghp_…"><div class="row" style="border:0;padding-bottom:0"><button class="btn" data-a="syncgo">Connecter</button><button class="btn alt" data-a="syncno">Annuler</button></div><div class="note">Sur ton autre appareil, tu peux coller le même jeton, ou en créer un autre avec un nom différent : dans les deux cas, l’app retrouve le même Gist automatiquement. Un jeton n’est affiché qu’une seule fois par GitHub : garde-le en lieu sûr (gestionnaire de mots de passe, par exemple).</div></div>';
    }
    if (DATA) h += '<div class="row"><label>Ajouter à mon calendrier<small>Fichier .ics des séances à venir (groupe affiché)</small></label><button class="btn alt" data-a="ics">Exporter</button></div>';
    if (DATA) h += '<div class="row"><label>Effacer mes données<small>Retire la planification, les notes et les modifications de cet appareil</small></label><button class="btn danger" data-a="reset">Effacer</button></div>';
    h += '<div class="row"><label>Mettre à jour l’application<small>Recharge la dernière version (tes données sont conservées)</small></label><button class="btn alt" data-a="upd">Mettre à jour</button></div>';
    h += '<div class="row"><label>Fermer</label><button class="btn alt" data-a="closesheet">OK</button></div><div class="ver">Mon horaire ' + APP_VERSION + syncLabel() + '</div></div></div>';
    return h;
  }
  function perSelect(id, v) { return '<select id="' + id + '"><option value="Am"' + (v === 'Am' ? ' selected' : '') + '>Matin</option><option value="Pm"' + (v === 'Pm' ? ' selected' : '') + '>Après-midi</option></select>'; }
  function editView() {
    var e = state.edit, h = '<div class="sheet-bg" data-a="closeedit"><div class="sheet" data-a="stop">';
    if (e.add) {
      var opts = DATA.courses.filter(visible).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + ' (' + esc(c.groupShort) + ')</option>'; }).join('');
      h += '<h3>Ajouter une séance</h3><div class="row"><label>Cours</label><select id="ad-c">' + opts + '</select></div>' +
        '<div class="row"><label>Date</label><input type="date" id="ad-d" value="' + e.add + '"></div>' +
        '<div class="row"><label>Période</label>' + perSelect('ad-p', 'Am') + '</div>' +
        '<div class="row"><label>Nombre d’heures</label><input type="number" id="ad-h" class="num" min="0.5" max="8" step="0.5" value="3"></div>' +
        '<div class="row"><button class="btn" data-a="addgo">Ajouter</button><button class="btn alt" data-a="closeedit">Annuler</button></div>';
    } else {
      var s = findSlot(e.key, e.ghost);
      if (!s) { state.edit = null; return ''; }
      var c = courseById[s.c];
      h += '<h3>' + esc(c.name) + '</h3><div class="note" style="margin-bottom:6px">' + esc(c.groupShort) + ' · ' + cap(longDate(parse(s.date))) + ' · ' + (s.per === 'Am' ? 'matin' : 'après-midi') + ' · ' + fmtH(s.h) + (s.ev ? ' · ' + EV_LABEL[s.ev] : '') + '</div>';
      h += '<div style="margin:6px 0">' + slotChips(s) + '</div>';
      if (ED.cnote[cnKey(c)]) h += '<div class="cnote-ro">📝 Note du cours : ' + esc(ED.cnote[cnKey(c)]) + '</div>';
      if (e.ghost) {
        h += '<div class="note">Cette séance a été déplacée.</div><div class="row"><button class="btn" data-a="restore">Remettre à la date d’origine</button></div>';
      } else {
        h += '<div class="row"><label>Heures de cours' + (s.manual ? '<small>Modifiées à la main</small>' : '<small>Calculées selon la durée</small>') + '</label><span><input type="time" id="ed-s" value="' + s.start + '"> – <input type="time" id="ed-e" value="' + s.end + '"></span></div>';
        if (s.manual) h += '<div class="row"><label></label><button class="btn alt" data-a="autotime">Remettre l’horaire automatique</button></div>';
        h += '<div class="row" style="display:block"><label>Note pour cette séance</label><textarea id="ed-n" rows="3" placeholder="Matériel à préparer, ce qui a été vu, à reprendre…">' + esc(ED.note[s.key] || '') + '</textarea></div>';
        if (s.added) h += '<div class="row"><button class="btn danger" data-a="deladd">Supprimer cette séance ajoutée</button></div>';
        else if (s.st === 'cancel') h += '<div class="row"><button class="btn" data-a="restore">Rétablir la séance</button></div>';
        else {
          h += '<div class="row"><button class="btn danger" data-a="cancel">Annuler la séance</button><button class="btn alt" data-a="showmove">Déplacer…</button></div>';
          if (s.from) h += '<div class="row"><button class="btn alt" data-a="restore">Remettre à la date d’origine</button></div>';
          if (state.showMove) h += '<div class="row"><span><input type="date" id="mv-d" value="' + s.date + '"> ' + perSelect('mv-p', s.per) + '</span><button class="btn" data-a="movego">Déplacer</button></div>';
        }
      }
      h += '<div class="row"><label></label><button class="btn alt" data-a="closeedit">Fermer</button></div>';
    }
    return h + '</div></div>';
  }

  /* ---------- Rendu ---------- */
  var TABS = [['today', 'Aujourd’hui', 'today'], ['week', 'Semaine', 'week'], ['month', 'Mois', 'month'], ['courses', 'Cours', 'course'], ['team', 'Équipe', 'team'], ['stats', 'Bilan', 'stats']];
  function render() {
    var v = DATA ? { today: viewToday, week: viewWeek, month: viewMonth, courses: viewCourses, team: viewTeam, stats: viewStats }[state.tab]() : viewEmpty();
    var tabs = !DATA ? '' : '<nav class="tabs">' + TABS.map(function (t) { return '<button data-a="tab" data-v="' + t[0] + '" class="' + (state.tab === t[0] ? 'on' : '') + '">' + ICONS[t[2]] + t[1] + '</button>'; }).join('') + '</nav>';
    document.getElementById('app').innerHTML = v + tabs + (state.sheet ? sheetView() : '') + (state.edit && DATA ? editView() : '') + (state.search && DATA ? searchView() : '') + '<input type="file" id="file" accept=".xlsx,.xlsm" hidden><input type="file" id="bkfile" accept=".json,application/json" hidden>';
    document.getElementById('app').classList.toggle('locked', !!(state.sheet || (state.edit && DATA) || (state.search && DATA)));
    if (state.search && DATA && state.search.focus) { state.search.focus = false; var q = document.getElementById('sq'); if (q) q.focus(); }
    if (DATA && state.tab === 'week') {
      var tot = 0, ws = parse(state.weekStart);
      for (var i = 0; i < 5; i++) { var d = EFF[iso(addDays(ws, i))]; ['Am', 'Pm'].forEach(function (p) { cslots(d, p).forEach(function (s) { tot += s.h; }); }); }
      var el = document.getElementById('wkh'); if (el) el.textContent = fmtH(tot) + ' cette semaine';
    }
  }
  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3400);
  }
  function courseLeft(cid) { var o = courseStats(now)[cid]; return o ? remainingOf(o) - o.todo - o.nowH : 0; }

  /* ---------- Importation / exportation ---------- */
  function loadXLSX(cb) {
    if (window.XLSX) return cb();
    var s = document.createElement('script'); s.src = 'xlsx.full.min.js'; s.onload = cb;
    s.onerror = function () { toast('Impossible de charger le lecteur Excel.'); };
    document.head.appendChild(s);
  }
  function importFile(file) {
    loadXLSX(function () {
      var fr = new FileReader();
      fr.onload = function () {
        try {
          var buf = fr.result;
          var meta = XLSX.read(buf, { type: 'array', bookSheets: true });
          var names = PlanifParse.visibleSheetNames(meta); if (!names.length) names = meta.SheetNames;
          state.sheet = true; render();
          var box = document.getElementById('sheetpick');
          var def = names.indexOf(settings.sheet) >= 0 ? settings.sheet : names[0];
          box.innerHTML = '<div class="row"><label>Quel onglet est le tien ?</label><select id="sheetsel">' + names.map(function (n) { return '<option' + (n === def ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div><div class="row"><label></label><button class="btn" id="dogo">Charger cet onglet</button></div>';
          document.getElementById('dogo').onclick = function () {
            var nm = document.getElementById('sheetsel').value;
            try {
              var wb = XLSX.read(buf, { type: 'array', cellStyles: true });
              var parsed = PlanifParse.parseWorkbook(wb, nm);
              var team = null; try { team = PlanifParse.buildTeam(wb); if (!Object.keys(team.teachers).length && !Object.keys(team.groups).length) team = null; } catch (x) { team = null; }
              if (!parsed.courses.length) throw new Error('Aucun cours trouvé dans cet onglet.');
              parsed.importedAt = iso(new Date());
              var same = DATA && DATA.sheet === nm && DATA.days.length && parsed.days.length && DATA.days[0].date === parsed.days[0].date;
              if (!same) resetED();
              DATA = parsed; settings.sheet = nm; if (groups().indexOf(settings.group) < 0) settings.group = 'all';
              TEAM = team; if (team) save('planif.team', team); else { try { localStorage.removeItem('planif.team'); } catch (x) {} }
              save('planif.data', DATA); save('planif.settings', settings); reindex(); resetNav(); syncAfterImport();
              state.sheet = false; render(); toast('Planification mise à jour' + (team ? ' · équipe : ' + Object.keys(team.teachers).length + ' enseignants, ' + Object.keys(team.groups).length + ' groupes' : '') + '.');
            } catch (e) { toast('Erreur : ' + e.message); }
          };
        } catch (e) { toast('Fichier illisible : ' + e.message); }
      };
      fr.readAsArrayBuffer(file);
    });
  }

  /* ---------- Sauvegarde / restauration des modifications ---------- */
  function editCount() { return Object.keys(ED.status).length + Object.keys(ED.note).length + Object.keys(ED.cnote).length + Object.keys(ED.time).length + ED.adds.length; }
  function exportBackup() {
    if (!DATA) return;
    var bk = { app: 'planif-app', version: APP_VERSION, savedAt: new Date().toISOString(), sheet: DATA.sheet || settings.sheet, firstDate: DATA.days.length ? DATA.days[0].date : '', edits: ED, settings: { group: settings.group, amEnd: settings.amEnd, pmStart: settings.pmStart, durs: settings.durs } };
    var name = 'mon-horaire-sauvegarde-' + iso(new Date()) + '.json', text = JSON.stringify(bk, null, 1);
    function mark() { settings.lastBackup = iso(new Date()); save('planif.settings', settings); toast('Sauvegarde créée (' + editCount() + ' modification' + (editCount() > 1 ? 's' : '') + ').'); render(); }
    var file = null; try { file = new File([text], name, { type: 'application/json' }); } catch (x) {}
    if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: 'Sauvegarde Mon horaire' }).then(mark, function (err) { if (err && err.name !== 'AbortError') toast('Partage impossible : ' + err.message); });
      return;
    }
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); a.remove(); mark();
  }
  function importBackup(file) {
    var fr = new FileReader();
    fr.onload = function () {
      try {
        var bk = JSON.parse(fr.result);
        if (!bk || bk.app !== 'planif-app' || !bk.edits) throw new Error('ce fichier n’est pas une sauvegarde de Mon horaire.');
        if (!DATA) throw new Error('importe d’abord ton fichier Excel.');
        if ((bk.sheet && bk.sheet !== (DATA.sheet || settings.sheet)) || (bk.firstDate && DATA.days.length && bk.firstDate !== DATA.days[0].date)) throw new Error('cette sauvegarde vient d’une autre planification (onglet « ' + bk.sheet + ' »).');
        var e = Object.assign(newED(), bk.edits), n = Object.keys(e.status).length + Object.keys(e.note).length + Object.keys(e.cnote).length + Object.keys(e.time).length + e.adds.length;
        if (!window.confirm('Remplacer tes modifications actuelles (' + editCount() + ') par celles de la sauvegarde du ' + String(bk.savedAt || '').slice(0, 10) + ' (' + n + ') ?')) return;
        ED = e; saveED();
        if (bk.settings) { ['amEnd', 'pmStart'].forEach(function (k) { if (bk.settings[k]) settings[k] = bk.settings[k]; }); if (bk.settings.durs && bk.settings.durs.length === 4) settings.durs = bk.settings.durs.map(Number); if (bk.settings.group === 'all' || groups().indexOf(bk.settings.group) >= 0) settings.group = bk.settings.group; save('planif.settings', settings); }
        reindex(); render(); toast('Sauvegarde restaurée (' + n + ' modification' + (n > 1 ? 's' : '') + ').');
      } catch (x) { toast('Restauration impossible : ' + x.message); }
    };
    fr.readAsText(file);
  }
  function syncAfterImport() { var sc = scopeOf(); if (SYNC.scope !== sc) { SYNC.scope = sc; SYNC.scopeAt = Date.now(); saveSync(); } scheduleSync(); }
  function exportICS() {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mon horaire//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Mes cours'];
    var stamp = iso(new Date()).replace(/-/g, '') + 'T000000Z', n = 0;
    EFFDAYS.forEach(function (d) {
      ['Am', 'Pm'].forEach(function (per) {
        cslots(d, per).forEach(function (s) {
          var c = courseById[s.c], ds = d.date.replace(/-/g, '');
          L.push('BEGIN:VEVENT', 'UID:' + ds + per + s.c + '@planif', 'DTSTAMP:' + stamp,
            'DTSTART:' + ds + 'T' + s.start.replace(':', '') + '00', 'DTEND:' + ds + 'T' + s.end.replace(':', '') + '00',
            'SUMMARY:' + c.name.replace(/[,;]/g, ' ') + ' (' + c.groupShort + ') – ' + fmtNum(s.h) + ' h' + (s.ev ? ' – ' + EV_LABEL[s.ev] : ''),
            'DESCRIPTION:' + c.ministry + ' module ' + c.module + (s.note ? '\\n' + s.note.replace(/\n/g, ' ') : ''), 'END:VEVENT');
          n++;
        });
      });
    });
    L.push('END:VCALENDAR');
    var blob = new Blob([L.join('\r\n')], { type: 'text/calendar' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mes-cours.ics'; document.body.appendChild(a); a.click(); a.remove();
    toast(n + ' séances exportées.');
  }

  /* ---------- Actions sur les séances ---------- */
  function editedSlot() { return state.edit && !state.edit.add ? findSlot(state.edit.key, state.edit.ghost) : null; }
  function afterChange(msg, cid) {
    saveED(); reindex(); state.edit = null; state.showMove = false; render();
    var left = cid ? courseLeft(cid) : 0;
    toast(msg + (left > 0.05 ? ' — ' + fmtH(left) + ' à replacer.' : '.'));
  }
  function actCancel() { var s = editedSlot(); if (!s) return; ED.status[s.key] = 'cancel'; afterChange('Séance annulée', s.c); }
  function actRestore() {
    var s = editedSlot(); if (!s) return;
    delete ED.status[s.key]; delete ED.move[s.key]; afterChange('Séance rétablie', null);
  }
  function actMove() {
    var s = editedSlot(); if (!s) return;
    var d = document.getElementById('mv-d').value, p = document.getElementById('mv-p').value;
    if (!d) return toast('Choisis une date.');
    var origKey = s.key;
    if (s.added) return;
    if (d === (s.from ? s.from.date : s.date) && p === (s.from ? s.from.per : s.per)) { delete ED.status[origKey]; delete ED.move[origKey]; return afterChange('Séance remise à sa place', null); }
    var fromDate = s.from ? s.from.date : s.date;
    var o = origKey; ED.status[o] = 'move'; ED.move[o] = { date: d, per: p };
    afterChange('Séance déplacée au ' + shortDate(d), null);
  }
  function actAdd() {
    var c = document.getElementById('ad-c').value, d = document.getElementById('ad-d').value, p = document.getElementById('ad-p').value, h = parseFloat(document.getElementById('ad-h').value);
    if (!d || !(h > 0)) return toast('Date et heures requises.');
    ED.adds.push({ id: Date.now().toString(36), c: c, date: d, per: p, h: h });
    afterChange('Séance ajoutée', null);
  }
  function actDelAdd() {
    var e = state.edit; if (!e) return; var id = e.key.replace('add:', '');
    ED.adds = ED.adds.filter(function (a) { return a.id !== id; }); delete ED.note[e.key]; delete ED.time[e.key];
    afterChange('Séance supprimée', null);
  }

  /* ---------- Événements ---------- */
  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    var a = el.dataset.a, v = el.dataset.v;
    if (a === 'stop') return;
    if (a === 'tab') { state.tab = v; document.getElementById('app').scrollTop = 0; }
    else if (a === 'group') { settings.group = v; save('planif.settings', settings); }
    else if (a === 'wk') { state.weekStart = v === '0' ? iso(mondayOf(now)) : iso(addDays(parse(state.weekStart), 7 * +v)); }
    else if (a === 'mo') {
      if (v === '0') state.month = iso(now).slice(0, 7);
      else { var p = state.month.split('-'); var d = new Date(+p[0], +p[1] - 1 + +v, 1); state.month = d.getFullYear() + '-' + pad(d.getMonth() + 1); }
    }
    else if (a === 'sel') { state.sel = v; }
    else if (a === 'open') { state.open = state.open === v ? null : v; }
    else if (a === 'settings') { state.sheet = true; }
    else if (a === 'search') { state.search = { q: '', focus: true }; }
    else if (a === 'closesearch') { state.search = null; }
    else if (a === 'sgo') { return searchGo(el.dataset.t, v); }
    else if (a === 'bkexp') { exportBackup(); return; }
    else if (a === 'syncform') { state.syncForm = true; }
    else if (a === 'syncno') { state.syncForm = false; }
    else if (a === 'syncgo') { syncConnect(); return; }
    else if (a === 'syncnow') { syncNow(true); return; }
    else if (a === 'syncoff') { SYNC.token = ''; SYNC.gistId = ''; SYNC.err = ''; SYNC.last = 0; saveSync(); toast('Synchronisation désactivée sur cet appareil.'); }
    else if (a === 'bkpick') { document.getElementById('bkfile').click(); return; }
    else if (a === 'hgo') { var T0 = state.team; T0.mode = 'horaire'; T0.hsel = el.dataset.k; T0.hws = iso(mondayOf(parse(el.dataset.d))); }
    else if (a === 'hwk') { var T1 = state.team; T1.hws = v === '0' ? iso(mondayOf(now)) : iso(addDays(parse(T1.hws), 7 * +v)); }
    else if (a === 'closesheet') { state.sheet = false; }
    else if (a === 'pick') { document.getElementById('file').click(); return; }
    else if (a === 'ics') { exportICS(); return; }
    else if (a === 'reset') {
      if (!window.confirmReset) { window.confirmReset = true; toast('Touche encore « Effacer » pour confirmer.'); setTimeout(function () { window.confirmReset = false; }, 4000); return; }
      window.confirmReset = false;
      try { localStorage.removeItem('planif.data'); localStorage.removeItem('planif.edits'); localStorage.removeItem('planif.team'); } catch (x) {}
      DATA = null; TEAM = null; resetED(); settings.group = 'all'; save('planif.settings', settings); reindex(); resetNav(); state.sheet = false; toast('Données effacées de cet appareil.');
    }
    else if (a === 'tmode') { state.team.mode = v; }
    else if (a === 'tday') { state.team.date = v === '0' ? nextBizDay(iso(now), 0) : nextBizDay(state.team.date, +v); }
    else if (a === 'tper') { state.team.per = v; }
    else if (a === 'tfper') { state.team.fper = v; }
    else if (a === 'tsel') { state.team.sel[v] = !state.team.sel[v]; }
    else if (a === 'tclear') { state.team.sel = {}; }
    else if (a === 'tgo') { state.team.mode = 'free'; state.team.date = v; state.team.per = state.team.fper; }
    else if (a === 'tdate' || a === 'tonly') { return; }
    else if (a === 'upd') {
      toast('Mise à jour…');
      var done = function () { location.replace(location.pathname + '?maj=' + Date.now()); };
      Promise.all([
        ('serviceWorker' in navigator) ? navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); }) : null,
        window.caches ? caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); }) : null
      ]).then(done, done);
      return;
    }
    else if (a === 'slot') { state.edit = { key: el.dataset.k, ghost: el.dataset.g === '1' }; state.showMove = false; }
    else if (a === 'add') { state.edit = { add: v }; }
    else if (a === 'closeedit') { state.edit = null; state.showMove = false; }
    else if (a === 'showmove') { state.showMove = !state.showMove; }
    else if (a === 'cancel') { return actCancel(); }
    else if (a === 'restore') { return actRestore(); }
    else if (a === 'movego') { return actMove(); }
    else if (a === 'addgo') { return actAdd(); }
    else if (a === 'deladd') { return actDelAdd(); }
    else if (a === 'autotime') { var s = editedSlot(); if (s) { delete ED.time[s.key]; saveED(); reindex(); } }
    else return;
    render();
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'file' && el.files[0]) { importFile(el.files[0]); return; }
    if (el.id === 'bkfile' && el.files[0]) { importBackup(el.files[0]); return; }
    if (el.dataset.a === 'hsel') { state.team.hsel = el.value; render(); return; }
    if (el.dataset.cn) { saveCN(el); return; }
    if (el.dataset.a === 'tgrp') { state.team.grp = el.value; render(); return; }
    if (el.dataset.a === 'tdate') { if (el.value) { state.team.date = el.value; render(); } return; }
    if (el.dataset.a === 'tonly') { state.team.only = el.checked; render(); return; }
    if (el.dataset.a === 'groupsel') { settings.group = el.value; save('planif.settings', settings); render(); }
    else if (el.dataset.a === 'dur') { settings.durs[+el.dataset.v] = Math.max(30, Math.min(400, +el.value || 60)); save('planif.settings', settings); saveED(); reindex(); render(); }
    else if (el.dataset.a === 't') { settings[el.dataset.v] = el.type === 'number' ? Math.max(30, Math.min(90, +el.value || 60)) : el.value; save('planif.settings', settings); saveED(); reindex(); render(); }
    else if (el.id === 'ed-n') { var s = editedSlot(); if (s) { var t = el.value.trim(); if (t) ED.note[s.key] = t; else delete ED.note[s.key]; saveED(); buildEff(); } }
    else if (el.id === 'ed-s' || el.id === 'ed-e') {
      var s2 = editedSlot(); if (!s2) return;
      var a1 = document.getElementById('ed-s').value, a2 = document.getElementById('ed-e').value;
      if (a1 && a2 && toMin(a2) > toMin(a1)) { ED.time[s2.key] = [a1, a2]; saveED(); reindex(); render(); }
      else toast('L’heure de fin doit suivre l’heure de début.');
    }
  });
  // Quand on ferme la fenêtre de séance, la note en cours de saisie est enregistrée
  function saveCN(el) { var t = el.value.trim(), k = el.dataset.cn; if (t) ED.cnote[k] = t; else delete ED.cnote[k]; saveED(); }
  document.addEventListener('input', function (e) {
    if (e.target.id === 'sq' && state.search) { state.search.q = e.target.value; document.getElementById('sres').innerHTML = searchResults(e.target.value); }
  });
  document.addEventListener('focusout', function (e) {
    if (e.target.dataset && e.target.dataset.cn) saveCN(e.target);
    if (e.target.id === 'ed-n') { var s = editedSlot(); if (s) { var t = e.target.value.trim(); if (t) ED.note[s.key] = t; else delete ED.note[s.key]; saveED(); buildEff(); } }
  });

  function tick() {
    var n = nowDate();
    if (iso(n) !== iso(now)) { now = n; resetNav(); }
    now = n; var ae = document.activeElement; if (!state.sheet && !state.edit && !state.search && !(ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT'))) render();
  }
  if (!qs.get('date')) setInterval(tick, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden && !qs.get('date')) tick(); });

  // Raccourcis clavier (ordinateur) : / ou Ctrl+K = recherche, Échap = fermer
  document.addEventListener('keydown', function (e) {
    var ae = document.activeElement, typing = ae && (ae.tagName === 'TEXTAREA' || ae.tagName === 'INPUT' || ae.tagName === 'SELECT');
    if (e.key === 'Escape') {
      if (state.search) state.search = null; else if (state.edit) { state.edit = null; state.showMove = false; } else if (state.sheet) state.sheet = false; else return;
      render();
    } else if (DATA && ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k'))) {
      e.preventDefault(); state.search = { q: '', focus: true }; render();
    }
  });

  // Bloque le zoom par pincement et le double-tap (iOS ignore user-scalable)
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }, { passive: false }); });
  document.addEventListener('touchmove', function (e) {
    if (e.touches.length > 1) e.preventDefault();
    else if (e.target.classList && e.target.classList.contains('sheet-bg')) e.preventDefault();
  }, { passive: false });
  var lastTap = 0;
  document.addEventListener('touchend', function (e) {
    var t = Date.now(); if (t - lastTap < 350) e.preventDefault(); lastTap = t;
  }, { passive: false });

  render();
  if (SYNC.token && DATA) syncNow(false);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) syncNow(false); });
  window.addEventListener('online', function () { syncNow(false); });
  setInterval(function () { if (!document.hidden) syncNow(false); }, 300000);
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) {
    var hadController = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (hadController && !reloaded && !state.edit && !state.sheet && !state.search) { reloaded = true; location.reload(); }
    });
    navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
      reg.update();
      document.addEventListener('visibilitychange', function () { if (!document.hidden) reg.update(); });
    }).catch(function () {});
  }
})();
