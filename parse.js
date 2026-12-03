/* Lecture de la planification (Excel) -> données de l'app.
   Fonctionne dans le navigateur (XLSX global) et dans Node (module.exports). */
(function (root) {
  'use strict';

  var EVAL_COLORS = { 'FFC000': 'th', 'FFFF00': 'g1', '00B0F0': 'g2', '7030A0': 'g3' };
  var DAY_KINDS = {
    'FF0000': 'conge',
    'BDD7EE': 'ped',
    'A6CAEC': 'float',
    'DDEBF7': 'float',
    'A9D08E': 'recup'
  };

  function colName(n) { // 1 -> A
    var s = '';
    while (n > 0) { var m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function cell(ws, c, r) { return ws[colName(c) + r]; }
  function val(ws, c, r) { var x = cell(ws, c, r); return x ? x.v : undefined; }
  function rgb(x) {
    if (!x || !x.s || x.s.patternType !== 'solid' || !x.s.fgColor) return null;
    var f = x.s.fgColor;
    return f.rgb ? String(f.rgb).slice(-6).toUpperCase() : null;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function serialToISO(n) { // numéro de série Excel -> AAAA-MM-JJ (sans fuseau)
    var d = new Date(Math.round((n - 25569) * 86400000));
    return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
  }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : 0; }

  function parseSheet(ws, sheetName) {
    var courses = [];
    for (var c = 7; c <= 41; c += 2) {
      var name = val(ws, c, 3);
      if (!name) continue;
      var group = String(val(ws, c, 1) || '').replace(/\s+/g, '');
      var base = num(val(ws, c, 6)), ev = num(val(ws, c, 7));
      courses.push({
        id: colName(c), col: c, group: group,
        groupShort: (group.match(/EL[CN]\d$/) || [group])[0],
        name: String(name),
        ministry: String(val(ws, c, 4) || ''),
        module: String(val(ws, c, 5) || ''),
        teacher: String(val(ws, c, 2) || ''),
        base: base, evalH: ev, total: base + ev
      });
    }
    var days = [], dates = [], cur = null, lastRow = 229;
    var ref = ws['!ref'] ? ws['!ref'].match(/(\d+)$/) : null;
    if (ref) lastRow = parseInt(ref[1], 10);
    for (var r = 10; r <= lastRow; r++) {
      var d = val(ws, 4, r);
      var per = String(val(ws, 6, r) || '').trim();
      if (typeof d === 'number') {
        cur = { date: serialToISO(d), note: '', kind: null, slots: { Am: [], Pm: [] }, notes: { Am: '', Pm: '' } };
        days.push(cur); dates.push(cur.date);
        var k = DAY_KINDS[rgb(cell(ws, 4, r)) || ''] || DAY_KINDS[rgb(cell(ws, 7, r)) || ''];
        if (k) cur.kind = k;
      }
      if (!cur) continue;
      var key = per === 'Pm' ? 'Pm' : 'Am';
      var note = val(ws, 43, r);
      if (note) { cur.notes[key] = String(note).trim(); }
      courses.forEach(function (co) {
        var h = val(ws, co.col, r);
        if (typeof h === 'number' && h > 0) {
          var ev = EVAL_COLORS[rgb(cell(ws, co.col, r)) || ''] || null;
          cur.slots[key].push({ c: co.id, h: h, ev: ev });
        }
      });
    }
    days.forEach(function (d) {
      d.note = [d.notes.Am, d.notes.Pm].filter(Boolean).join(' / ');
    });
    // Ne garde que les jours utiles
    days = days.filter(function (d) { return d.slots.Am.length || d.slots.Pm.length || d.note || d.kind; });
    var teacher = String(val(ws, 7, 2) || val(ws, 9, 2) || '');
    return { sheet: sheetName, teacher: teacher, courses: courses, days: days, dates: dates };
  }

  function parseWorkbook(wb, sheetName) {
    var name = sheetName && wb.Sheets[sheetName] ? sheetName : null;
    if (!name) throw new Error('Onglet introuvable : ' + sheetName);
    return parseSheet(wb.Sheets[name], name);
  }


  function hiddenSet(wb) {
    var h = {};
    ((wb.Workbook && wb.Workbook.Sheets) || []).forEach(function (s) { if (s.Hidden) h[s.name] = true; });
    return h;
  }
  // Onglets utilisables pour le choix de l'onglet personnel
  function visibleSheetNames(wb) {
    var h = hiddenSet(wb);
    return wb.SheetNames.filter(function (n) { return n.charAt(0) !== '_' && !h[n]; });
  }

  /* Occupation de tous les enseignants et de tous les groupes (onglets de la planification) */
  function buildTeam(wb) {
    var hid = hiddenSet(wb), teacherNames = [];
    var te = wb.Sheets['_Enseignants'];
    if (te) for (var r = 1; r < 200; r++) { var v = val(te, 1, r); if (v) teacherNames.push(String(v).trim()); }
    var out = { teachers: {}, groups: {} };
    function pack(ds, labelFn) {
      var o = {};
      ds.days.forEach(function (d) {
        var am = [], pm = [];
        d.slots.Am.forEach(function (s) { am.push([labelFn(ds, s), s.h]); });
        d.slots.Pm.forEach(function (s) { pm.push([labelFn(ds, s), s.h]); });
        if (am.length || pm.length) o[d.date] = [am, pm];
      });
      return o;
    }
    function course(ds, s) { for (var i = 0; i < ds.courses.length; i++) if (ds.courses[i].id === s.c) return ds.courses[i]; return {}; }
    wb.SheetNames.forEach(function (n) {
      if (n.charAt(0) === '_' || hid[n]) return;
      var ws = wb.Sheets[n], g1 = val(ws, 7, 1), g2 = val(ws, 7, 2);
      var isGroup = String(g1 || '').replace(/\s+/g, '') === n.replace(/\s+/g, '');
      var isTeacher = !isGroup && (teacherNames.indexOf(n) >= 0 || String(g2 || '').trim() === n);
      if (!isGroup && !isTeacher) return;
      var ds = parseSheet(ws, n);
      if (isGroup) out.groups[n] = pack(ds, function (d, s) { var c = course(d, s); return c.name + (c.teacher ? ' · ' + c.teacher : ''); });
      else out.teachers[n] = pack(ds, function (d, s) { var c = course(d, s); return c.name + (c.group ? ' · ' + c.group : ''); });
    });
    out.gcourses = {};
    Object.keys(out.groups).forEach(function (n) {
      var ds = parseSheet(wb.Sheets[wb.SheetNames.filter(function (x) { return x.replace(/\s+/g, '') === n; })[0] || n], n);
      var byName = {}, list = [];
      ds.courses.forEach(function (c) {
        var o = byName[c.name];
        if (!o) { o = byName[c.name] = { n: c.name, t: [], k: c.ministry, tot: 0, sl: [], id: {} }; list.push(o); }
        if (c.teacher && o.t.indexOf(c.teacher) < 0) o.t.push(c.teacher);
        o.tot += c.total; o.id[c.id] = 1;
      });
      ds.days.forEach(function (d) {
        ['Am', 'Pm'].forEach(function (per, pi) {
          d.slots[per].forEach(function (s) {
            list.forEach(function (o) { if (o.id[s.c]) o.sl.push([d.date, pi, s.h, s.ev || 0]); });
          });
        });
      });
      out.gcourses[n] = list.filter(function (o) { return o.tot > 0 || o.sl.length; }).map(function (o) { return { n: o.n, t: o.t.join(', '), k: o.k, tot: o.tot, sl: o.sl }; });
    });
    return out;
  }

  var api = { parseSheet: parseSheet, parseWorkbook: parseWorkbook, serialToISO: serialToISO, buildTeam: buildTeam, visibleSheetNames: visibleSheetNames };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PlanifParse = api;
})(typeof self !== 'undefined' ? self : this);
