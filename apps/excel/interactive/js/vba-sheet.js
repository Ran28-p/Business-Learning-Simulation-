/* vba-sheet.js — model buku kerja mini + mesin rumus untuk simulator VBA.
 * Skrip biasa (tanpa modul, tanpa eval). Menempel ke globalThis.VBASheet.
 * Dipakai oleh vba-interpreter.js dan app.js. Dapat dimuat di Node untuk pengujian. */
(function (g) {
  'use strict';

  const MAX_ROW = 1048576;
  const MAX_COL = 16384;

  function colToNum(s) {
    let n = 0;
    for (const ch of s.toUpperCase()) n = n * 26 + (ch.charCodeAt(0) - 64);
    return n;
  }
  function numToCol(n) {
    let s = '';
    while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
    return s;
  }
  function parseRef(str) {
    const m = /^\$?([A-Za-z]{1,3})\$?(\d+)$/.exec(str.trim());
    if (!m) return null;
    const c = colToNum(m[1]); const r = parseInt(m[2], 10);
    if (c < 1 || c > MAX_COL || r < 1 || r > MAX_ROW) return null;
    return { r, c };
  }
  // "A1", "A1:B3", "A:A", "2:2" -> {r1,c1,r2,c2} atau null
  function parseAddress(str) {
    const parts = String(str).split(':');
    if (parts.length > 2) return null;
    const conv = (p, isEnd) => {
      p = p.trim();
      const ref = parseRef(p);
      if (ref) return ref;
      if (/^\$?[A-Za-z]{1,3}$/.test(p)) return { r: isEnd ? MAX_ROW : 1, c: colToNum(p.replace('$', '')), col: true };
      if (/^\$?\d+$/.test(p)) return { r: parseInt(p.replace('$', ''), 10), c: isEnd ? MAX_COL : 1, row: true };
      return null;
    };
    const a = conv(parts[0], false);
    if (!a) return null;
    const b = parts.length === 2 ? conv(parts[1], true) : a;
    if (!b) return null;
    return { r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.max(a.r, b.r), c2: Math.max(a.c, b.c) };
  }
  function addr(r, c, abs) { return abs ? `$${numToCol(c)}$${r}` : `${numToCol(c)}${r}`; }

  // ---- geser referensi relatif pada rumus (seperti mengisi rumus ke banyak sel) ----
  function shiftFormula(f, dr, dc) {
    if (!dr && !dc) return f;
    return f.split(/("(?:[^"]|"")*")/).map((part, i) => {
      if (i % 2 === 1) return part;
      return part.replace(/(?<![A-Za-z0-9_.])(\$?)([A-Za-z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/g, (m, dc1, col, dr1, row) => {
        const c = dc1 ? colToNum(col) : colToNum(col) + dc;
        const r = dr1 ? parseInt(row, 10) : parseInt(row, 10) + dr;
        if (c < 1 || c > MAX_COL || r < 1 || r > MAX_ROW) return '#REF!';
        return `${dc1}${numToCol(c)}${dr1}${r}`;
      });
    }).join('');
  }

  // ---- pembulatan ----
  function bankersRound(x, d) {
    const m = Math.pow(10, d || 0);
    const y = x * m;
    const f = Math.floor(y);
    const diff = y - f;
    let r;
    if (Math.abs(diff - 0.5) < 1e-9) r = (f % 2 === 0) ? f : f + 1;
    else r = Math.round(y);
    return r / m;
  }
  function excelRound(x, d) {
    const m = Math.pow(10, d || 0);
    const y = Math.abs(x) * m;
    const r = Math.floor(y + 0.5 + 1e-9);
    return Math.sign(x) * r / m;
  }

  // ---- format angka ala Format()/NumberFormat (pemisah gaya Indonesia) ----
  function formatNumber(x, pat) {
    pat = String(pat).replace(/"/g, '');
    if (!pat || pat.toLowerCase() === 'general') return numStr(x);
    if (isDatePattern(pat)) return formatDate(x, pat);
    const m = /^([^#0,.%]*)([#0,]*)(\.[#0]*)?(%?)(.*)$/.exec(pat);
    if (!m) return numStr(x);
    const prefix = m[1]; const intPat = m[2]; const fracPat = m[3] || ''; const pct = m[4]; const suffix = m[5];
    const v = pct ? x * 100 : x;
    const dec = fracPat ? fracPat.length - 1 : 0;
    const minFrac = (fracPat.match(/0/g) || []).length;
    const minInt = (intPat.match(/0/g) || []).length;
    let [ip, fp] = Math.abs(v).toFixed(dec).split('.');
    if (fp) { while (fp.length > minFrac && fp.endsWith('0')) fp = fp.slice(0, -1); }
    if (ip.length < minInt) ip = ip.padStart(minInt, '0');
    if (intPat.includes(',')) ip = ip.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    const neg = v < 0 && (Number(ip.replace(/\./g, '')) !== 0 || (fp && /[1-9]/.test(fp)));
    return `${neg ? '-' : ''}${prefix}${ip}${fp ? ',' + fp : ''}${pct}${suffix}`;
  }
  // Kebijakan regional tunggal: gaya Indonesia. Angka -> teks memakai koma desimal tanpa pemisah ribuan
  // (CStr(1.5) = "1,5"). Teks -> angka menerima "1,5", "1.234,5" dan, secara longgar, "10.5".
  function numStr(n) {
    const s = (Number.isInteger(n) && Math.abs(n) < 1e15) ? String(n) : String(parseFloat(n.toPrecision(15)));
    return s.replace('.', ',');
  }
  function parseNumber(str) {
    if (typeof str !== 'string') return NaN;
    let t = str.replace(/\s/g, '');
    if (t === '' || !/^[-+]?[\d.,]+(?:[eE][-+]?\d+)?$/.test(t)) return NaN;
    if (t.includes(',')) { t = t.replace(/\./g, '').replace(',', '.'); } else if (/^[-+]?\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    const n = Number(t);
    return Number.isNaN(n) ? NaN : n;
  }

  // ---- tanggal (serial Excel sistem 1900; akurat untuk tanggal >= 1 Maret 1900) ----
  const EPOCH = Date.UTC(1899, 11, 30);
  const MONTHS = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const MONTHS_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const DAYS = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  function dateToSerial(y, m, d) { return Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000); }
  function serialToYMD(serial) {
    const dt = new Date(EPOCH + Math.floor(serial) * 86400000);
    return { y: dt.getUTCFullYear(), m: dt.getUTCMonth() + 1, d: dt.getUTCDate(), wd: dt.getUTCDay() };
  }
  function formatDate(serial, pat) {
    const { y, m, d, wd } = serialToYMD(serial);
    const pad = (n) => String(n).padStart(2, '0');
    return String(pat).replace(/yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d/gi, (t) => {
      switch (t.toLowerCase()) {
        case 'yyyy': return String(y); case 'yy': return pad(y % 100);
        case 'mmmm': return MONTHS[m - 1]; case 'mmm': return MONTHS_SHORT[m - 1]; case 'mm': return pad(m); case 'm': return String(m);
        case 'dddd': return DAYS[wd]; case 'ddd': return DAYS[wd].slice(0, 3); case 'dd': return pad(d); default: return String(d);
      }
    });
  }
  const isDatePattern = (p) => !!p && /[dmy]/i.test(String(p).replace(/"[^"]*"/g, '')) && !/[#0]/.test(p);
  function parseDateText(str) {
    const t = String(str).trim();
    let m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(t);
    let y; let mo; let d;
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; } else if ((m = /^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/.exec(t))) { d = +m[1]; mo = +m[2]; y = +m[3]; } else return null;
    if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
    const serial = dateToSerial(y, mo, d); const back = serialToYMD(serial);
    return back.m === mo && back.d === d ? serial : null;
  }

  // ---- Sel, lembar, buku kerja ----
  class Sheet {
    constructor(wb, name) { this.wb = wb; this.name = name; this.cells = new Map(); this._max = null; }
    key(r, c) { return r * 20000 + c; }
    cell(r, c, create) {
      const k = this.key(r, c);
      let cell = this.cells.get(k);
      if (!cell && create) { cell = { v: null, f: null, fmt: {} }; this.cells.set(k, cell); this._max = null; }
      return cell;
    }
    maxExtent() {
      if (this._max) return this._max;
      let mr = 0; let mc = 0;
      for (const [k, cell] of this.cells) {
        if (cell.v === null && !cell.f) continue;
        mr = Math.max(mr, Math.floor(k / 20000)); mc = Math.max(mc, k % 20000);
      }
      this._max = { r: mr, c: mc };
      return this._max;
    }
    isFilled(r, c) {
      const cell = this.cell(r, c);
      return !!cell && (cell.f !== null || (cell.v !== null && cell.v !== ''));
    }
    getValue(r, c) {
      const cell = this.cell(r, c);
      if (!cell) return null;
      if (cell.f !== null) return this.wb.evalFormulaCell(this, r, c, cell);
      return cell.v;
    }
    setValue(r, c, v) {
      const cell = this.cell(r, c, true);
      cell.v = (v === '' ? null : v); cell.f = null; this._max = null;
      this.wb.touch(this, r, c);
    }
    setFormula(r, c, f) {
      const cell = this.cell(r, c, true);
      cell.f = f; cell.v = null; cell._ast = null; this._max = null;
      this.wb.touch(this, r, c);
    }
    setFmt(r, c, key, val) {
      const cell = this.cell(r, c, true);
      cell.fmt[key] = val;
      this.wb.touch(this, r, c);
    }
    clearCell(r, c, contentsOnly) {
      const k = this.key(r, c);
      const cell = this.cells.get(k);
      if (!cell) return;
      if (contentsOnly) { cell.v = null; cell.f = null; } else this.cells.delete(k);
      this._max = null;
      this.wb.touch(this, r, c);
    }
    display(r, c) {
      const cell = this.cell(r, c);
      if (!cell) return '';
      const v = this.getValue(r, c);
      if (v === null || v === undefined) return '';
      if (typeof v === 'number') {
        if (cell.fmt.numFmt) return formatNumber(v, cell.fmt.numFmt);
        return Number.isInteger(v) ? v.toLocaleString('id-ID') : v.toLocaleString('id-ID', { maximumFractionDigits: 6 });
      }
      if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
      return String(v);
    }
    state(r, c) {
      const cell = this.cell(r, c);
      return { text: this.display(r, c), v: this.getValue(r, c), fmt: cell ? Object.assign({}, cell.fmt) : {}, formula: cell && cell.f, bold: !!(cell && cell.fmt.bold), italic: !!(cell && cell.fmt.italic), fill: cell && cell.fmt.fill != null ? cell.fmt.fill : null, num: typeof (cell && cell.v) === 'number' };
    }
  }

  class Workbook {
    constructor() { this.sheets = []; this.active = null; this.onWrite = null; this.depth = 0; }
    addSheet(name) { const s = new Sheet(this, name); this.sheets.push(s); if (!this.active) this.active = s; return s; }
    sheet(name) { const n = String(name).toLowerCase(); return this.sheets.find((s) => s.name.toLowerCase() === n) || null; }
    touch(sheet, r, c) { if (this.onWrite) this.onWrite(sheet, r, c); }
    // spec: { sheets: { Nama: [[row1...],[row2...]] }, active: 'Nama' }
    static fromSpec(spec) {
      const wb = new Workbook();
      for (const name of Object.keys(spec.sheets)) {
        const sh = wb.addSheet(name);
        spec.sheets[name].forEach((row, i) => row.forEach((v, j) => {
          if (v === null || v === undefined || v === '') return;
          if (v && typeof v === 'object' && v.date) { sh.setValue(i + 1, j + 1, parseDateText(v.date)); sh.setFmt(i + 1, j + 1, 'numFmt', 'dd/mm/yyyy'); } else if (typeof v === 'string' && v[0] === '=') sh.setFormula(i + 1, j + 1, v); else sh.setValue(i + 1, j + 1, v);
        }));
      }
      if (spec.active && wb.sheet(spec.active)) wb.active = wb.sheet(spec.active);
      wb.onWrite = null;
      return wb;
    }
    snapshot() {
      const out = {};
      for (const sh of this.sheets) {
        const m = {};
        for (const [k, cell] of sh.cells) {
          const r = Math.floor(k / 20000); const c = k % 20000;
          if (cell.v === null && !cell.f && !Object.keys(cell.fmt).length) continue;
          m[addr(r, c)] = { v: sh.getValue(r, c), f: cell.f, fmt: Object.assign({}, cell.fmt) };
        }
        out[sh.name] = m;
      }
      return out;
    }
    evalFormulaCell(sheet, r, c, cell) {
      if (this.depth > 60) return '#REF!';
      this.depth++;
      try {
        if (!cell._ast) cell._ast = parseFormula(cell.f);
        return evalAst(cell._ast, this, sheet);
      } catch (e) {
        if (e && e.ferr) return e.ferr;
        return '#VALUE!';
      } finally { this.depth--; }
    }
  }

  // ---- mesin rumus ----
  class FErr { constructor(code) { this.ferr = code; } }
  function rv(rows, cols, vals) { return { rv: true, rows, cols, vals }; }

  function tokenizeFormula(src) {
    const t = []; let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '"') {
        let j = i + 1; let s = '';
        for (;;) { if (j >= src.length) throw new FErr('#VALUE!'); if (src[j] === '"') { if (src[j + 1] === '"') { s += '"'; j += 2; continue; } break; } s += src[j++]; }
        t.push({ k: 'str', v: s }); i = j + 1; continue;
      }
      let m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(src.slice(i));
      if (m) { t.push({ k: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      m = /^(?:'([^']+)'|([A-Za-z_][A-Za-z0-9_.]*))!/.exec(src.slice(i));
      let sheetName = null;
      if (m) { sheetName = m[1] || m[2]; i += m[0].length; }
      m = /^\$?[A-Za-z]{1,3}\$?\d+(?![A-Za-z0-9_(])(?::\$?[A-Za-z]{1,3}\$?\d+)?/.exec(src.slice(i));
      if (m) { t.push({ k: 'ref', v: m[0], sheet: sheetName }); i += m[0].length; continue; }
      if (sheetName) throw new FErr('#REF!');
      m = /^[A-Za-z_][A-Za-z0-9_.]*/.exec(src.slice(i));
      if (m) {
        const w = m[0]; i += w.length;
        if (src[i] === '(') t.push({ k: 'fn', v: w.toUpperCase() });
        else if (/^true$/i.test(w)) t.push({ k: 'bool', v: true });
        else if (/^false$/i.test(w)) t.push({ k: 'bool', v: false });
        else throw new FErr('#NAME?');
        continue;
      }
      m = /^(<=|>=|<>|[-+*/^&=<>(),%])/.exec(src.slice(i));
      if (m) { t.push({ k: 'op', v: m[0] }); i += m[0].length; continue; }
      throw new FErr('#NAME?');
    }
    return t;
  }

  function parseFormula(f) {
    let src = String(f);
    if (src[0] === '=') src = src.slice(1);
    const toks = tokenizeFormula(src); let p = 0;
    const peek = () => toks[p];
    const isOp = (v) => peek() && peek().k === 'op' && peek().v === v;
    const PREC = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };
    function primary() {
      const tk = toks[p++];
      if (!tk) throw new FErr('#VALUE!');
      if (tk.k === 'num' || tk.k === 'str' || tk.k === 'bool') return { t: 'lit', v: tk.v };
      if (tk.k === 'ref') return { t: 'ref', v: tk.v, sheet: tk.sheet };
      if (tk.k === 'fn') {
        p++; const args = [];
        if (!isOp(')')) { for (;;) { args.push(expr(0)); if (isOp(',')) { p++; continue; } break; } }
        if (!isOp(')')) throw new FErr('#VALUE!');
        p++; return { t: 'fn', name: tk.v, args };
      }
      if (tk.k === 'op' && tk.v === '(') { const e = expr(0); if (!isOp(')')) throw new FErr('#VALUE!'); p++; return e; }
      if (tk.k === 'op' && tk.v === '-') return { t: 'neg', a: expr(5) };
      if (tk.k === 'op' && tk.v === '+') return expr(5);
      throw new FErr('#VALUE!');
    }
    function expr(min) {
      let left = primary();
      while (isOp('%')) { p++; left = { t: 'bin', op: '/', a: left, b: { t: 'lit', v: 100 } }; }
      for (;;) {
        const tk = peek();
        if (!tk || tk.k !== 'op' || !(tk.v in PREC) || PREC[tk.v] < min) break;
        p++;
        const right = expr(PREC[tk.v] + 1);
        left = { t: 'bin', op: tk.v, a: left, b: right };
      }
      return left;
    }
    const ast = expr(0);
    if (p < toks.length) throw new FErr('#VALUE!');
    return ast;
  }

  function num(v) {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string' && v[0] === '#') throw new FErr(v);
    const n = parseNumber(String(v));
    if (Number.isNaN(n)) throw new FErr('#VALUE!');
    return n;
  }
  function scalarOf(v) { return v && v.rv ? (v.vals.length ? v.vals[0] : null) : v; }
  function textOf(v) { return v === null || v === undefined ? '' : typeof v === 'boolean' ? (v ? 'TRUE' : 'FALSE') : typeof v === 'number' ? numStr(v) : String(v); }

  function evalAst(n, wb, sheet) {
    switch (n.t) {
      case 'lit': return n.v;
      case 'neg': return -num(scalarOf(evalAst(n.a, wb, sheet)));
      case 'ref': {
        const sh = n.sheet ? wb.sheet(n.sheet) : sheet;
        if (!sh) throw new FErr('#REF!');
        const a = parseAddress(n.v);
        if (a.r1 === a.r2 && a.c1 === a.c2) return sh.getValue(a.r1, a.c1);
        const vals = [];
        for (let r = a.r1; r <= a.r2; r++) for (let c = a.c1; c <= a.c2; c++) vals.push(sh.getValue(r, c));
        return rv(a.r2 - a.r1 + 1, a.c2 - a.c1 + 1, vals);
      }
      case 'bin': {
        if (n.op === '&') return textOf(scalarOf(evalAst(n.a, wb, sheet))) + textOf(scalarOf(evalAst(n.b, wb, sheet)));
        const a = scalarOf(evalAst(n.a, wb, sheet)); const b = scalarOf(evalAst(n.b, wb, sheet));
        if (['=', '<>', '<', '>', '<=', '>='].includes(n.op)) return compare(a, b, n.op);
        const x = num(a); const y = num(b);
        switch (n.op) {
          case '+': return x + y; case '-': return x - y; case '*': return x * y;
          case '/': if (y === 0) throw new FErr('#DIV/0!'); return x / y;
          case '^': return Math.pow(x, y);
          default: throw new FErr('#VALUE!');
        }
      }
      case 'fn': {
        if (n.name === 'IFERROR') {
          try { const r = evalAst(n.args[0], wb, sheet); if (typeof r === 'string' && /^#(DIV\/0!|N\/A|VALUE!|REF!|NAME\?|NUM!)$/.test(r)) return evalAst(n.args[1], wb, sheet); return r; } catch (e) { if (e && e.ferr) return evalAst(n.args[1], wb, sheet); throw e; }
        }
        if (n.name === 'IF') {
          const cond = scalarOf(evalAst(n.args[0], wb, sheet));
          const truth = typeof cond === 'boolean' ? cond : num(cond) !== 0;
          if (truth) return n.args[1] ? evalAst(n.args[1], wb, sheet) : true;
          return n.args[2] ? evalAst(n.args[2], wb, sheet) : false;
        }
        const fn = FN[n.name];
        if (!fn) throw new FErr('#NAME?');
        return fn(n.args.map((a) => evalAst(a, wb, sheet)));
      }
      default: throw new FErr('#VALUE!');
    }
  }

  function compare(a, b, op) {
    let c;
    const isNum = (v) => typeof v === 'number';
    if (isNum(a) && isNum(b)) c = a - b;
    else if ((a === null || isNum(a)) && (b === null || isNum(b))) c = (a || 0) - (b || 0);
    else if (typeof a === 'string' && typeof b === 'string') { const x = a.toLowerCase(); const y = b.toLowerCase(); c = x < y ? -1 : x > y ? 1 : 0; }
    else if (a === null && typeof b === 'string') c = b === '' ? 0 : -1;
    else if (b === null && typeof a === 'string') c = a === '' ? 0 : 1;
    else c = typeof a === 'string' ? 1 : -1;
    switch (op) {
      case '=': return c === 0; case '<>': return c !== 0; case '<': return c < 0;
      case '>': return c > 0; case '<=': return c <= 0; default: return c >= 0;
    }
  }

  function flatNums(args, strictDirect) {
    const out = [];
    for (const a of args) {
      if (a && a.rv) { for (const v of a.vals) { if (typeof v === 'number') out.push(v); else if (typeof v === 'string' && v[0] === '#') throw new FErr(v); } }
      else if (strictDirect) out.push(num(a));
      else if (typeof a === 'number') out.push(a);
    }
    return out;
  }
  function matchCrit(v, crit) {
    let op = '='; let rhs = crit;
    if (typeof crit === 'string') {
      const m = /^(<=|>=|<>|<|>|=)(.*)$/.exec(crit);
      if (m) { op = m[1]; rhs = m[2]; }
      if (rhs !== '' && !Number.isNaN(Number(rhs))) rhs = Number(rhs);
    }
    if (typeof rhs === 'string' && /[*?]/.test(rhs) && (op === '=' || op === '<>')) {
      const re = new RegExp('^' + rhs.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$', 'i');
      const hit = typeof v === 'string' && re.test(v);
      return op === '=' ? hit : !hit;
    }
    if (typeof rhs === 'number' && typeof v !== 'number') return op === '<>';
    if (typeof rhs === 'string' && typeof v === 'number') return op === '<>';
    return compare(v === undefined ? null : v, rhs, op);
  }

  const FN = {
    SUM: (a) => flatNums(a, true).reduce((s, x) => s + x, 0),
    AVERAGE: (a) => { const n = flatNums(a, true); if (!n.length) throw new FErr('#DIV/0!'); return n.reduce((s, x) => s + x, 0) / n.length; },
    MAX: (a) => { const n = flatNums(a, true); return n.length ? Math.max(...n) : 0; },
    MIN: (a) => { const n = flatNums(a, true); return n.length ? Math.min(...n) : 0; },
    COUNT: (a) => flatNums(a, false).length,
    COUNTA: (a) => a.reduce((s, x) => s + (x && x.rv ? x.vals.filter((v) => v !== null && v !== '').length : (x === null ? 0 : 1)), 0),
    COUNTIF: (a) => (a[0].vals || [a[0]]).filter((v) => matchCrit(v, scalarOf(a[1]))).length,
    SUMIF: (a) => {
      const rng = a[0].vals || [a[0]]; const sumr = a[2] ? (a[2].vals || [a[2]]) : rng; let s = 0;
      rng.forEach((v, i) => { if (matchCrit(v, scalarOf(a[1])) && typeof sumr[i] === 'number') s += sumr[i]; });
      return s;
    },
    ROUND: (a) => excelRound(num(scalarOf(a[0])), a[1] === undefined ? 0 : num(scalarOf(a[1]))),
    ABS: (a) => Math.abs(num(scalarOf(a[0]))),
    INT: (a) => Math.floor(num(scalarOf(a[0]))),
    AND: (a) => a.every((x) => (x && x.rv ? x.vals : [x]).every((v) => (typeof v === 'boolean' ? v : num(v) !== 0))),
    OR: (a) => a.some((x) => (x && x.rv ? x.vals : [x]).some((v) => (typeof v === 'boolean' ? v : num(v) !== 0))),
    LARGE: (a) => { const n = flatNums([a[0]], false).sort((x, y) => y - x); const k = num(scalarOf(a[1])); if (k < 1 || k > n.length) throw new FErr('#NUM!'); return n[k - 1]; },
    SMALL: (a) => { const n = flatNums([a[0]], false).sort((x, y) => x - y); const k = num(scalarOf(a[1])); if (k < 1 || k > n.length) throw new FErr('#NUM!'); return n[k - 1]; },
    ROUNDUP: (a) => { const d = a[1] === undefined ? 0 : num(scalarOf(a[1])); const m = Math.pow(10, d); const x = num(scalarOf(a[0])); return Math.sign(x) * Math.ceil(Math.abs(x) * m - 1e-9) / m; },
    ROUNDDOWN: (a) => { const d = a[1] === undefined ? 0 : num(scalarOf(a[1])); const m = Math.pow(10, d); const x = num(scalarOf(a[0])); return Math.sign(x) * Math.floor(Math.abs(x) * m + 1e-9) / m; },
    MOD: (a) => { const x = num(scalarOf(a[0])); const y = num(scalarOf(a[1])); if (y === 0) throw new FErr('#DIV/0!'); return x - y * Math.floor(x / y); },
    SQRT: (a) => { const x = num(scalarOf(a[0])); if (x < 0) throw new FErr('#NUM!'); return Math.sqrt(x); },
    LEN: (a) => textOf(scalarOf(a[0])).length,
    UPPER: (a) => textOf(scalarOf(a[0])).toUpperCase(),
    LOWER: (a) => textOf(scalarOf(a[0])).toLowerCase(),
    TRIM: (a) => textOf(scalarOf(a[0])).trim().replace(/ {2,}/g, ' '),
    LEFT: (a) => textOf(scalarOf(a[0])).slice(0, a[1] === undefined ? 1 : num(scalarOf(a[1]))),
    RIGHT: (a) => { const t = textOf(scalarOf(a[0])); const n = a[1] === undefined ? 1 : num(scalarOf(a[1])); return n === 0 ? '' : t.slice(-n); },
    MID: (a) => textOf(scalarOf(a[0])).substr(num(scalarOf(a[1])) - 1, num(scalarOf(a[2]))),
    CONCATENATE: (a) => a.map((x) => textOf(scalarOf(x))).join(''),
    TEXT: (a) => { const v = scalarOf(a[0]); return typeof v === 'number' ? formatNumber(v, textOf(scalarOf(a[1]))) : textOf(v); },
    DATE: (a) => dateToSerial(num(scalarOf(a[0])), num(scalarOf(a[1])), num(scalarOf(a[2]))),
    YEAR: (a) => serialToYMD(num(scalarOf(a[0]))).y,
    MONTH: (a) => serialToYMD(num(scalarOf(a[0]))).m,
    DAY: (a) => serialToYMD(num(scalarOf(a[0]))).d,
    EDATE: (a) => { const { y, m, d } = serialToYMD(num(scalarOf(a[0]))); const t = m - 1 + num(scalarOf(a[1])); const yy = y + Math.floor(t / 12); const mm = ((t % 12) + 12) % 12 + 1; const last = serialToYMD(dateToSerial(yy, mm + 1, 0)).d; return dateToSerial(yy, mm, Math.min(d, last)); },
    EOMONTH: (a) => { const { y, m } = serialToYMD(num(scalarOf(a[0]))); const t = m - 1 + num(scalarOf(a[1])); const yy = y + Math.floor(t / 12); const mm = ((t % 12) + 12) % 12 + 1; return dateToSerial(yy, mm + 1, 0); },
    PMT: (a) => {
      const r = num(scalarOf(a[0])); const n = num(scalarOf(a[1])); const pv = num(scalarOf(a[2])); const fv = a[3] === undefined ? 0 : num(scalarOf(a[3])); const ty = a[4] === undefined ? 0 : num(scalarOf(a[4]));
      if (r === 0) return -(pv + fv) / n;
      const f = Math.pow(1 + r, n);
      return -(pv * f + fv) * r / ((1 + r * ty) * (f - 1));
    },
    MATCH: (a) => {
      const key = scalarOf(a[0]); const t = a[1]; const type = a[2] === undefined ? 1 : num(scalarOf(a[2])); const vals = t.vals || [t];
      if (type === 0) { const i = vals.findIndex((v) => compare(v, key, '=')); if (i < 0) throw new FErr('#N/A'); return i + 1; }
      let hit = -1; for (let i = 0; i < vals.length; i++) { if (type > 0 ? compare(vals[i], key, '<=') : compare(vals[i], key, '>=')) hit = i; else break; }
      if (hit < 0) throw new FErr('#N/A'); return hit + 1;
    },
    INDEX: (a) => {
      const t = a[0]; const r = num(scalarOf(a[1])); const c = a[2] === undefined ? 1 : num(scalarOf(a[2]));
      if (!t.rv) return t;
      const rr = t.rows === 1 && a[2] === undefined ? 1 : r; const cc = t.rows === 1 && a[2] === undefined ? r : c;
      if (rr < 1 || rr > t.rows || cc < 1 || cc > t.cols) throw new FErr('#REF!');
      return t.vals[(rr - 1) * t.cols + cc - 1];
    },
    SUMIFS: (a) => {
      const sumr = a[0].vals; let s = 0;
      for (let i = 0; i < sumr.length; i++) { let ok = true; for (let k = 1; k + 1 < a.length; k += 2) if (!matchCrit(a[k].vals[i], scalarOf(a[k + 1]))) { ok = false; break; } if (ok && typeof sumr[i] === 'number') s += sumr[i]; }
      return s;
    },
    COUNTIFS: (a) => {
      let n = 0; const len = a[0].vals.length;
      for (let i = 0; i < len; i++) { let ok = true; for (let k = 0; k + 1 < a.length; k += 2) if (!matchCrit(a[k].vals[i], scalarOf(a[k + 1]))) { ok = false; break; } if (ok) n++; }
      return n;
    },
    VLOOKUP: (a) => {
      const key = scalarOf(a[0]); const t = a[1]; const col = num(scalarOf(a[2]));
      const exact = a[3] !== undefined && scalarOf(a[3]) === false;
      if (!t.rv || col < 1 || col > t.cols) throw new FErr('#REF!');
      let hit = -1;
      for (let r = 0; r < t.rows; r++) {
        const v = t.vals[r * t.cols];
        if (exact) { if (compare(v, key, '=')) { hit = r; break; } } else if (compare(v, key, '<=')) hit = r; else break;
      }
      if (hit < 0) throw new FErr('#N/A');
      return t.vals[hit * t.cols + col - 1];
    },
  };

  g.VBASheet = {
    MAX_ROW, MAX_COL, Workbook, Sheet, FN, FErr, rv,
    colToNum, numToCol, parseRef, parseAddress, addr, shiftFormula, bankersRound, excelRound, formatNumber, numStr, parseNumber, compare, matchCrit,
    dateToSerial, serialToYMD, formatDate, isDatePattern, parseDateText, MONTHS, MONTHS_SHORT, DAYS,
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
