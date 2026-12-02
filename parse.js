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
      var group = String(val(ws, c, 1) || '');
      var base = num(val(ws, c, 6)), ev = num(val(ws, c, 7));
      courses.push({
        id: colName(c), col: c, group: group,
        groupShort: (group.match(/EL[CN]\d$/) || [group])[0],
        name: String(name),
        ministry: String(val(ws, c, 4) || ''),
        module: String(val(ws, c, 5) || ''),
        base: base, evalH: ev, total: base + ev
      });
    }
    var days = [], cur = null, lastRow = 229;
    var ref = ws['!ref'] ? ws['!ref'].match(/(\d+)$/) : null;
    if (ref) lastRow = parseInt(ref[1], 10);
    for (var r = 10; r <= lastRow; r++) {
      var d = val(ws, 4, r);
      var per = String(val(ws, 6, r) || '').trim();
      if (typeof d === 'number') {
        cur = { date: serialToISO(d), note: '', kind: null, slots: { Am: [], Pm: [] }, notes: { Am: '', Pm: '' } };
        days.push(cur);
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
    return { sheet: sheetName, teacher: teacher, courses: courses, days: days };
  }

  function parseWorkbook(wb, sheetName) {
    var name = sheetName && wb.Sheets[sheetName] ? sheetName : null;
    if (!name) throw new Error('Onglet introuvable : ' + sheetName);
    return parseSheet(wb.Sheets[name], name);
  }

  var api = { parseSheet: parseSheet, parseWorkbook: parseWorkbook, serialToISO: serialToISO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PlanifParse = api;
})(typeof self !== 'undefined' ? self : this);
