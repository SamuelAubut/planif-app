(function () {
  'use strict';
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
    gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>'
  };

  /* ---------- Réglages & données ---------- */
  var DEF_SETTINGS = { group: 'all', am: ['08:00', '12:00'], pm: ['13:00', '17:00'], sheet: '' };
  function load(k, d) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var settings = Object.assign({}, DEF_SETTINGS, load('planif.settings', {}));
  var DATA = load('planif.data', null) || window.DEFAULT_DATA || null;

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
  function addDays(d, n) { var x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); return x; }
  function mondayOf(d) { var wd = (d.getDay() + 6) % 7; return addDays(d, -wd); }
  function fmtH(n) { var s = (Math.round(n * 10) / 10).toString().replace('.', ','); return s + ' h'; }
  function fmtNum(n) { return (Math.round(n * 10) / 10).toString().replace('.', ','); }
  function longDate(d) { return JOURS[d.getDay()] + ' ' + d.getDate() + ' ' + MOIS[d.getMonth()]; }
  var MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  function shortDate(s) { var d = parse(s); return JOURS[d.getDay()].slice(0, 3) + '. ' + d.getDate() + ' ' + MOIS_C[d.getMonth()]; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function plural(n, a, b) { return n > 1 ? b : a; }

  var courseById = {}, colorByName = {}, dayByDate = {};
  function index() {
    courseById = {}; colorByName = {}; dayByDate = {};
    if (!DATA) return;
    var i = 0;
    DATA.courses.forEach(function (c) {
      courseById[c.id] = c;
      if (!(c.name in colorByName)) colorByName[c.name] = PALETTE[i++ % PALETTE.length];
      c.color = colorByName[c.name];
    });
    DATA.days.forEach(function (d) { dayByDate[d.date] = d; });
  }
  index();

  function visible(c) { return settings.group === 'all' || c.groupShort === settings.group; }
  function slotsOf(day, per) { return ((day && day.slots[per]) || []).filter(function (s) { return visible(courseById[s.c]); }); }
  function times(per) { return per === 'Am' ? settings.am : settings.pm; }
  function toDate(dateISO, hhmm) { var p = hhmm.split(':'); var d = parse(dateISO); d.setHours(+p[0], +p[1], 0, 0); return d; }
  function slotState(dateISO, per, now) {
    var t = times(per);
    if (toDate(dateISO, t[1]) <= now) return 'done';
    if (toDate(dateISO, t[0]) <= now) return 'now';
    return 'todo';
  }
  function groups() {
    var g = {}; if (DATA) DATA.courses.forEach(function (c) { g[c.groupShort] = 1; });
    return Object.keys(g).sort();
  }

  /* Statistiques par cours */
  function courseStats(now) {
    var st = {};
    DATA.courses.forEach(function (c) { st[c.id] = { c: c, done: 0, todo: 0, nowH: 0, list: [], nSlotsLeft: 0, next: null, last: null, first: null }; });
    DATA.days.forEach(function (d) {
      ['Am', 'Pm'].forEach(function (per) {
        d.slots[per].forEach(function (s) {
          var o = st[s.c]; if (!o) return;
          var state = slotState(d.date, per, now);
          o.list.push({ date: d.date, per: per, h: s.h, ev: s.ev, state: state });
          if (!o.first) o.first = d.date;
          o.last = d.date;
          if (state === 'done') o.done += s.h; else if (state === 'now') { o.nowH += s.h; o.nSlotsLeft++; if (!o.next) o.next = d.date; }
          else { o.todo += s.h; o.nSlotsLeft++; if (!o.next) o.next = d.date; }
        });
      });
    });
    return st;
  }

  /* ---------- État ---------- */
  var state = { tab: 'today', weekStart: null, month: null, sel: null, open: null, sheet: false };
  var now = nowDate();
  function resetNav() {
    var t = iso(now);
    state.weekStart = iso(mondayOf(parse(t)));
    state.month = t.slice(0, 7);
    state.sel = t;
  }
  resetNav();

  /* ---------- Éléments de rendu ---------- */
  function slotCard(date, per, s, nowD) {
    var c = courseById[s.c], st = slotState(date, per, nowD);
    var t = times(per);
    return '<div class="slot ' + (st === 'done' ? 'done' : st === 'now' ? 'now' : '') + '" style="--c:' + c.color + '">' +
      '<div class="when"><b>' + (per === 'Am' ? 'Matin' : 'Après-midi') + '</b>' + t[0].replace(':00', ' h').replace(':', ' h ') + ' – ' + t[1].replace(':00', ' h').replace(':', ' h ') + '</div>' +
      '<div class="what"><div class="t">' + esc(c.name) + '</div>' +
      '<div><span class="chip">' + esc(c.groupShort) + '</span>' +
      (s.ev ? '<span class="chip ev">' + EV_LABEL[s.ev] + '</span>' : '') +
      (st === 'now' ? '<span class="chip live">En cours</span>' : '') + '</div></div>' +
      '<div class="hrs">' + fmtH(s.h) + '</div></div>';
  }
  function dayBlock(dateISO, nowD) {
    var d = dayByDate[dateISO], out = '';
    if (!d) return '<div class="banner none">Aucune séance prévue.</div>';
    var any = false;
    ['Am', 'Pm'].forEach(function (per) {
      slotsOf(d, per).forEach(function (s) { any = true; out += slotCard(dateISO, per, s, nowD); });
      if (d.notes[per]) out += '<div class="note" style="margin:-2px 4px 6px">' + (per === 'Am' ? 'Matin' : 'Après-midi') + ' : ' + esc(d.notes[per]) + '</div>';
    });
    if (d.kind && !any) out = '<div class="banner ' + d.kind + '">' + esc(d.note || KIND_LABEL[d.kind]) + (d.note && d.note !== KIND_LABEL[d.kind] ? '<div class="note">' + KIND_LABEL[d.kind] + '</div>' : '') + '</div>' + out;
    else if (!any && !d.kind) out = '<div class="banner none">Aucune séance prévue' + (d.note ? ' — ' + esc(d.note) : '') + '.</div>';
    return out;
  }
  function nextTeachingDays(fromISO, n) {
    var arr = [];
    DATA.days.forEach(function (d) {
      if (d.date > fromISO && (slotsOf(d, 'Am').length || slotsOf(d, 'Pm').length) && arr.length < n) arr.push(d.date);
    });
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
      '<button class="icon-btn" data-a="settings" aria-label="Réglages">' + ICONS.gear + '</button></div>';
  }

  /* ---------- Écrans ---------- */
  function viewToday() {
    var t = iso(now), d = dayByDate[t], st = courseStats(now);
    var first = parse(DATA.days[0].date), wk = Math.floor((mondayOf(now) - mondayOf(first)) / (7 * 864e5)) + 1;
    var lastDay = DATA.days[DATA.days.length - 1].date;
    var daysLeft = Math.max(0, Math.round((parse(lastDay) - parse(t)) / 864e5));
    var teachLeft = DATA.days.filter(function (x) { return x.date >= t && (slotsOf(x, 'Am').length || slotsOf(x, 'Pm').length); }).length;
    var remH = 0; DATA.courses.filter(visible).forEach(function (c) { remH += st[c.id].todo + st[c.id].nowH; });
    var h = top(cap(longDate(now)), 'Semaine ' + wk + ' de la session' + (settings.group !== 'all' ? ' · ' + settings.group : ''));
    h += filterBar();
    h += '<div class="kpis"><div class="kpi"><b>' + fmtNum(remH) + '</b><span>heures à donner</span></div>' +
      '<div class="kpi"><b>' + teachLeft + '</b><span>' + plural(teachLeft, 'jour de cours', 'jours de cours') + '</span></div>' +
      '<div class="kpi"><b>' + daysLeft + '</b><span>jours avant la fin</span></div></div>';
    h += '<div class="section-title">Aujourd’hui</div>' + dayBlock(t, now);
    var nx = nextTeachingDays(t, 4);
    if (nx.length) {
      h += '<div class="section-title">Prochaines séances</div>';
      nx.forEach(function (ds) {
        var day = dayByDate[ds], rows = '';
        ['Am', 'Pm'].forEach(function (per) {
          slotsOf(day, per).forEach(function (s) {
            var c = courseById[s.c];
            rows += '<div class="r"><em>' + (per === 'Am' ? 'AM' : 'PM') + '</em><span class="dot" style="--c:' + c.color + '"></span><span style="flex:1">' + esc(c.name) + ' <span class="chip">' + esc(c.groupShort) + '</span>' + (s.ev ? '<span class="chip ev">' + EV_SHORT[s.ev] + '</span>' : '') + '</span><b>' + fmtH(s.h) + '</b></div>';
          });
        });
        var dd = parse(ds);
        h += '<div class="day"><div class="dn"><span>' + JOURS[dd.getDay()].slice(0, 3) + '</span><b>' + dd.getDate() + '</b><span>' + MOIS_C[dd.getMonth()] + '</span></div><div class="rows">' + rows + '</div></div>';
      });
    }
    // prochain jalon
    var ev = nextEval(t);
    if (ev) h += '<div class="card"><h2>Prochaine évaluation</h2><div class="list-row"><div><b>' + esc(courseById[ev.s.c].name) + '</b><small>' + esc(courseById[ev.s.c].groupShort) + ' · ' + EV_LABEL[ev.s.ev] + '</small></div><div style="text-align:right"><b>' + cap(shortDate(ev.date)) + '</b><small>' + (ev.per === 'Am' ? 'matin' : 'après-midi') + '</small></div></div></div>';
    return h;
  }
  function nextEval(fromISO) {
    var out = null;
    DATA.days.forEach(function (d) {
      if (out || d.date < fromISO) return;
      ['Am', 'Pm'].forEach(function (per) {
        slotsOf(d, per).forEach(function (s) { if (!out && s.ev && slotState(d.date, per, now) !== 'done') out = { date: d.date, per: per, s: s }; });
      });
    });
    return out;
  }

  function viewWeek() {
    var ws = parse(state.weekStart), we = addDays(ws, 4), t = iso(now);
    var h = top('Semaine', '');
    h += filterBar();
    h += '<div class="nav"><button data-a="wk" data-v="-1">‹</button><div class="mid">' + ws.getDate() + ' ' + MOIS_C[ws.getMonth()] + ' – ' + we.getDate() + ' ' + MOIS_C[we.getMonth()] + '<small id="wkh"></small></div><button data-a="wk" data-v="0">Auj.</button><button data-a="wk" data-v="1">›</button></div>';
    var tot = 0, per = {};
    for (var i = 0; i < 5; i++) {
      var ds = iso(addDays(ws, i)), d = dayByDate[ds], dd = parse(ds), rows = '', any = false;
      ['Am', 'Pm'].forEach(function (p) {
        slotsOf(d, p).forEach(function (s) {
          any = true; var c = courseById[s.c]; tot += s.h; per[s.c] = (per[s.c] || 0) + s.h;
          rows += '<div class="r"><em>' + (p === 'Am' ? 'AM' : 'PM') + '</em><span class="dot" style="--c:' + c.color + '"></span><span style="flex:1">' + esc(c.name) + ' <span class="chip">' + esc(c.groupShort) + '</span>' + (s.ev ? '<span class="chip ev">' + EV_SHORT[s.ev] + '</span>' : '') + '</span><b>' + fmtH(s.h) + '</b></div>';
        });
        if (d && d.notes[p] && !(d.kind && !any)) rows += '<div class="note">' + (p === 'Am' ? 'AM' : 'PM') + ' : ' + esc(d.notes[p]) + '</div>';
      });
      var cls = 'day' + (ds === t ? ' today' : '') + (d && d.kind && !any ? ' off ' + d.kind : '');
      if (!any) rows = '<div class="empty">' + (d && d.kind ? esc(d.note || KIND_LABEL[d.kind]) : (d && d.note ? esc(d.note) : 'Pas de séance')) + '</div>' + (d && d.note && d.kind && d.note !== KIND_LABEL[d.kind] ? '<div class="note">' + KIND_LABEL[d.kind] + '</div>' : '');
      h += '<div class="' + cls + '"><div class="dn"><span>' + JOURS[dd.getDay()].slice(0, 3) + '</span><b>' + dd.getDate() + '</b></div><div class="rows">' + rows + '</div></div>';
    }
    var sum = '';
    Object.keys(per).forEach(function (id) { var c = courseById[id]; sum += '<span style="--c:' + c.color + '"><i></i>' + esc(c.name.split(':')[0]) + ' ' + esc(c.groupShort) + ' · ' + fmtH(per[id]) + '</span>'; });
    h += '<div class="card"><h2>Total de la semaine : ' + fmtH(tot) + '</h2><div class="sum">' + (sum || 'Rien de prévu') + '</div></div>';
    return h;
  }

  function viewMonth() {
    var p = state.month.split('-'), y = +p[0], m = +p[1] - 1, t = iso(now);
    var h = top('Calendrier', '');
    h += filterBar();
    h += '<div class="nav"><button data-a="mo" data-v="-1">‹</button><div class="mid">' + cap(MOIS[m]) + ' ' + y + '</div><button data-a="mo" data-v="0">Auj.</button><button data-a="mo" data-v="1">›</button></div>';
    h += '<div class="grid">' + JOURS_C.map(function (j) { return '<div class="h">' + j + '</div>'; }).join('');
    var first = new Date(y, m, 1), start = mondayOf(first), last = new Date(y, m + 1, 0), mTot = 0;
    var d = start;
    while (d <= last || (d.getDay() !== 1)) {
      if (d.getDay() >= 1 && d.getDay() <= 5) {
        var ds = iso(d), day = dayByDate[ds], bars = '', lbl = '', any = false;
        if (day) {
          ['Am', 'Pm'].forEach(function (per) {
            slotsOf(day, per).forEach(function (s) {
              any = true; var c = courseById[s.c]; if (d.getMonth() === m) mTot += s.h;
              bars += '<i style="--c:' + c.color + '">' + esc(c.name.split(/[ :’']/)[0]) + ' ' + fmtNum(s.h) + '</i>';
            });
          });
          if (!any && (day.kind || day.note)) lbl = '<div class="lbl">' + esc(day.note || KIND_LABEL[day.kind]) + '</div>';
        }
        h += '<div class="cell' + (d.getMonth() !== m ? ' out' : '') + (ds === t ? ' today' : '') + (ds === state.sel ? ' sel' : '') + (day && day.kind && !any ? ' off ' + day.kind : '') + '" data-a="sel" data-v="' + ds + '"><div class="n">' + d.getDate() + '</div><div class="bars">' + bars + '</div>' + lbl + '</div>';
      }
      d = addDays(d, 1);
      if (d > last && d.getDay() === 1) break;
    }
    h += '</div>';
    h += '<div class="section-title">' + cap(longDate(parse(state.sel))) + '</div>' + dayBlock(state.sel, now);
    h += '<div class="card"><h2>Total de ' + MOIS[m] + ' : ' + fmtH(mTot) + '</h2></div>';
    return h;
  }

  function viewCourses() {
    var st = courseStats(now), h = top('Cours', 'Heures restantes par cours');
    h += filterBar();
    var arr = DATA.courses.filter(visible).map(function (c) { return st[c.id]; });
    function rank(o) { var left = o.todo + o.nowH; return left <= 0 ? 2 : (o.done > 0 || o.nowH > 0 ? 0 : 1); }
    arr.sort(function (a, b) { return rank(a) - rank(b) || (a.next || 'z').localeCompare(b.next || 'z'); });
    var tot = 0, done = 0;
    arr.forEach(function (o) {
      var c = o.c, left = o.todo + o.nowH, total = c.total, planned = o.done + left, pct = total ? Math.min(100, Math.round(o.done / total * 100)) : 0;
      tot += total; done += o.done;
      var gap = Math.round((planned - total) * 10) / 10;
      var opened = state.open === c.id;
      h += '<div class="card course" style="--c:' + c.color + '" data-a="open" data-v="' + c.id + '">' +
        '<div class="head"><div><div class="name">' + esc(c.name) + '</div><div class="meta"><span class="chip">' + esc(c.groupShort) + '</span> ' + esc(c.ministry) + ' · module ' + esc(c.module) + '</div></div>' +
        '<div class="big">' + (left <= 0 ? '<b style="color:var(--ok)">✓</b><span>terminé</span>' : '<b>' + fmtNum(left) + '</b><span>h restantes</span>') + '</div></div>' +
        '<div class="prog"><div class="bar"><i style="width:' + pct + '%"></i></div></div>' +
        '<div class="stats"><div><b>' + fmtH(o.done) + '</b>données (' + pct + ' %)</div><div><b>' + fmtH(total) + '</b>au total' + (c.evalH ? ' (dont ' + fmtNum(c.evalH) + ' h éval.)' : '') + '</div>' +
        '<div><b>' + (left > 0 && o.next ? cap(shortDate(o.next)) : '—') + '</b>prochaine séance</div></div>' +
        '<div class="stats" style="margin-top:6px"><div><b>' + o.nSlotsLeft + '</b>' + plural(o.nSlotsLeft, 'séance restante', 'séances restantes') + '</div>' +
        '<div><b>' + (o.last ? cap(shortDate(o.last)) : '—') + '</b>dernière séance</div>' +
        '<div><b class="' + (gap === 0 ? 'badge-ok' : 'badge-warn') + '">' + (gap === 0 ? 'OK' : (gap > 0 ? '+' : '') + fmtNum(gap) + ' h') + '</b>planifié vs prescrit</div></div>';
      if (opened) {
        h += '<div class="sessions">';
        var nxDone = false;
        o.list.forEach(function (s) {
          var isNext = !nxDone && s.state !== 'done'; if (isNext) nxDone = true;
          h += '<div class="' + (s.state === 'done' ? 'd' : (isNext ? 'nx' : '')) + '"><span>' + cap(shortDate(s.date)) + ' · ' + (s.per === 'Am' ? 'matin' : 'après-midi') + (s.ev ? ' · ' + EV_SHORT[s.ev] : '') + '</span><span>' + fmtH(s.h) + '</span></div>';
        });
        h += '</div>';
      }
      h += '</div>';
    });
    h += '<div class="card"><h2>Ensemble</h2><div class="stats" style="display:grid;grid-template-columns:repeat(3,1fr);font-size:12px;color:var(--muted)"><div><b style="color:var(--ink);font-size:15px;display:block">' + fmtH(done) + '</b>données</div><div><b style="color:var(--ink);font-size:15px;display:block">' + fmtH(tot - done) + '</b>restantes</div><div><b style="color:var(--ink);font-size:15px;display:block">' + fmtH(tot) + '</b>au total</div></div></div>';
    return h;
  }

  function viewStats() {
    var h = top('Bilan', 'Charge par semaine et jalons');
    h += filterBar();
    // heures par semaine, empilées par cours
    var weeks = {};
    DATA.days.forEach(function (d) {
      var wk = iso(mondayOf(parse(d.date)));
      ['Am', 'Pm'].forEach(function (per) { slotsOf(d, per).forEach(function (s) { weeks[wk] = weeks[wk] || {}; weeks[wk][s.c] = (weeks[wk][s.c] || 0) + s.h; }); });
    });
    var keys = Object.keys(weeks).sort(), first = keys.length ? keys[0] : iso(mondayOf(now));
    var all = []; for (var k = parse(first); k <= parse(keys[keys.length - 1] || first); k = addDays(k, 7)) all.push(iso(k));
    var max = 0; all.forEach(function (k) { var s = 0; var w = weeks[k] || {}; Object.keys(w).forEach(function (id) { s += w[id]; }); max = Math.max(max, s); });
    max = Math.max(max, 10);
    var W = 640, H = 190, bw = W / all.length, svg = '<svg class="chart" viewBox="0 0 ' + W + ' ' + H + '">';
    var thisWk = iso(mondayOf(now));
    [0.5, 1].forEach(function (f) { var y = 20 + (H - 44) * (1 - f); svg += '<line x1="0" x2="' + W + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)"/>'; });
    all.forEach(function (k, i) {
      var w = weeks[k] || {}, y = H - 24, x = i * bw + 2, sum = 0;
      Object.keys(w).forEach(function (id) {
        var hh = w[id] / max * (H - 44); y -= hh; sum += w[id];
        svg += '<rect x="' + x + '" y="' + y + '" width="' + (bw - 4) + '" height="' + hh + '" fill="' + courseById[id].color + '" rx="2"/>';
      });
      if (sum) svg += '<text x="' + (x + (bw - 4) / 2) + '" y="' + (y - 4) + '" font-size="10" text-anchor="middle" fill="var(--ink)">' + fmtNum(sum) + '</text>';
      if (k === thisWk) svg += '<rect x="' + (x - 1) + '" y="' + 14 + '" width="' + (bw - 2) + '" height="' + (H - 36) + '" fill="none" stroke="var(--accent)" stroke-width="2" rx="4" stroke-dasharray="4 3"/>';
      if (i % 2 === 0 || all.length < 14) svg += '<text x="' + (x + (bw - 4) / 2) + '" y="' + (H - 8) + '" font-size="9" text-anchor="middle" fill="var(--muted)">' + parse(k).getDate() + '/' + (parse(k).getMonth() + 1) + '</text>';
    });
    svg += '</svg>';
    h += '<div class="card"><h2>Heures par semaine (lundi de la semaine)</h2>' + svg + '</div>';
    var legend = '', seen = {};
    DATA.courses.filter(visible).forEach(function (c) { if (seen[c.name]) return; seen[c.name] = 1; legend += '<span style="--c:' + c.color + '"><i></i>' + esc(c.name) + '</span>'; });
    h += '<div class="card"><div class="sum">' + legend + '</div></div>';
    // jalons
    var t = iso(now), items = [];
    DATA.days.forEach(function (d) {
      if (d.date < t) return;
      var hasSlot = slotsOf(d, 'Am').length || slotsOf(d, 'Pm').length;
      ['Am', 'Pm'].forEach(function (per) { slotsOf(d, per).forEach(function (s) { if (s.ev) items.push({ d: d.date, t: courseById[s.c].name + ' (' + courseById[s.c].groupShort + ')', s: EV_LABEL[s.ev] + ' · ' + (per === 'Am' ? 'matin' : 'après-midi') }); }); });
      if (!hasSlot && (d.kind || d.note)) items.push({ d: d.date, t: d.note || KIND_LABEL[d.kind], s: d.note && d.kind ? KIND_LABEL[d.kind] : '' });
    });
    h += '<div class="card"><h2>À venir : évaluations et congés</h2>';
    if (!items.length) h += '<div class="note">Rien à signaler.</div>';
    items.slice(0, 30).forEach(function (it) {
      var dd = Math.round((parse(it.d) - parse(t)) / 864e5);
      h += '<div class="list-row"><div><b>' + esc(it.t) + '</b><small>' + esc(it.s) + '</small></div><div style="text-align:right"><b>' + cap(shortDate(it.d)) + '</b><small>' + (dd === 0 ? 'aujourd’hui' : dd === 1 ? 'demain' : 'dans ' + dd + ' jours') + '</small></div></div>';
    });
    return h + '</div>';
  }

  function viewEmpty() {
    return top('Mon horaire', 'Aucune planification chargée') +
      '<div class="card"><h2>Pour commencer</h2><p style="margin:0 0 12px">Importe ton fichier de planification Excel (.xlsx), puis choisis ton onglet. Tes données restent sur cet appareil : elles ne sont envoyées nulle part.</p><button class="btn" data-a="pick">Importer mon fichier Excel</button></div>';
  }
  function sheetView() {
    var gs = groups();
    var h = '<div class="sheet-bg" data-a="closesheet"><div class="sheet" data-a="stop">' +
      '<h3>Réglages</h3><div class="note" style="margin-bottom:6px">' + (DATA ? 'Données : onglet « ' + esc(DATA.sheet || settings.sheet) + ' » · importé le ' + esc(DATA.importedAt || '') : 'Aucune planification chargée') + '</div>';
    if (DATA) h += '<div class="row"><label>Groupe affiché<small>Filtre toutes les vues</small></label><select data-a="groupsel"><option value="all">Tous</option>' + gs.map(function (g) { return '<option' + (settings.group === g ? ' selected' : '') + '>' + g + '</option>'; }).join('') + '</select></div>';
    h += '<div class="row"><label>Horaire du matin<small>Sert à savoir si une séance est faite</small></label><span><input type="time" data-a="t" data-v="am0" value="' + settings.am[0] + '"> – <input type="time" data-a="t" data-v="am1" value="' + settings.am[1] + '"></span></div>';
    h += '<div class="row"><label>Horaire de l’après-midi</label><span><input type="time" data-a="t" data-v="pm0" value="' + settings.pm[0] + '"> – <input type="time" data-a="t" data-v="pm1" value="' + settings.pm[1] + '"></span></div>';
    h += '<div class="row"><label>Mettre à jour la planification<small>Choisis le nouveau fichier Excel (.xlsx)</small></label><button class="btn" data-a="pick">Importer</button></div>';
    h += '<div id="sheetpick"></div>';
    if (DATA) h += '<div class="row"><label>Ajouter à mon calendrier<small>Fichier .ics des séances à venir (groupe affiché)</small></label><button class="btn alt" data-a="ics">Exporter</button></div>';
    if (DATA) h += '<div class="row"><label>Effacer mes données<small>Retire la planification de cet appareil</small></label><button class="btn danger" data-a="reset">Effacer</button></div>';
    h += '<div class="row"><label>Fermer</label><button class="btn alt" data-a="closesheet">OK</button></div></div></div>';
    return h;
  }

  /* ---------- Rendu ---------- */
  var TABS = [['today', 'Aujourd’hui', 'today'], ['week', 'Semaine', 'week'], ['month', 'Mois', 'month'], ['courses', 'Cours', 'course'], ['stats', 'Bilan', 'stats']];
  function render() {
    var v = DATA ? { today: viewToday, week: viewWeek, month: viewMonth, courses: viewCourses, stats: viewStats }[state.tab]() : viewEmpty();
    var tabs = !DATA ? '' : '<nav class="tabs">' + TABS.map(function (t) { return '<button data-a="tab" data-v="' + t[0] + '" class="' + (state.tab === t[0] ? 'on' : '') + '">' + ICONS[t[2]] + t[1] + '</button>'; }).join('') + '</nav>';
    document.getElementById('app').innerHTML = v + tabs + (state.sheet ? sheetView() : '') + '<input type="file" id="file" accept=".xlsx,.xlsm" hidden>';
    if (DATA && state.tab === 'week') {
      var tot = 0, ws = parse(state.weekStart);
      for (var i = 0; i < 5; i++) { var d = dayByDate[iso(addDays(ws, i))]; ['Am', 'Pm'].forEach(function (p) { slotsOf(d, p).forEach(function (s) { tot += s.h; }); }); }
      var el = document.getElementById('wkh'); if (el) el.textContent = fmtH(tot) + ' cette semaine';
    }
  }

  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t);
    setTimeout(function () { t.remove(); }, 3200);
  }

  /* ---------- Actions ---------- */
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
          var names = meta.SheetNames;
          state.sheet = true; render();
          var box = document.getElementById('sheetpick');
          var def = names.indexOf(settings.sheet) >= 0 ? settings.sheet : names[0];
          box.innerHTML = '<div class="row"><label>Quel onglet est le tien ?</label><select id="sheetsel">' + names.map(function (n) { return '<option' + (n === def ? ' selected' : '') + '>' + esc(n) + '</option>'; }).join('') + '</select></div><div class="row"><label></label><button class="btn" id="dogo">Charger cet onglet</button></div>';
          document.getElementById('dogo').onclick = function () {
            var nm = document.getElementById('sheetsel').value;
            try {
              var wb = XLSX.read(buf, { type: 'array', cellStyles: true, sheets: [nm] });
              var parsed = PlanifParse.parseWorkbook(wb, nm);
              if (!parsed.courses.length) throw new Error('Aucun cours trouvé dans cet onglet.');
              parsed.importedAt = iso(new Date());
              DATA = parsed; settings.sheet = nm; if (!groups().includes(settings.group)) settings.group = 'all';
              save('planif.data', DATA); save('planif.settings', settings); index(); resetNav();
              state.sheet = false; render(); toast('Planification mise à jour (' + parsed.days.length + ' jours).');
            } catch (e) { toast('Erreur : ' + e.message); }
          };
        } catch (e) { toast('Fichier illisible : ' + e.message); }
      };
      fr.readAsArrayBuffer(file);
    });
  }
  function exportICS() {
    var L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Mon horaire//FR', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Mes cours'];
    var stamp = iso(new Date()).replace(/-/g, '') + 'T000000Z', n = 0;
    DATA.days.forEach(function (d) {
      ['Am', 'Pm'].forEach(function (per) {
        slotsOf(d, per).forEach(function (s) {
          var c = courseById[s.c], t = times(per), ds = d.date.replace(/-/g, '');
          L.push('BEGIN:VEVENT', 'UID:' + ds + per + s.c + '@planif', 'DTSTAMP:' + stamp,
            'DTSTART:' + ds + 'T' + t[0].replace(':', '') + '00', 'DTEND:' + ds + 'T' + t[1].replace(':', '') + '00',
            'SUMMARY:' + c.name.replace(/[,;]/g, ' ') + ' (' + c.groupShort + ') – ' + fmtNum(s.h) + ' h' + (s.ev ? ' – ' + EV_LABEL[s.ev] : ''),
            'DESCRIPTION:' + c.ministry + ' module ' + c.module, 'END:VEVENT');
          n++;
        });
      });
    });
    L.push('END:VCALENDAR');
    var blob = new Blob([L.join('\r\n')], { type: 'text/calendar' }), a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'mes-cours.ics'; document.body.appendChild(a); a.click(); a.remove();
    toast(n + ' séances exportées.');
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest('[data-a]'); if (!el) return;
    var a = el.dataset.a, v = el.dataset.v;
    if (a === 'stop') return;
    if (a === 'tab') { state.tab = v; window.scrollTo(0, 0); }
    else if (a === 'group') { settings.group = v; save('planif.settings', settings); }
    else if (a === 'wk') { state.weekStart = v === '0' ? iso(mondayOf(now)) : iso(addDays(parse(state.weekStart), 7 * +v)); }
    else if (a === 'mo') {
      if (v === '0') state.month = iso(now).slice(0, 7);
      else { var p = state.month.split('-'); var d = new Date(+p[0], +p[1] - 1 + +v, 1); state.month = d.getFullYear() + '-' + pad(d.getMonth() + 1); }
    }
    else if (a === 'sel') { state.sel = v; }
    else if (a === 'open') { state.open = state.open === v ? null : v; }
    else if (a === 'settings') { state.sheet = true; }
    else if (a === 'closesheet') { if (e.target.closest('.sheet') && el.classList.contains('sheet-bg')) return; state.sheet = false; }
    else if (a === 'pick') { document.getElementById('file').click(); return; }
    else if (a === 'ics') { exportICS(); return; }
    else if (a === 'reset') { try { localStorage.removeItem('planif.data'); } catch (x) {} DATA = null; settings.group = 'all'; save('planif.settings', settings); index(); resetNav(); state.sheet = false; toast('Données effacées de cet appareil.'); }
    else return;
    render();
  });
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el.id === 'file' && el.files[0]) { importFile(el.files[0]); return; }
    if (el.dataset.a === 'groupsel') { settings.group = el.value; save('planif.settings', settings); render(); }
    else if (el.dataset.a === 't') {
      var k = el.dataset.v; settings[k.slice(0, 2)][+k[2]] = el.value; save('planif.settings', settings); render();
    }
  });

  // Mise à jour de l'heure (quand l'app reste ouverte)
  if (!qs.get('date')) setInterval(function () {
    var n = nowDate();
    if (iso(n) !== iso(now)) { now = n; resetNav(); }
    now = n; if (!state.sheet) render();
  }, 60000);
  document.addEventListener('visibilitychange', function () {
    if (!document.hidden && !qs.get('date')) { var n = nowDate(); if (iso(n) !== iso(now)) { now = n; resetNav(); } now = n; if (!state.sheet) render(); }
  });

  render();
  if ('serviceWorker' in navigator && location.protocol.indexOf('http') === 0) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
