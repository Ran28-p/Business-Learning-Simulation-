(function (global) {
  'use strict';

  function h(tag, cls, text) {
    var element = document.createElement(tag);
    if (cls) element.className = cls;
    if (text != null) element.textContent = text;
    return element;
  }

  function tableNode(name, columns, rows) {
    var table = h('table', 'lq-table'), wrap = h('div', 'lq-table-wrap'), thead = h('thead'), header = h('tr'), tbody = h('tbody');
    table.setAttribute('aria-label', 'Tabel ' + name);
    table.appendChild(h('caption', '', 'Tabel ' + name));
    columns.forEach(function (column) { header.appendChild(h('th', '', column)); });
    thead.appendChild(header); table.appendChild(thead);
    rows.forEach(function (row) {
      var tr = h('tr');
      row.forEach(function (cell) { tr.appendChild(h('td', '', cell)); });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody); wrap.appendChild(table);
    return wrap;
  }

  function render(text) {
    var value = String(text == null ? '' : text);
    var join = /^Tabel p\(id_pelanggan,\s*nama\):\s*((?:\([^()]*\)\s*)+)\.\s*Tabel o\(id_pelanggan,\s*nomor_pesanan\):\s*((?:\([^()]*\)\s*)+)\.\s*Catatan:\s*(.*?)\.\s*Hasil:\s*(.+?)\s*\?$/i.exec(value);
    if (join) {
      function readRows(source, columnCount) {
        var out = [], pattern = /\(([^()]*)\)/g, row;
        while ((row = pattern.exec(source))) out.push(row[1].split(',').map(function (cell) { return cell.trim(); }));
        return out.length && out.every(function (cells) { return cells.length === columnCount && cells.every(Boolean); }) ? out : null;
      }
      var pRows = readRows(join[1], 2), oRows = readRows(join[2], 2);
      if (pRows && oRows) {
        var joinCard = h('div', 'lq-question');
        joinCard.appendChild(tableNode('p', ['id_pelanggan', 'nama'], pRows));
        joinCard.appendChild(tableNode('o', ['id_pelanggan', 'nomor_pesanan'], oRows));
        joinCard.appendChild(h('p', 'lq-question__followup', 'Catatan: ' + join[3] + '. Hasil: ' + join[4] + ' ?'));
        return joinCard;
      }
    }

    var match = /Tabel\s+([A-Za-z_]\w*)\(([^)]+)\):\s*((?:\([^()]*\)\s*)+)/.exec(value);
    if (!match) {
      var list = /^Tabel\s+([A-Za-z_]\w*)\(([^)]+)\)\s+berisi:\s*((?:NULL|-?\d+)(?:\s*,\s*(?:NULL|-?\d+))*)\.\s*Hasil query:/i.exec(value);
      if (!list) return h('p', 'lq-question', value);
      var listCard = h('div', 'lq-question'), listValues = list[3].split(',').map(function (cell) { return [cell.trim()]; });
      listCard.appendChild(tableNode(list[1], list[2].split(',').map(function (column) { return column.trim(); }), listValues));
      listCard.appendChild(h('p', 'lq-question__followup', 'Hasil query: ' + value.slice(list.index + list[0].length).trim()));
      return listCard;
    }

    var columns = match[2].split(',').map(function (column) { return column.trim(); });
    var rows = [], tuplePattern = /\(([^()]*)\)/g, tuple;
    while ((tuple = tuplePattern.exec(match[3]))) rows.push(tuple[1].split(',').map(function (cell) { return cell.trim(); }));
    if (!columns.length || !rows.length || rows.some(function (row) { return row.length !== columns.length || row.some(function (cell) { return !cell; }); })) return h('p', 'lq-question', value);

    var card = h('div', 'lq-question');
    var before = value.slice(0, match.index).trim(), after = value.slice(match.index + match[0].length).trim().replace(/^\.\s*/, '');
    if (before) card.appendChild(h('p', 'lq-question__text', before));
    card.appendChild(tableNode(match[1], columns, rows));
    if (after) card.appendChild(h('p', 'lq-question__followup', after));
    return card;
  }

  global.LiveQuestionRenderer = { render: render };
})(window);
