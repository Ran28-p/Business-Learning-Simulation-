/* vba-interpreter.js — penerjemah subset VBA yang aman (tanpa eval / new Function).
 * Menempel ke globalThis.VBAEngine. Bergantung pada vba-sheet.js (globalThis.VBASheet).
 * Mendukung: Sub/Function, Dim/Const/ReDim, If/ElseIf/Else, For/For Each, Do/While,
 * Select Case, With, Exit, On Error Resume Next, MsgBox/InputBox/Debug.Print,
 * objek Range/Cells/Worksheets/WorksheetFunction, fungsi teks & matematika umum. */
(function (g) {
  'use strict';
  const S = g.VBASheet;
  if (!S) throw new Error('vba-sheet.js harus dimuat lebih dulu');

  const MAX_STEPS = 300000;
  const MAX_DEPTH = 100;

  class VBAError extends Error {
    constructor(kind, number, title, message, line) {
      super(message);
      this.name = 'VBAError'; this.kind = kind; this.number = number; this.title = title; this.line = line || null;
    }
  }
  const syntax = (line, msg) => new VBAError('syntax', 0, 'Syntax error', msg, line);
  const rt = (number, title, msg, line) => new VBAError('runtime', number, title, msg, line);
  const typeMismatch = (detail) => rt(13, 'Type mismatch', `Tipe data tidak cocok${detail ? ': ' + detail : ''}.`);

  // ============================== LEXER ==============================
  const STRFN = new Set(['left', 'right', 'mid', 'trim', 'ltrim', 'rtrim', 'ucase', 'lcase', 'chr', 'space', 'string', 'format', 'str']);
  const NO_LABEL = new Set(['else', 'loop', 'wend', 'next', 'end', 'do', 'then']);
  function tokenizeLine(s, lineNo) {
    const t = []; let i = 0;
    while (i < s.length) {
      const ch = s[i];
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === "'") break;
      if (/[\u201C\u201D\u2018\u2019]/.test(ch)) throw syntax(lineNo, 'Tanda kutip lengkung (“ ” ‘ ’) tidak dikenali VBA. Ketik kutip lurus ".');
      if (ch === '"') {
        let j = i + 1; let str = '';
        for (;;) {
          if (j >= s.length) throw syntax(lineNo, 'Teks diawali tanda kutip " tetapi tidak ditutup.');
          if (s[j] === '"') { if (s[j + 1] === '"') { str += '"'; j += 2; continue; } break; }
          str += s[j++];
        }
        t.push({ k: 'str', v: str }); i = j + 1; continue;
      }
      const prev = t[t.length - 1];
      const prevIsValue = prev && (prev.k === 'id' || prev.k === 'num' || prev.k === 'str' || (prev.k === 'op' && prev.v === ')'));
      let m = /^(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(s.slice(i));
      if (m && !(ch === '.' && prevIsValue)) { t.push({ k: 'num', v: parseFloat(m[0]) }); i += m[0].length; if (/[#!@%]/.test(s[i] || '')) i++; continue; }
      m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i));
      if (m) {
        const w = m[0]; t.push({ k: 'id', v: w, l: w.toLowerCase() }); i += w.length;
        if (s[i] === '$' && STRFN.has(w.toLowerCase())) i++;
        continue;
      }
      m = /^(:=|<>|<=|>=|[-+*/\\^&=<>(),.:;])/.exec(s.slice(i));
      if (m) { t.push({ k: 'op', v: m[0] }); i += m[0].length; continue; }
      throw syntax(lineNo, `Karakter "${ch}" tidak dikenali.`);
    }
    return t;
  }

  function lexProgram(src) {
    const raw = String(src).split(/\r?\n/);
    const stmts = [];
    for (let n = 0; n < raw.length; n++) {
      let line = raw[n]; const startNo = n + 1;
      while (/\s_\s*$/.test(line) && n + 1 < raw.length) { line = line.replace(/\s_\s*$/, ' ') + raw[++n]; }
      if (/^\s*rem\b/i.test(line)) continue;
      const toks = tokenizeLine(line, startNo);
      if (!toks.length) continue;
      let cur = []; let firstStmt = true;
      // If satu baris: seluruh pernyataan setelah Then (dipisah ':') milik If tersebut, jangan dipecah di sini.
      let oneLineIf = false;
      if (toks[0].k === 'id' && toks[0].l === 'if') {
        let depth = 0;
        for (let i = 1; i < toks.length; i++) {
          if (toks[i].k === 'op' && toks[i].v === '(') depth++; else if (toks[i].k === 'op' && toks[i].v === ')') depth--;
          else if (depth === 0 && toks[i].k === 'id' && toks[i].l === 'then') { oneLineIf = i < toks.length - 1 && !(toks[i + 1].k === 'op' && toks[i + 1].v === ':' && i + 2 >= toks.length); break; }
        }
      }
      if (oneLineIf) { stmts.push({ line: startNo, toks, label: false }); continue; }
      for (const tk of toks) {
        if (tk.k === 'op' && tk.v === ':') {
          if (cur.length) { stmts.push({ line: startNo, toks: cur, label: firstStmt && cur.length === 1 && cur[0].k === 'id' && !NO_LABEL.has(cur[0].l) }); firstStmt = false; }
          cur = [];
        } else cur.push(tk);
      }
      if (cur.length) stmts.push({ line: startNo, toks: cur });
    }
    return stmts;
  }

  // ============================== PARSER ==============================
  const BINPREC = { or: 1, xor: 2, and: 3, '=': 5, '<>': 5, '<': 5, '>': 5, '<=': 5, '>=': 5, is: 5, like: 5, '&': 6, '+': 7, '-': 7, mod: 8, '\\': 9, '*': 10, '/': 10, '^': 12 };

  function parse(src) {
    const stmts = lexProgram(src);
    let pos = 0;
    const prog = { procs: new Map(), moduleDecls: [], explicit: false, source: src, types: new Map(), enums: [], base: 0, compareText: false };

    const cur = () => stmts[pos];
    const isId = (tk, w) => tk && tk.k === 'id' && tk.l === w;
    const isOp = (tk, v) => tk && tk.k === 'op' && tk.v === v;

    function exprParser(toks, line) {
      let p = 0;
      const peek = () => toks[p];
      const err = (m) => syntax(line, m);
      function binOpOf(tk) {
        if (!tk) return null;
        if (tk.k === 'op' && tk.v in BINPREC) return tk.v;
        if (tk.k === 'id' && ['or', 'xor', 'and', 'mod', 'is', 'like'].includes(tk.l)) return tk.l;
        return null;
      }
      function parseArgs() { // setelah '(' sudah dikonsumsi
        const args = [];
        if (isOp(peek(), ')')) { p++; return args; }
        for (;;) {
          if (isOp(peek(), ',')) { args.push(null); p++; continue; }
          let name = null;
          if (peek() && peek().k === 'id' && isOp(toks[p + 1], ':=')) { name = peek().l; p += 2; }
          args.push({ name, e: parseExpr(0) });
          if (isOp(peek(), ',')) { p++; if (isOp(peek(), ')')) { args.push(null); p++; return args; } continue; }
          if (isOp(peek(), ')')) { p++; return args; }
          throw err('Tanda kurung atau koma tidak sesuai pada daftar argumen.');
        }
      }
      function parsePostfix() {
        const tk = toks[p];
        let node;
        if (!tk) throw err('Ekspresi tidak lengkap.');
        if (isOp(tk, '.')) { p++; const nm = toks[p++]; if (!nm || nm.k !== 'id') throw err('Nama anggota diharapkan setelah titik.'); node = { t: 'member', obj: { t: 'withobj' }, name: nm.l, orig: nm.v, args: null, line }; if (isOp(peek(), '(')) { p++; node.args = parseArgs(); } }
        else if (tk.k === 'id' && tk.l === 'new') {
          p++; let tn = toks[p++]; if (!tn || tn.k !== 'id') throw err('Nama tipe diharapkan setelah New.');
          let nm = tn.l; while (isOp(peek(), '.')) { p++; nm = toks[p++].l; }
          return { t: 'new', type: nm, line };
        }
        else if (tk.k === 'id') { p++; node = { t: 'ident', name: tk.l, orig: tk.v, line }; if (isOp(peek(), '(')) { p++; node = { t: 'call', name: tk.l, orig: tk.v, args: parseArgs(), line }; } }
        else if (tk.k === 'num') { p++; return { t: 'num', v: tk.v }; }
        else if (tk.k === 'str') { p++; return { t: 'str', v: tk.v }; }
        else if (isOp(tk, '(')) { p++; const e = parseExpr(0); if (!isOp(peek(), ')')) throw err('Tanda kurung buka "(" tidak memiliki pasangan ")".'); p++; node = { t: 'paren', e }; }
        else throw err(`Bagian "${tk.v}" tidak diharapkan di sini.`);
        while (isOp(peek(), '.')) {
          p++; const nm = toks[p++];
          if (!nm || nm.k !== 'id') throw err('Nama anggota diharapkan setelah titik.');
          const m = { t: 'member', obj: node, name: nm.l, orig: nm.v, args: null, line };
          if (isOp(peek(), '(')) { p++; m.args = parseArgs(); }
          node = m;
        }
        return node;
      }
      function parseUnary() {
        const tk = peek();
        if (isOp(tk, '-')) { p++; return { t: 'un', op: '-', a: parseBin(12) }; }
        if (isOp(tk, '+')) { p++; return parseBin(12); }
        if (isId(tk, 'not')) { p++; return { t: 'un', op: 'not', a: parseBin(5) }; }
        return parsePostfix();
      }
      function parseBin(min) {
        let left = parseUnary();
        for (;;) {
          const op = binOpOf(peek());
          if (!op || BINPREC[op] < min) break;
          p++;
          const right = parseBin(BINPREC[op] + 1);
          left = { t: 'bin', op, a: left, b: right, line };
        }
        return left;
      }
      function parseExpr(min) { return parseBin(min); }
      return { toks, get pos() { return p; }, set pos(v) { p = v; }, peek, parseExpr, parsePostfix, parseArgs, atEnd: () => p >= toks.length, err };
    }

    function parseTypeName(ep) {
      // setelah As
      let tk = ep.peek(); ep.isNew = false;
      if (isId(tk, 'new')) { ep.isNew = true; ep.pos++; tk = ep.peek(); }
      if (!tk || tk.k !== 'id') throw ep.err('Nama tipe data diharapkan setelah As.');
      let name = tk.l; ep.pos++;
      while (isOp(ep.peek(), '.')) { ep.pos++; name = ep.peek().l; ep.pos++; }
      if (isOp(ep.peek(), '*')) { ep.pos += 2; }
      return name;
    }

    function parseDimList(ep, line) {
      const vars = [];
      for (;;) {
        const nm = ep.peek();
        if (!nm || nm.k !== 'id') throw ep.err('Nama variabel diharapkan setelah Dim.');
        ep.pos++;
        const v = { name: nm.l, orig: nm.v, type: 'variant', arr: null };
        if (isOp(ep.peek(), '(')) {
          ep.pos++; v.arr = [];
          while (!isOp(ep.peek(), ')')) {
            if (ep.atEnd()) throw ep.err('Tanda kurung pada deklarasi larik tidak ditutup.');
            const a = ep.parseExpr(0);
            if (isId(ep.peek(), 'to')) { ep.pos++; v.arr.push({ lo: a, hi: ep.parseExpr(0) }); } else v.arr.push({ lo: null, hi: a });
            if (isOp(ep.peek(), ',')) ep.pos++;
          }
          ep.pos++;
        }
        if (isId(ep.peek(), 'as')) { ep.pos++; v.type = parseTypeName(ep); v.isNew = !!ep.isNew; }
        v.line = line;
        vars.push(v);
        if (isOp(ep.peek(), ',')) { ep.pos++; continue; }
        break;
      }
      return vars;
    }

    function parseStatementFromTokens(toks, line) {
      const ep = exprParser(toks, line);
      const first = toks[0];
      const kw = first.k === 'id' ? first.l : null;
      switch (kw) {
        case 'dim': case 'private': case 'public': case 'static': {
          ep.pos = 1;
          if (kw !== 'dim' && kw !== 'static' && (isId(ep.peek(), 'sub') || isId(ep.peek(), 'function'))) break;
          if (isId(ep.peek(), 'const')) { ep.pos++; return parseConst(ep, line); }
          return { t: 'dim', vars: parseDimList(ep, line), line, static: kw === 'static' };
        }
        case 'const': ep.pos = 1; return parseConst(ep, line);
        case 'redim': {
          ep.pos = 1; let preserve = false;
          if (isId(ep.peek(), 'preserve')) { preserve = true; ep.pos++; }
          const vars = parseDimList(ep, line);
          return { t: 'redim', vars, preserve, line };
        }
        case 'set': {
          ep.pos = 1;
          const target = ep.parsePostfix();
          if (!isOp(ep.peek(), '=')) throw ep.err('Set harus diikuti tanda "=".');
          ep.pos++;
          return { t: 'assign', target, value: ep.parseExpr(0), set: true, line };
        }
        case 'call': {
          ep.pos = 1;
          const e = ep.parsePostfix();
          if (!ep.atEnd()) throw ep.err('Sisa kode setelah Call tidak dikenali.');
          return { t: 'call', expr: e, line };
        }
        case 'exit': {
          const w = toks[1] && toks[1].l;
          if (!['for', 'do', 'sub', 'function', 'while'].includes(w)) throw ep.err('Exit harus diikuti For, Do, Sub, atau Function.');
          return { t: 'exit', what: w, line };
        }
        case 'on': {
          if (isId(toks[1], 'error') && isId(toks[2], 'resume') && isId(toks[3], 'next')) return { t: 'onerror', mode: 'next', line };
          if (isId(toks[1], 'error') && isId(toks[2], 'goto')) {
            if (toks[3] && toks[3].k === 'num' && toks[3].v === 0) return { t: 'onerror', mode: 'off', line };
            if (toks[3] && toks[3].k === 'id') return { t: 'onerror', mode: 'goto', label: toks[3].l, line };
          }
          throw syntax(line, 'Bentuk yang didukung: On Error Resume Next, On Error GoTo NamaLabel, dan On Error GoTo 0.');
        }
        case 'goto':
          if (toks[1] && toks[1].k === 'id' && toks.length === 2) return { t: 'goto', label: toks[1].l, line };
          throw syntax(line, 'Bentuk yang benar: GoTo NamaLabel.');
        case 'resume':
          if (isId(toks[1], 'next')) return { t: 'resume', mode: 'next', line };
          if (toks[1] && toks[1].k === 'id') return { t: 'resume', mode: 'label', label: toks[1].l, line };
          return { t: 'resume', mode: 'retry', line };
        case 'gosub': case 'stop': case 'end':
          if (kw === 'end' && toks.length === 1) return { t: 'end', line };
          throw syntax(line, `Perintah ${first.v} belum didukung simulator.`);
        case 'option': return { t: 'nop', line };
        default: break;
      }
      // pernyataan ekspresi: panggilan atau penugasan
      ep.pos = 0;
      const target = ep.parsePostfix();
      if (isOp(ep.peek(), '=')) {
        ep.pos++;
        const value = ep.parseExpr(0);
        if (!ep.atEnd()) throw ep.err(`Bagian "${ep.peek().v}" tidak diharapkan di akhir pernyataan.`);
        return { t: 'assign', target, value, set: false, line };
      }
      if (ep.atEnd()) return { t: 'call', expr: target, line };
      if (target.t === 'call' || (target.t === 'member' && target.args)) {
        throw ep.err(`Setelah ${target.orig}(...) ada kode lain ("${ep.peek().v}"). Pisahkan menjadi baris sendiri atau periksa tanda kurung.`);
      }
      if (target.t !== 'ident' && target.t !== 'member') throw ep.err('Pernyataan tidak dikenali.');
      // panggilan tanpa tanda kurung: Nama arg1, arg2
      const args = [];
      for (;;) {
        if (isOp(ep.peek(), ',')) { args.push(null); ep.pos++; continue; }
        let name = null;
        if (ep.peek() && ep.peek().k === 'id' && isOp(toks[ep.pos + 1], ':=')) { name = ep.peek().l; ep.pos += 2; }
        args.push({ name, e: ep.parseExpr(0) });
        if (isOp(ep.peek(), ',') || isOp(ep.peek(), ';')) { ep.pos++; continue; }
        break;
      }
      if (!ep.atEnd()) throw ep.err(`Bagian "${ep.peek().v}" tidak diharapkan. Periksa operator atau tanda kutip.`);
      const callExpr = target.t === 'ident' ? { t: 'call', name: target.name, orig: target.orig, args, line, bare: true } : Object.assign({}, target, { args });
      return { t: 'call', expr: callExpr, line };
    }

    function parseConst(ep, line) {
      const nm = ep.peek(); ep.pos++;
      let type = 'variant';
      if (isId(ep.peek(), 'as')) { ep.pos++; type = parseTypeName(ep); }
      if (!isOp(ep.peek(), '=')) throw ep.err('Const harus diberi nilai dengan "=".');
      ep.pos++;
      return { t: 'const', name: nm.l, orig: nm.v, type, value: ep.parseExpr(0), line };
    }

    function termMatches(st, terms) {
      const a = st.toks[0] && st.toks[0].k === 'id' ? st.toks[0].l : '';
      const b = st.toks[1] && st.toks[1].k === 'id' ? st.toks[1].l : '';
      for (const term of terms) {
        const parts = term.split(' ');
        if (parts.length === 1 ? a === parts[0] : (a === parts[0] && b === parts[1])) return term;
      }
      return null;
    }

    function parseBlock(terms, openLine, openName) {
      const body = [];
      for (;;) {
        const st = cur();
        if (!st) throw syntax(openLine, `${openName} dimulai di baris ${openLine} tetapi tidak pernah ditutup (terminator hilang).`);
        const term = termMatches(st, terms);
        if (term) return { body, term, st };
        body.push(parseStatement());
      }
    }

    function parseStatement() {
      const st = cur(); pos++;
      const toks = st.toks; const line = st.line;
      if (st.label) return { t: 'label', name: toks[0].l, line };
      const kw = toks[0].k === 'id' ? toks[0].l : null;
      const ep = exprParser(toks, line);

      if (kw === 'if') {
        ep.pos = 1;
        // cari 'then' tingkat atas
        let thenIdx = -1; let depth = 0;
        for (let i = 1; i < toks.length; i++) {
          if (isOp(toks[i], '(')) depth++; else if (isOp(toks[i], ')')) depth--;
          else if (depth === 0 && isId(toks[i], 'then')) { thenIdx = i; break; }
        }
        if (thenIdx < 0) throw syntax(line, 'If harus diakhiri dengan kata Then.');
        const cond = ep.parseExpr(0);
        if (ep.pos !== thenIdx) throw syntax(line, `Kondisi If tidak lengkap atau ada bagian "${toks[ep.pos].v}" yang tidak diharapkan sebelum Then.`);
        const rest = toks.slice(thenIdx + 1);
        if (rest.length) { // If satu baris
          let elseIdx = -1; depth = 0;
          for (let i = 0; i < rest.length; i++) {
            if (isOp(rest[i], '(')) depth++; else if (isOp(rest[i], ')')) depth--;
            else if (depth === 0 && isId(rest[i], 'else')) { elseIdx = i; break; }
          }
          const thenToks = elseIdx >= 0 ? rest.slice(0, elseIdx) : rest;
          const elseToks = elseIdx >= 0 ? rest.slice(elseIdx + 1) : null;
          if (!thenToks.length) throw syntax(line, 'Pernyataan setelah Then kosong.');
          const splitColon = (tl) => { const out = []; let c = []; for (const x of tl) { if (x.k === 'op' && x.v === ':') { if (c.length) out.push(c); c = []; } else c.push(x); } if (c.length) out.push(c); return out; };
          return { t: 'if', branches: [{ cond, body: splitColon(thenToks).map((tl) => parseStatementFromTokens(tl, line)) }], else: elseToks && elseToks.length ? splitColon(elseToks).map((tl) => parseStatementFromTokens(tl, line)) : null, line };
        }
        const branches = []; let elseBody = null;
        let { body, term, st: tst } = parseBlock(['elseif', 'else', 'end if'], line, 'If');
        branches.push({ cond, body });
        for (;;) {
          if (term === 'end if') { pos++; break; }
          if (term === 'else') {
            pos++;
            const r = parseBlock(['end if'], line, 'If'); elseBody = r.body; pos++; break;
          }
          // elseif
          pos++;
          const e2 = exprParser(tst.toks, tst.line); e2.pos = 1;
          const tIdx = tst.toks.findIndex((x) => isId(x, 'then'));
          if (tIdx < 0) throw syntax(tst.line, 'ElseIf harus diakhiri dengan kata Then.');
          const c2 = e2.parseExpr(0);
          const r = parseBlock(['elseif', 'else', 'end if'], line, 'If');
          branches.push({ cond: c2, body: r.body }); term = r.term; tst = r.st;
        }
        return { t: 'if', branches, else: elseBody, line };
      }

      if (kw === 'for') {
        if (isId(toks[1], 'each')) {
          const v = toks[2]; ep.pos = 3;
          if (!isId(ep.peek(), 'in')) throw syntax(line, 'For Each harus memakai kata In.');
          ep.pos++;
          const coll = ep.parseExpr(0);
          const { body, st: nst } = parseBlock(['next'], line, 'For Each'); pos++;
          return { t: 'foreach', v: v.l, orig: v.v, coll, body, line, endLine: nst.line };
        }
        const v = toks[1]; ep.pos = 2;
        if (!v || v.k !== 'id' || !isOp(ep.peek(), '=')) throw syntax(line, 'Bentuk For yang benar: For i = 1 To 10');
        ep.pos++;
        const start = ep.parseExpr(0);
        if (!isId(ep.peek(), 'to')) throw syntax(line, 'For harus memakai kata To (For i = 1 To 10).');
        ep.pos++;
        const end = ep.parseExpr(0);
        let step = null;
        if (isId(ep.peek(), 'step')) { ep.pos++; step = ep.parseExpr(0); }
        if (!ep.atEnd()) throw syntax(line, `Bagian "${ep.peek().v}" tidak diharapkan pada baris For.`);
        const { body, st: nst } = parseBlock(['next'], line, 'For'); pos++;
        if (nst.toks[1] && nst.toks[1].l && nst.toks[1].l !== v.l) throw syntax(nst.line, `Next ${nst.toks[1].v} tidak cocok dengan For ${v.v} di baris ${line}.`);
        return { t: 'for', v: v.l, orig: v.v, start, end, step, body, line };
      }

      if (kw === 'do') {
        let pre = null;
        if (isId(toks[1], 'while') || isId(toks[1], 'until')) { ep.pos = 2; pre = { until: toks[1].l === 'until', cond: ep.parseExpr(0) }; }
        const { body, st: lst } = parseBlock(['loop'], line, 'Do'); pos++;
        let post = null;
        if (isId(lst.toks[1], 'while') || isId(lst.toks[1], 'until')) {
          const e2 = exprParser(lst.toks, lst.line); e2.pos = 2;
          post = { until: lst.toks[1].l === 'until', cond: e2.parseExpr(0) };
        }
        if (pre && post) throw syntax(lst.line, 'Do ... Loop tidak boleh memakai While/Until di kedua sisi.');
        return { t: 'do', pre, post, body, line };
      }

      if (kw === 'while') {
        ep.pos = 1; const cond = ep.parseExpr(0);
        const { body } = parseBlock(['wend'], line, 'While'); pos++;
        return { t: 'do', pre: { until: false, cond }, post: null, body, line };
      }

      if (kw === 'select') {
        if (!isId(toks[1], 'case')) throw syntax(line, 'Gunakan Select Case ekspresi.');
        ep.pos = 2; const expr = ep.parseExpr(0);
        const cases = []; let elseBody = null;
        for (;;) {
          const c = cur();
          if (!c) throw syntax(line, 'Select Case tidak ditutup dengan End Select.');
          if (termMatches(c, ['end select'])) { pos++; break; }
          if (!isId(c.toks[0], 'case')) throw syntax(c.line, 'Di dalam Select Case, setiap blok harus dimulai dengan Case.');
          pos++;
          if (isId(c.toks[1], 'else')) {
            const r = parseBlock(['end select'], line, 'Select Case'); elseBody = r.body; pos++; break;
          }
          const e2 = exprParser(c.toks, c.line); e2.pos = 1;
          const tests = [];
          for (;;) {
            if (isId(e2.peek(), 'is')) {
              e2.pos++; const opTk = e2.peek(); e2.pos++;
              if (!opTk || opTk.k !== 'op' || !['=', '<>', '<', '>', '<=', '>='].includes(opTk.v)) throw syntax(c.line, 'Setelah Is harus ada operator pembanding (>, <, >=, ...).');
              tests.push({ k: 'is', op: opTk.v, e: e2.parseExpr(6) });
            } else {
              const a = e2.parseExpr(0);
              if (isId(e2.peek(), 'to')) { e2.pos++; tests.push({ k: 'range', a, b: e2.parseExpr(0) }); } else tests.push({ k: 'val', e: a });
            }
            if (isOp(e2.peek(), ',')) { e2.pos++; continue; }
            break;
          }
          if (!e2.atEnd()) throw syntax(c.line, `Bagian "${e2.peek().v}" tidak diharapkan pada baris Case.`);
          const r = parseBlock(['case', 'end select'], line, 'Select Case');
          cases.push({ tests, body: r.body });
        }
        return { t: 'select', expr, cases, else: elseBody, line };
      }

      if (kw === 'with') {
        ep.pos = 1; const obj = ep.parseExpr(0);
        const { body } = parseBlock(['end with'], line, 'With'); pos++;
        return { t: 'with', obj, body, line };
      }

      if (kw === 'end' && toks[1]) throw syntax(line, `"End ${toks[1].v}" tidak punya pasangan pembuka yang cocok.`);
      if (kw === 'next') throw syntax(line, 'Next tidak punya pasangan For.');
      if (kw === 'loop') throw syntax(line, 'Loop tidak punya pasangan Do.');
      if (kw === 'wend') throw syntax(line, 'Wend tidak punya pasangan While.');
      if (kw === 'else' || kw === 'elseif') throw syntax(line, `${toks[0].v} tidak punya pasangan If.`);
      if (kw === 'case') throw syntax(line, 'Case harus berada di dalam Select Case.');
      return parseStatementFromTokens(toks, line);
    }

    function parseProc(st) {
      const toks = st.toks; let i = 0;
      while (['public', 'private', 'friend', 'static'].includes(toks[i].l)) i++;
      const kind = toks[i].l; i++;
      const nm = toks[i];
      if (!nm || nm.k !== 'id') throw syntax(st.line, `Nama ${kind === 'sub' ? 'Sub' : 'Function'} diharapkan setelah kata ${toks[i - 1].v}.`);
      i++;
      const params = [];
      let ret = 'variant';
      if (isOp(toks[i], '(')) {
        i++;
        const ep = exprParser(toks, st.line); ep.pos = i;
        while (!isOp(ep.peek(), ')')) {
          if (ep.atEnd()) throw syntax(st.line, 'Daftar parameter tidak ditutup dengan ")".');
          const pr = { name: null, type: 'variant', byRef: true, optional: false, def: null };
          if (isId(ep.peek(), 'paramarray')) { pr.paramArray = true; ep.pos++; }
          if (isId(ep.peek(), 'optional')) { pr.optional = true; ep.pos++; }
          if (isId(ep.peek(), 'byval')) { pr.byRef = false; ep.pos++; } else if (isId(ep.peek(), 'byref')) ep.pos++;
          const pn = ep.peek(); if (!pn || pn.k !== 'id') throw syntax(st.line, 'Nama parameter diharapkan.');
          ep.pos++; pr.name = pn.l; pr.orig = pn.v;
          if (isOp(ep.peek(), '(')) { ep.pos++; if (isOp(ep.peek(), ')')) ep.pos++; pr.isArray = true; }
          if (isId(ep.peek(), 'as')) { ep.pos++; pr.type = parseTypeName(ep); }
          if (isOp(ep.peek(), '=')) { ep.pos++; pr.def = ep.parseExpr(0); }
          params.push(pr);
          if (isOp(ep.peek(), ',')) ep.pos++;
        }
        ep.pos++; i = ep.pos;
        if (isId(toks[i], 'as')) { const e2 = exprParser(toks, st.line); e2.pos = i + 1; ret = parseTypeName(e2); }
      }
      pos++;
      const endWord = kind === 'sub' ? 'end sub' : 'end function';
      const { body } = parseBlock([endWord], st.line, kind === 'sub' ? 'Sub' : 'Function'); pos++;
      return { kind, name: nm.l, orig: nm.v, params, ret, body, line: st.line };
    }

    while (pos < stmts.length) {
      const st = cur(); const a = st.toks[0];
      if (isId(a, 'option')) {
        const w = st.toks[1];
        if (isId(w, 'explicit')) prog.explicit = true;
        else if (isId(w, 'compare') && isId(st.toks[2], 'text')) prog.compareText = true;
        else if (isId(w, 'base') && st.toks[2] && st.toks[2].v === 1) prog.base = 1;
        pos++; continue;
      }
      let j = 0;
      while (st.toks[j] && ['public', 'private', 'friend', 'static'].includes(st.toks[j].l)) j++;
      if (isId(st.toks[j], 'type') && st.toks[j + 1] && st.toks[j + 1].k === 'id' && !st.toks[j + 2]) {
        const nm = st.toks[j + 1]; pos++; const fields = [];
        for (;;) {
          const f = cur();
          if (!f) throw syntax(st.line, `Type ${nm.v} tidak ditutup dengan End Type.`);
          if (termMatches(f, ['end type'])) { pos++; break; }
          const fe = exprParser(f.toks, f.line); const fn = fe.peek();
          if (!fn || fn.k !== 'id') throw syntax(f.line, 'Nama anggota diharapkan di dalam Type.');
          fe.pos++; let ty = 'variant';
          if (isId(fe.peek(), 'as')) { fe.pos++; ty = parseTypeName(fe); }
          fields.push({ name: fn.l, orig: fn.v, type: ty }); pos++;
        }
        prog.types.set(nm.l, { name: nm.l, orig: nm.v, fields }); continue;
      }
      if (isId(st.toks[j], 'enum') && st.toks[j + 1] && st.toks[j + 1].k === 'id' && !st.toks[j + 2]) {
        pos++;
        for (;;) {
          const f = cur();
          if (!f) throw syntax(st.line, 'Enum tidak ditutup dengan End Enum.');
          if (termMatches(f, ['end enum'])) { pos++; break; }
          const fe = exprParser(f.toks, f.line); const fn = fe.peek();
          if (!fn || fn.k !== 'id') throw syntax(f.line, 'Nama anggota diharapkan di dalam Enum.');
          fe.pos++; let expr = null;
          if (isOp(fe.peek(), '=')) { fe.pos++; expr = fe.parseExpr(0); }
          prog.enums.push({ name: fn.l, orig: fn.v, expr, line: f.line }); pos++;
        }
        continue;
      }
      if (st.toks[j] && (st.toks[j].l === 'sub' || st.toks[j].l === 'function')) {
        const p = parseProc(st);
        if (prog.procs.has(p.name)) throw syntax(st.line, `Prosedur ${p.orig} sudah didefinisikan (nama ganda).`);
        prog.procs.set(p.name, p); continue;
      }
      if (['dim', 'const', 'public', 'private'].includes(a.l)) { pos++; prog.moduleDecls.push(parseStatementFromTokens(st.toks, st.line)); continue; }
      throw syntax(st.line, 'Kode harus berada di dalam Sub atau Function. Mulai dengan "Sub NamaProsedur()" dan akhiri dengan "End Sub".');
    }
    return prog;
  }

  // ============================== NILAI ==============================
  class VBArray {
    constructor(lo, hi, fill, dims) {
      this.dims = dims || [{ lo, hi }]; this.lo = this.dims[0].lo; this.hi = this.dims[0].hi;
      let total = 1; for (const d of this.dims) total *= Math.max(0, d.hi - d.lo + 1);
      this.data = []; for (let i = 0; i < total; i++) this.data.push(typeof fill === 'function' ? fill() : fill);
    }
    offset(ix) { let off = 0; for (let k = 0; k < this.dims.length; k++) { const d = this.dims[k]; off = off * (d.hi - d.lo + 1) + (ix[k] - d.lo); } return off; }
    inBounds(ix) { return ix.length === this.dims.length && ix.every((v, k) => v >= this.dims[k].lo && v <= this.dims[k].hi); }
  }
  class VBDate { constructor(serial) { this.serial = serial; } }
  class VBDict { constructor(text) { this.kind = 'dict'; this.map = new Map(); this.text = !!text; } }
  class VBColl { constructor() { this.kind = 'coll'; this.items = []; } }
  class VBUdt { constructor(type, f) { this.kind = 'udt'; this.type = type; this.f = f; } }
  const copyUdt = (u) => new VBUdt(u.type, new Map([...u.f].map(([k, v]) => [k, v && v.kind === 'udt' ? copyUdt(v) : v])));
  const dictKey = (d, k) => (typeof k === 'string' ? `s${d.text ? k.toLowerCase() : k}` : k instanceof VBDate ? `n${k.serial}` : typeof k === 'boolean' ? `b${k}` : `n${k}`);
  const NOTHING = { kind: 'nothing' };
  const isRange = (v) => v && v.kind === 'range';

  const CONSTS = {
    vbcrlf: '\r\n', vbnewline: '\r\n', vbcr: '\r', vblf: '\n', vbtab: '\t', vbnullstring: '', vbnullchar: '\0',
    vbok: 1, vbcancel: 2, vbyes: 6, vbno: 7, vbokonly: 0, vbokcancel: 1, vbyesno: 4, vbyesnocancel: 3,
    vbinformation: 64, vbexclamation: 48, vbcritical: 16, vbquestion: 32,
    vbblack: 0, vbred: 255, vbgreen: 65280, vbblue: 16711680, vbyellow: 65535, vbwhite: 16777215, vbcyan: 16776960, vbmagenta: 16711935,
    xlup: -4162, xldown: -4121, xltoleft: -4159, xltoright: -4161,
    xlcenter: -4108, xlleft: -4131, xlright: -4152,
    vbsunday: 1, vbmonday: 2, vbtuesday: 3, vbwednesday: 4, vbthursday: 5, vbfriday: 6, vbsaturday: 7,
    xlwhole: 1, xlpart: 2, xlascending: 1, xldescending: 2, xlyes: 1, xlno: 2, xlpastevalues: -4163, xlpasteall: -4104,
    true: true, false: false, empty: null, null: null, nothing: NOTHING, pi: Math.PI,
    vbbinarycompare: 0, vbtextcompare: 1, vbobjecterror: -2147221504,
  };
  const OBJ_NAMES = new Set(['activesheet', 'thisworkbook', 'activeworkbook', 'application', 'worksheets', 'sheets', 'rows', 'columns', 'debug', 'err', 'range', 'cells', 'selection', 'activecell', 'worksheetfunction']);

  const isNumericStr = (v) => typeof v === 'string' && !Number.isNaN(S.parseNumber(v));
  const coerceNum = (v) => {
    if (v === null || v === undefined) return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? -1 : 0;
    if (v instanceof VBDate) return v.serial;
    if (typeof v === 'string') {
      const n = S.parseNumber(v);
      if (!Number.isNaN(n)) return n;
      throw typeMismatch(`"${v}" bukan angka`);
    }
    throw typeMismatch('objek tidak bisa dipakai sebagai angka');
  };
  const coerceStr = (v) => {
    if (v === null || v === undefined) return '';
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v === 'number') return S.numStr(v);
    if (typeof v === 'string') return v;
    if (v instanceof VBDate) return S.formatDate(v.serial, 'dd/mm/yyyy');
    throw typeMismatch('objek tidak bisa dipakai sebagai teks');
  };
  const coerceBool = (v) => {
    if (typeof v === 'boolean') return v;
    if (typeof v === 'string') { if (/^true$/i.test(v)) return true; if (/^false$/i.test(v)) return false; }
    return coerceNum(v) !== 0;
  };

  const TYPE_DEFAULT = { long: 0, integer: 0, byte: 0, double: 0, single: 0, currency: 0, decimal: 0, string: '', boolean: false };
  function defaultFor(type) { return Object.prototype.hasOwnProperty.call(TYPE_DEFAULT, type) ? TYPE_DEFAULT[type] : null; }
  function coerceTo(type, v) {
    switch (type) {
      case 'long': { const n = S.bankersRound(coerceNum(v), 0); if (n > 2147483647 || n < -2147483648) throw rt(6, 'Overflow', 'Nilai terlalu besar untuk tipe Long (batas ±2.147.483.647).'); return n; }
      case 'integer': { const n = S.bankersRound(coerceNum(v), 0); if (n > 32767 || n < -32768) throw rt(6, 'Overflow', 'Nilai melebihi batas tipe Integer (-32.768 sampai 32.767). Gunakan Long untuk angka lebih besar.'); return n; }
      case 'byte': { const n = S.bankersRound(coerceNum(v), 0); if (n > 255 || n < 0) throw rt(6, 'Overflow', 'Nilai di luar batas tipe Byte (0–255).'); return n; }
      case 'double': case 'single': case 'decimal': return coerceNum(v);
      case 'currency': return Math.round(coerceNum(v) * 10000) / 10000;
      case 'string': return coerceStr(v);
      case 'boolean': return coerceBool(v);
      case 'date':
        if (v === null || v instanceof VBDate) return v;
        if (typeof v === 'number') return new VBDate(v);
        if (typeof v === 'string') { const ser = S.parseDateText(v); if (ser === null) throw typeMismatch(`"${v}" bukan tanggal yang valid (gunakan dd/mm/yyyy atau yyyy-mm-dd)`); return new VBDate(ser); }
        throw typeMismatch('nilai ini bukan tanggal');
      default: return v;
    }
  }
  function describeValue(v) {
    if (v === null || v === undefined) return 'Empty';
    if (typeof v === 'string') return `"${v}"`;
    if (typeof v === 'boolean') return v ? 'True' : 'False';
    if (typeof v === 'number') return S.numStr(v);
    if (v instanceof VBDate) return `#${S.formatDate(v.serial, 'dd/mm/yyyy')}#`;
    if (v instanceof VBArray) return `[${v.data.slice(0, 8).map(describeValue).join('; ')}${v.data.length > 8 ? '; …' : ''}]${v.dims.length > 1 ? ` (${v.dims.length} dimensi)` : ''}`;
    if (isRange(v)) return `Range(${S.addr(v.r1, v.c1)}${v.r1 === v.r2 && v.c1 === v.c2 ? '' : ':' + S.addr(v.r2, v.c2)})`;
    if (v.kind === 'dict') return `Dictionary (${v.map.size} item)`;
    if (v.kind === 'coll') return `Collection (${v.items.length} item)`;
    if (v.kind === 'udt') return `{${[...v.f].map(([k, x]) => `${k}=${describeValue(x)}`).join(', ')}}`;
    if (v.kind === 'sheet') return `Worksheet "${v.sh.name}"`;
    return '(objek)';
  }

  // ============================== INTERPRETER ==============================
  class Interpreter {
    constructor(prog, wb, opts) {
      this.prog = prog; this.wb = wb; this.opts = opts || {};
      this.messages = []; this.immediate = []; this.steps = 0; this.depth = 0;
      this.inputs = (this.opts.inputs || []).slice(); this.answers = (this.opts.answers || []).slice();
      this.trace = this.opts.trace ? [] : null; this.pendingWrites = [];
      this.modVars = new Map(); this.lastErr = { number: 0, description: '' };
      this.stack = []; this.statics = new Map(); this.clip = null; this.preset = this.opts.preset || null;
      this.now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now()); this.t0 = this.now(); this.maxMs = this.opts.maxMs || 1500;
      this.procNames = prog.procs;
      if (this.trace) {
        wb.onWrite = (sheet, r, c) => { this.pendingWrites.push({ sheet: sheet.name, r, c, st: sheet.state(r, c) }); };
      }
      this.staticCheck();
      const modScope = { vars: this.modVars, proc: null, module: true };
      let enumNext = 0;
      for (const en of prog.enums) {
        enumNext = en.expr ? Math.trunc(coerceNum(this.scalar(this.ev(en.expr, modScope)))) : enumNext;
        this.modVars.set(en.name, { v: enumNext, type: 'long', name: en.orig, isConst: true }); enumNext += 1;
      }
      for (const d of prog.moduleDecls) this.execStmt(d, modScope);
    }

    // ---- pemeriksaan statis: Option Explicit & nama prosedur ----
    staticCheck() {
      const prog = this.prog;
      const modNames = new Set();
      for (const d of prog.moduleDecls) { if (d.t === 'dim') d.vars.forEach((v) => modNames.add(v.name)); if (d.t === 'const') modNames.add(d.name); }
      for (const en of prog.enums) modNames.add(en.name);
      for (const p of prog.procs.values()) {
        if (p.name.startsWith('__')) continue;
        const declared = new Set([p.name]);
        p.params.forEach((x) => declared.add(x.name));
        const collect = (n) => {
          if (!n || typeof n !== 'object') return;
          if (Array.isArray(n)) { n.forEach(collect); return; }
          if (n.t === 'dim' || n.t === 'redim') n.vars.forEach((v) => declared.add(v.name));
          if (n.t === 'const') declared.add(n.name);
          for (const k of Object.keys(n)) if (k !== 'line') collect(n[k]);
        };
        collect(p.body);
        if (!prog.explicit) continue;
        const check = (n) => {
          if (!n || typeof n !== 'object') return;
          if (Array.isArray(n)) { n.forEach(check); return; }
          const bad = (name, orig, line) => {
            if (declared.has(name) || modNames.has(name) || name in CONSTS || OBJ_NAMES.has(name) || prog.procs.has(name) || BUILTIN[name]) return;
            throw syntax(line || n.line, `Variable not defined — variabel "${orig}" belum dideklarasikan. Option Explicit aktif, jadi tulis Dim ${orig} As ... atau periksa ejaan nama variabel.`);
          };
          if (n.t === 'ident') bad(n.name, n.orig, n.line);
          if ((n.t === 'for' || n.t === 'foreach')) bad(n.v, n.orig, n.line);
          for (const k of Object.keys(n)) if (k !== 'line') check(n[k]);
        };
        check(p.body);
      }
    }

    tick(line) {
      if ((this.steps & 2047) === 2047 && this.now() - this.t0 > this.maxMs) throw rt(0, 'Waktu habis', `Program berjalan lebih dari ${this.maxMs / 1000} detik — kemungkinan perulangan terlalu berat atau tak berujung.`, line);
      if (++this.steps > MAX_STEPS) throw rt(0, 'Batas langkah', `Program berjalan lebih dari ${MAX_STEPS.toLocaleString('id-ID')} langkah — kemungkinan perulangan tak berujung (periksa kondisi Do/While dan naiknya penghitung).`, line);
    }

    // ---- variabel ----
    newObject(type) {
      if (type === 'collection') return new VBColl();
      if (type === 'dictionary') return new VBDict(this.prog.compareText);
      throw rt(429, "ActiveX component can't create object", `Simulator hanya mendukung New Collection dan Dictionary, bukan "${type}".`);
    }
    makeDefault(type) {
      const u = this.prog.types.get(type);
      if (u) return new VBUdt(u, new Map(u.fields.map((f) => [f.name, this.makeDefault(f.type)])));
      return defaultFor(type);
    }
    declare(scope, v, isStatic) {
      const sk = scope.proc ? `${scope.proc.name}.${v.name}` : null;
      if (isStatic && sk && this.statics.has(sk)) { scope.vars.set(v.name, this.statics.get(sk)); return; }
      let value;
      if (v.arr && v.arr.length) {
        const dims = v.arr.map((b) => ({ lo: b.lo ? Math.trunc(coerceNum(this.scalar(this.ev(b.lo, scope)))) : this.prog.base, hi: Math.trunc(coerceNum(this.scalar(this.ev(b.hi, scope)))) }));
        for (const d of dims) if (d.hi < d.lo) throw rt(9, 'Subscript out of range', 'Batas atas larik lebih kecil dari batas bawah.', v.line);
        value = new VBArray(0, 0, () => this.makeDefault(v.type), dims);
      } else if (v.arr) value = null;
      else if (v.isNew) value = this.newObject(v.type);
      else value = this.makeDefault(v.type);
      const entry = { v: value, type: v.type, name: v.orig, isArr: !!v.arr };
      scope.vars.set(v.name, entry);
      if (isStatic && sk) this.statics.set(sk, entry);
    }
    lookup(scope, name) {
      if (scope.vars.has(name)) return scope.vars.get(name);
      if (this.modVars.has(name)) return this.modVars.get(name);
      return null;
    }

    snapshotVars(scope) {
      const out = [];
      for (const [, e] of scope.vars) out.push([e.name, describeValue(e.v)]);
      return out;
    }

    recordStep(s, scope) {
      const raw = [];
      for (const [, e] of scope.vars) { const v = e.v; if (v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean' || v instanceof VBDate) raw.push([e.name, v]); }
      this.trace.push({ line: s.line, vars: this.snapshotVars(scope), raw, depth: this.depth, stack: this.stack.slice(), writes: this.pendingWrites.splice(0), msgs: this.messages.length, imm: this.immediate.length });
    }

    // ---- eksekusi ----
    runProc(name, args) {
      const p = this.prog.procs.get(String(name).toLowerCase());
      if (!p) throw rt(35, 'Sub or Function not defined', `Prosedur "${name}" tidak ditemukan. Pastikan namanya persis sama dengan yang diminta tugas.`);
      const result = this.callProc(p, args || [], []);
      if (this.trace) this.trace.push({ line: null, vars: [], writes: this.pendingWrites.splice(0), msgs: this.messages.length, imm: this.immediate.length });
      return result;
    }

    callProc(p, argVals, refTargets) {
      if (++this.depth > MAX_DEPTH) { this.depth--; throw rt(28, 'Out of stack space', 'Pemanggilan prosedur bersarang terlalu dalam (rekursi tak berujung?).'); }
      this.stack.push(p.orig);
      const scope = { vars: new Map(), proc: p, resumeNext: false, handler: null, inHandler: false };
      try {
        p.params.forEach((pr, i) => {
          if (pr.paramArray) {
            const rest = argVals.slice(i); const arr = new VBArray(0, rest.length - 1, null); arr.data = rest;
            scope.vars.set(pr.name, { v: arr, type: 'variant', name: pr.orig, isArr: true }); return;
          }
          let v = i < argVals.length ? argVals[i] : undefined;
          if (v === undefined) {
            if (pr.optional) v = pr.def ? this.scalar(this.ev(pr.def, scope)) : defaultFor(pr.type);
            else throw rt(449, 'Argument not optional', `Parameter "${pr.orig}" wajib diisi saat memanggil ${p.orig}.`);
          }
          if (!isRange(v) && !(v instanceof VBArray) && !(v && v.kind)) v = coerceTo(pr.type, v);
          scope.vars.set(pr.name, { v, type: pr.type, name: pr.orig, isArr: v instanceof VBArray });
        });
        if (p.kind === 'function') scope.vars.set(p.name, { v: this.makeDefault(p.ret), type: p.ret, name: p.orig, isArr: false, isRet: true });
        if (this.preset && p.name.startsWith('__')) for (const [n, val] of this.preset) scope.vars.set(n.toLowerCase(), { v: val, type: 'variant', name: n, isArr: val instanceof VBArray });
        try {
          this.execBlock(p.body, scope);
        } catch (e) {
          if (e instanceof GotoSignal) throw rt(0, 'Label not defined', `Label "${e.label}" tidak ditemukan di prosedur ${p.orig}.`);
          if (e instanceof ResumeSignal) throw rt(20, 'Resume without error', 'Resume hanya boleh dipakai di dalam penangan galat.');
          if (!(e instanceof ExitSignal) || (e.what !== 'sub' && e.what !== 'function')) throw e;
        }
        p.params.forEach((pr, i) => {
          if (pr.byRef && refTargets[i]) refTargets[i].v = coerceTo(refTargets[i].type, scope.vars.get(pr.name).v);
        });
        return p.kind === 'function' ? scope.vars.get(p.name).v : undefined;
      } finally { this.depth--; this.stack.pop(); }
    }

    execBlock(list, scope) {
      let labels = list.__labels;
      if (!labels) {
        labels = new Map(); list.forEach((x, i) => { if (x.t === 'label') labels.set(x.name, i); });
        Object.defineProperty(list, '__labels', { value: labels, enumerable: false });
      }
      let i = 0;
      while (i < list.length) {
        try { this.execStmt(list[i], scope); i++; } catch (e) {
          if (e instanceof GotoSignal && labels.has(e.label)) { i = labels.get(e.label); continue; }
          throw e;
        }
      }
    }

    execStmt(s, scope) {
      this.tick(s.line);
      if (this.trace && this.trace.length < 700 && !scope.module) this.recordStep(s, scope);
      for (;;) {
        try { this.execInner(s, scope); return; } catch (e) {
          if (e instanceof VBAError && e.kind === 'runtime' && !scope.inHandler) {
            this.lastErr = { number: e.number, description: e.desc || e.title };
            if (scope.resumeNext) return;
            if (scope.handler) { if (this.runHandler(scope) === 'retry') continue; return; }
          }
          if (e instanceof VBAError && !e.line) e.line = s.line;
          throw e;
        }
      }
    }

    // Penangan galat dijalankan di tempat (tumpukan tidak dibongkar) agar Resume Next melanjutkan persis setelah baris yang gagal.
    runHandler(scope) {
      const body = scope.proc.body; const idx = body.findIndex((x) => x.t === 'label' && x.name === scope.handler);
      if (idx < 0) throw rt(0, 'Label not defined', `Label penangan galat "${scope.handler}" tidak ditemukan.`);
      scope.inHandler = true;
      try { this.execBlock(body.slice(idx + 1), scope); } catch (e) {
        if (e instanceof ResumeSignal) { if (e.mode === 'next') return 'next'; if (e.mode === 'retry') return 'retry'; throw new GotoSignal(e.label); }
        throw e;
      } finally { scope.inHandler = false; }
      throw new ExitSignal(scope.proc.kind);
    }

    execInner(s, scope) {
      switch (s.t) {
        case 'nop': return;
        case 'dim': for (const v of s.vars) this.declare(scope, v, s.static); return;
        case 'label': return;
        case 'goto': throw new GotoSignal(s.label);
        case 'resume':
          if (!scope.inHandler) throw rt(20, 'Resume without error', 'Resume hanya boleh dipakai di dalam penangan galat (setelah On Error GoTo NamaLabel).');
          throw new ResumeSignal(s.mode, s.label);
        case 'redim': {
          for (const v of s.vars) {
            const old = this.lookup(scope, v.name);
            const dims = v.arr.map((bd) => ({ lo: bd.lo ? Math.trunc(coerceNum(this.scalar(this.ev(bd.lo, scope)))) : this.prog.base, hi: Math.trunc(coerceNum(this.scalar(this.ev(bd.hi, scope)))) }));
            const arr = new VBArray(0, 0, () => this.makeDefault(old ? old.type : 'variant'), dims);
            if (s.preserve && old && old.v instanceof VBArray && old.v.dims.length === dims.length) {
              const copyIx = (k, ix) => {
                if (k === dims.length) { if (old.v.inBounds(ix)) arr.data[arr.offset(ix)] = old.v.data[old.v.offset(ix)]; return; }
                for (let i = dims[k].lo; i <= dims[k].hi; i++) copyIx(k + 1, ix.concat(i));
              };
              copyIx(0, []);
            }
            if (old) { old.v = arr; old.isArr = true; } else scope.vars.set(v.name, { v: arr, type: 'variant', name: v.orig, isArr: true });
          }
          return;
        }
        case 'const': scope.vars.set(s.name, { v: coerceTo(s.type, this.scalar(this.ev(s.value, scope))), type: s.type, name: s.orig, isConst: true }); return;
        case 'assign': this.assign(s, scope); return;
        case 'call': this.ev(s.expr, scope, true); return;
        case 'if':
          for (const b of s.branches) { if (this.truth(this.ev(b.cond, scope))) { this.execBlock(b.body, scope); return; } }
          if (s.else) this.execBlock(s.else, scope);
          return;
        case 'for': this.execFor(s, scope); return;
        case 'foreach': this.execForEach(s, scope); return;
        case 'do': this.execDo(s, scope); return;
        case 'select': this.execSelect(s, scope); return;
        case 'with': {
          const obj = this.ev(s.obj, scope);
          (scope.withStack = scope.withStack || []).push(obj);
          try { this.execBlock(s.body, scope); } finally { scope.withStack.pop(); }
          return;
        }
        case 'exit': throw new ExitSignal(s.what);
        case 'onerror': scope.resumeNext = s.mode === 'next'; scope.handler = s.mode === 'goto' ? s.label : null; return;
        case 'end': throw new ExitSignal('sub');
        default: throw rt(0, 'Internal', `Pernyataan ${s.t} belum didukung.`, s.line);
      }
    }

    truth(v) { v = this.scalar(v); if (typeof v === 'string' && !isNumericStr(v) && !/^(true|false)$/i.test(v)) throw typeMismatch(`"${v}" tidak bisa dipakai sebagai kondisi`); return coerceBool(v); }

    execFor(s, scope) {
      const start = coerceNum(this.scalar(this.ev(s.start, scope)));
      const end = coerceNum(this.scalar(this.ev(s.end, scope)));
      const step = s.step ? coerceNum(this.scalar(this.ev(s.step, scope))) : 1;
      if (step === 0) throw rt(0, 'Step 0', 'Step bernilai 0 akan membuat perulangan tak berujung.', s.line);
      let entry = this.lookup(scope, s.v);
      if (!entry) { scope.vars.set(s.v, { v: null, type: 'variant', name: s.orig }); entry = scope.vars.get(s.v); }
      for (let i = start; step > 0 ? i <= end : i >= end; i += step) {
        this.tick(s.line);
        entry.v = coerceTo(entry.type, i);
        try { this.execBlock(s.body, scope); } catch (e) {
          if (e instanceof ExitSignal && e.what === 'for') break;
          throw e;
        }
      }
    }

    execForEach(s, scope) {
      const coll = this.ev(s.coll, scope);
      let items;
      if (isRange(coll)) {
        items = [];
        const cap = (coll.r2 - coll.r1 + 1) * (coll.c2 - coll.c1 + 1);
        if (cap > 50000) throw rt(0, 'Rentang terlalu besar', 'For Each pada rentang sebesar itu terlalu lambat. Batasi rentangnya (mis. Range("A2:A100")).', s.line);
        for (let r = coll.r1; r <= coll.r2; r++) for (let c = coll.c1; c <= coll.c2; c++) items.push({ kind: 'range', sh: coll.sh, r1: r, c1: c, r2: r, c2: c });
      } else if (coll instanceof VBArray) items = coll.data.slice();
      else if (coll && coll.kind === 'dict') items = [...coll.map.values()].map((x) => x.key);
      else if (coll && coll.kind === 'coll') items = coll.items.map((x) => x.item);
      else if (coll && coll.kind === 'sheets') items = this.wb.sheets.map((sh) => this.sheetObj(sh));
      else throw rt(438, 'Object doesn\'t support this property or method', 'For Each hanya bisa dipakai pada Range atau larik.', s.line);
      let entry = this.lookup(scope, s.v);
      if (!entry) { scope.vars.set(s.v, { v: null, type: 'variant', name: s.orig }); entry = scope.vars.get(s.v); }
      for (const it of items) {
        this.tick(s.line); entry.v = it;
        try { this.execBlock(s.body, scope); } catch (e) { if (e instanceof ExitSignal && e.what === 'for') break; throw e; }
      }
    }

    execDo(s, scope) {
      for (;;) {
        this.tick(s.line);
        if (s.pre) { const c = this.truth(this.ev(s.pre.cond, scope)); if (s.pre.until ? c : !c) break; }
        try { this.execBlock(s.body, scope); } catch (e) {
          if (e instanceof ExitSignal && (e.what === 'do' || e.what === 'while')) break;
          throw e;
        }
        if (s.post) { const c = this.truth(this.ev(s.post.cond, scope)); if (s.post.until ? c : !c) break; }
      }
    }

    execSelect(s, scope) {
      const v = this.scalar(this.ev(s.expr, scope));
      for (const c of s.cases) {
        for (const t of c.tests) {
          let hit = false;
          if (t.k === 'val') hit = this.cmp(v, this.scalar(this.ev(t.e, scope)), '=');
          else if (t.k === 'range') hit = this.cmp(v, this.scalar(this.ev(t.a, scope)), '>=') && this.cmp(v, this.scalar(this.ev(t.b, scope)), '<=');
          else hit = this.cmp(v, this.scalar(this.ev(t.e, scope)), t.op);
          if (hit) { this.execBlock(c.body, scope); return; }
        }
      }
      if (s.else) this.execBlock(s.else, scope);
    }

    // ---- penugasan ----
    assign(s, scope) {
      const t = s.target;
      let value = this.ev(s.value, scope);
      if (!s.set) value = this.scalar(value);
      if (t.t === 'ident') { this.setVar(scope, t, value, s.set); return; }
      if (t.t === 'call') {
        const entry = this.lookup(scope, t.name);
        if (entry && entry.v instanceof VBArray) {
          const idx = this.arrIndex(entry.v, t.args, scope, t.orig);
          entry.v.data[idx] = coerceTo(entry.type, this.scalar(value));
          return;
        }
        if (entry && entry.v && (entry.v.kind === 'dict' || entry.v.kind === 'coll')) { this.setMember(entry.v, 'item', 'Item', t.args.map((a) => a && this.scalar(this.ev(a.e, scope))), value); return; }
        const obj = this.ev(t, scope);
        if (isRange(obj)) { this.setRangeProp(obj, 'value', this.scalar(value)); return; }
        throw rt(450, 'Wrong number of arguments', `Tidak bisa menugaskan nilai ke ${t.orig}(...).`);
      }
      if (t.t === 'member') {
        const obj = this.ev(t.obj, scope);
        this.setMember(obj, t.name, t.orig, t.args ? t.args.map((a) => a && this.scalar(this.ev(a.e, scope))) : null, value);
        return;
      }
      throw syntax(s.line, 'Sisi kiri tanda "=" harus berupa variabel, sel, atau properti.');
    }

    setVar(scope, t, value, isSet) {
      let entry = this.lookup(scope, t.name);
      if (!entry) {
        if (this.prog.explicit) throw rt(0, 'Variable not defined', `Variabel "${t.orig}" belum dideklarasikan (Option Explicit).`);
        entry = { v: null, type: 'variant', name: t.orig }; scope.vars.set(t.name, entry);
      }
      if (entry.isConst) throw rt(0, 'Assignment to constant', `"${t.orig}" adalah konstanta dan nilainya tidak bisa diubah.`);
      if (entry.isArr && !(value instanceof VBArray)) throw rt(10, 'This array is fixed or temporarily locked', `"${t.orig}" adalah larik; isi per elemen dengan ${t.orig}(indeks) = nilai.`);
      if (value && value.kind === 'udt') { entry.v = copyUdt(value); return; }
      if (isSet || (value && (value.kind || value instanceof VBArray))) entry.v = value;
      else entry.v = coerceTo(entry.type, value);
    }

    arrIndex(arr, argNodes, scope, name) {
      const ix = argNodes.map((a) => Math.trunc(coerceNum(this.scalar(this.ev(a.e, scope)))));
      if (!arr.inBounds(ix)) throw rt(9, 'Subscript out of range', ix.length !== arr.dims.length ? `Larik ${name} punya ${arr.dims.length} dimensi, tetapi diberi ${ix.length} indeks.` : `Indeks (${ix.join(', ')}) di luar batas larik ${name}.`);
      return arr.offset(ix);
    }

    // ---- evaluasi ekspresi ----
    scalar(v) {
      if (isRange(v)) {
        if (v.r1 !== v.r2 || v.c1 !== v.c2) throw rt(13, 'Type mismatch', 'Rentang berisi banyak sel tidak bisa dibaca sebagai satu nilai. Rujuk satu sel, mis. Cells(baris, kolom).');
        return v.sh.getValue(v.r1, v.c1);
      }
      if (v === NOTHING || (v && v.kind && v.kind !== 'udt')) throw typeMismatch('objek dipakai sebagai nilai');
      return v;
    }

    ev(n, scope, asStatement) {
      switch (n.t) {
        case 'num': case 'str': return n.v;
        case 'new': return this.newObject(n.type);
        case 'paren': return this.ev(n.e, scope);
        case 'withobj': {
          const ws = scope.withStack;
          if (!ws || !ws.length) throw syntax(n.line, 'Titik di awal ekspresi hanya boleh dipakai di dalam blok With.');
          return ws[ws.length - 1];
        }
        case 'un': {
          const a = this.scalar(this.ev(n.a, scope));
          if (n.op === '-') return -coerceNum(a);
          return typeof a === 'boolean' ? !a : ~Math.trunc(coerceNum(a));
        }
        case 'bin': return this.evBin(n, scope);
        case 'ident': return this.evIdent(n, scope, asStatement);
        case 'call': return this.evCall(n, scope, asStatement);
        case 'member': {
          const obj = this.ev(n.obj, scope);
          const keepRaw = ['range', 'sort', 'copy', 'find', 'pastespecial'].includes(n.name) || (obj && (obj.kind === 'wf' || obj.kind === 'application'));
          const args = n.args ? n.args.map((a) => {
            if (!a) return undefined;
            const v = this.ev(a.e, scope);
            return isRange(v) && !keepRaw ? this.scalar(v) : v;
          }) : null;
          if (args) args.names = n.args.map((a) => (a ? a.name : null));
          return this.getMember(obj, n.name, n.orig, args, asStatement);
        }
        default: throw syntax(n.line, 'Ekspresi tidak dikenali.');
      }
    }

    evIdent(n, scope, asStatement) {
      const e = this.lookup(scope, n.name);
      if (e) return e.v;
      if (n.name in CONSTS) return CONSTS[n.name];
      const p = this.prog.procs.get(n.name);
      if (p && (p.kind === 'function' || asStatement)) return this.callProc(p, [], []);
      if (BUILTIN[n.name] && BUILTIN[n.name].length === 0) return BUILTIN[n.name].call(this, []);
      switch (n.name) {
        case 'activesheet': return this.sheetObj(this.wb.active);
        case 'thisworkbook': case 'activeworkbook': return { kind: 'workbook' };
        case 'application': return { kind: 'application' };
        case 'worksheets': case 'sheets': return { kind: 'sheets' };
        case 'rows': return { kind: 'rc', axis: 'rows', all: true };
        case 'columns': return { kind: 'rc', axis: 'cols', all: true };
        case 'worksheetfunction': return { kind: 'wf' };
        case 'debug': return { kind: 'debug' };
        case 'err': return { kind: 'err' };
        case 'cells': return this.activeCells();
        default: break;
      }
      if (p) throw rt(450, 'Wrong number of arguments', `${p.orig} adalah Sub — tidak mengembalikan nilai.`);
      if (this.prog.explicit) throw rt(0, 'Variable not defined', `Variabel "${n.orig}" belum dideklarasikan.`);
      return null;
    }
    activeCells() { const sh = this.wb.active; return { kind: 'range', sh, r1: 1, c1: 1, r2: S.MAX_ROW, c2: S.MAX_COL }; }
    sheetObj(sh) { return { kind: 'sheet', sh }; }

    evalArgs(argNodes, scope) { return argNodes.map((a) => (a ? this.ev(a.e, scope) : undefined)); }

    evCall(n, scope, asStatement) {
      const entry = this.lookup(scope, n.name);
      if (entry) {
        if (entry.v instanceof VBArray) return entry.v.data[this.arrIndex(entry.v, n.args, scope, n.orig)];
        if (isRange(entry.v) || (entry.v && entry.v.kind)) return this.getMember(entry.v, 'item', 'Item', n.args.map((a) => a && this.scalar(this.ev(a.e, scope))), false);
        if (!entry.isRet) throw rt(13, 'Type mismatch', `"${n.orig}" adalah variabel biasa, bukan larik atau fungsi — tanda kurung tidak bisa dipakai.`);
      }
      const p = this.prog.procs.get(n.name);
      if (p) {
        const vals = []; const refs = [];
        n.args.forEach((a, i) => {
          const v = a ? this.ev(a.e, scope) : undefined;
          vals.push(isRange(v) || v instanceof VBArray || (v && v.kind) ? v : this.scalar(v));
          const pr = p.params[i];
          refs.push(pr && pr.byRef && a && a.e.t === 'ident' ? this.lookup(scope, a.e.name) : null);
        });
        if (p.kind === 'sub' && !asStatement) throw rt(450, 'Wrong number of arguments', `${p.orig} adalah Sub — tidak mengembalikan nilai, jadi tidak bisa dipakai di dalam ekspresi.`);
        return this.callProc(p, vals, refs);
      }
      const fn = BUILTIN[n.name];
      if (fn) {
        const vals = this.evalArgs(n.args, scope).map((v) => (isRange(v) ? this.scalar(v) : v));
        return fn.call(this, vals, n);
      }
      switch (n.name) {
        case 'range': return this.fnRange(this.activeSheet(), this.evalArgs(n.args, scope));
        case 'cells': return this.fnCells(this.activeSheet(), this.evalArgs(n.args, scope).map((v) => (isRange(v) ? this.scalar(v) : v)));
        case 'rows': case 'columns': {
          const k = Math.trunc(coerceNum(this.scalar(this.evalArgs(n.args, scope)[0])));
          const sh = this.activeSheet();
          return n.name === 'rows' ? { kind: 'range', sh, r1: k, c1: 1, r2: k, c2: S.MAX_COL } : { kind: 'range', sh, r1: 1, c1: k, r2: S.MAX_ROW, c2: k };
        }
        case 'worksheets': case 'sheets': return this.getMember({ kind: 'sheets' }, 'item', 'Item', this.evalArgs(n.args, scope).map((v) => this.scalar(v)), false);
        case 'activesheet': return this.sheetObj(this.wb.active);
        default: break;
      }
      throw rt(35, 'Sub or Function not defined', `"${n.orig}" tidak dikenal. Periksa ejaan nama prosedur/fungsi, atau fungsi ini belum didukung simulator.`);
    }
    activeSheet() { return this.wb.active; }

    evBin(n, scope) {
      const op = n.op;
      if (op === 'is') {
        const x = this.ev(n.a, scope); const y = this.ev(n.b, scope);
        return x === y || (isRange(x) && isRange(y) && x.sh === y.sh && x.r1 === y.r1 && x.c1 === y.c1 && x.r2 === y.r2 && x.c2 === y.c2);
      }
      if (op === 'and' || op === 'or') {
        const a = this.scalar(this.ev(n.a, scope)); const b = this.scalar(this.ev(n.b, scope));
        if (typeof a === 'boolean' && typeof b === 'boolean') return op === 'and' ? a && b : a || b;
        const x = Math.trunc(coerceNum(a)); const y = Math.trunc(coerceNum(b));
        return op === 'and' ? x & y : x | y;
      }
      const a = this.scalar(this.ev(n.a, scope)); const b = this.scalar(this.ev(n.b, scope));
      switch (op) {
        case 'xor': return coerceBool(a) !== coerceBool(b);
        case '&': return coerceStr(a) + coerceStr(b);
        case '+':
          if ((a instanceof VBDate) !== (b instanceof VBDate)) return new VBDate(coerceNum(a) + coerceNum(b));
          if (typeof a === 'string' && typeof b === 'string') return a + b;
          if ((typeof a === 'string' && !isNumericStr(a)) || (typeof b === 'string' && !isNumericStr(b))) throw typeMismatch(`tidak bisa menjumlahkan teks "${typeof a === 'string' && !isNumericStr(a) ? a : b}" dengan angka (pakai & untuk menggabung teks)`);
          return coerceNum(a) + coerceNum(b);
        case '-':
          if (a instanceof VBDate && b instanceof VBDate) return a.serial - b.serial;
          if (a instanceof VBDate) return new VBDate(a.serial - coerceNum(b));
          return coerceNum(a) - coerceNum(b);
        case '*': return coerceNum(a) * coerceNum(b);
        case '/': { const d = coerceNum(b); if (d === 0) throw rt(11, 'Division by zero', 'Pembagian dengan nol.'); return coerceNum(a) / d; }
        case '\\': { const d = S.bankersRound(coerceNum(b), 0); if (d === 0) throw rt(11, 'Division by zero', 'Pembagian dengan nol.'); return Math.trunc(S.bankersRound(coerceNum(a), 0) / d); }
        case 'mod': { const d = S.bankersRound(coerceNum(b), 0); if (d === 0) throw rt(11, 'Division by zero', 'Mod dengan nol.'); return S.bankersRound(coerceNum(a), 0) % d; }
        case '^': return Math.pow(coerceNum(a), coerceNum(b));
        case 'like': return likeMatch(coerceStr(a), coerceStr(b));
        case 'is': return a === b;
        default: return this.cmp(a, b, op);
      }
    }
    cmp(a, b, op) {
      let c;
      const isN = (v) => typeof v === 'number' || typeof v === 'boolean' || v instanceof VBDate;
      if (typeof a === 'string' && typeof b === 'string') { if (this.prog.compareText) { a = a.toLowerCase(); b = b.toLowerCase(); } c = a < b ? -1 : a > b ? 1 : 0; }
      else if ((isN(a) || a === null) && (isN(b) || b === null)) c = coerceNum(a) - coerceNum(b);
      else if (a === null && typeof b === 'string') c = b === '' ? 0 : -1;
      else if (b === null && typeof a === 'string') c = a === '' ? 0 : 1;
      else if (typeof a === 'string' && isNumericStr(a) && isN(b)) c = coerceNum(a) - coerceNum(b);
      else if (typeof b === 'string' && isNumericStr(b) && isN(a)) c = coerceNum(a) - coerceNum(b);
      else throw typeMismatch('membandingkan teks dengan angka');
      switch (op) {
        case '=': return c === 0; case '<>': return c !== 0; case '<': return c < 0;
        case '>': return c > 0; case '<=': return c <= 0; default: return c >= 0;
      }
    }

    // ---- objek & anggota ----
    fnRange(sh, args) {
      if (args.length === 1) {
        const a = this.scalar(args[0]);
        const pa = S.parseAddress(coerceStr(a));
        if (!pa) throw rt(1004, 'Application-defined or object-defined error', `Alamat "${coerceStr(a)}" tidak valid. Contoh yang benar: Range("A1") atau Range("A1:C5").`);
        return { kind: 'range', sh, r1: pa.r1, c1: pa.c1, r2: pa.r2, c2: pa.c2 };
      }
      if (args.length === 2 && isRange(args[0]) && isRange(args[1])) {
        const a = args[0]; const b = args[1];
        return { kind: 'range', sh: a.sh, r1: Math.min(a.r1, b.r1), c1: Math.min(a.c1, b.c1), r2: Math.max(a.r2, b.r2), c2: Math.max(a.c2, b.c2) };
      }
      throw rt(1004, 'Application-defined or object-defined error', 'Range() memerlukan alamat teks (mis. "A1:B3") atau dua sel.');
    }
    fnCells(sh, args) {
      let [r, c] = args;
      if (args.length === 2 && (r === undefined || c === undefined)) throw rt(1004, 'Application-defined or object-defined error', 'Cells(baris, kolom) memerlukan dua nilai.');
      if (args.length === 1) { // indeks tunggal -> berurutan per baris
        const idx = Math.trunc(coerceNum(r)); const w = S.MAX_COL;
        r = Math.floor((idx - 1) / w) + 1; c = ((idx - 1) % w) + 1;
      }
      if (typeof c === 'string') { if (!/^[A-Za-z]{1,3}$/.test(c)) throw rt(1004, 'Application-defined or object-defined error', `Kolom "${c}" tidak valid.`); c = S.colToNum(c); }
      r = Math.trunc(coerceNum(r)); c = Math.trunc(coerceNum(c));
      if (r < 1 || c < 1 || r > S.MAX_ROW || c > S.MAX_COL) throw rt(1004, 'Application-defined or object-defined error', `Cells(${r}, ${c}) di luar lembar kerja (baris minimal 1, kolom minimal 1).`);
      return { kind: 'range', sh, r1: r, c1: c, r2: r, c2: c };
    }

    getMember(obj, name, orig, args, asStatement) {
      if (obj === NOTHING || obj === null || obj === undefined) throw rt(91, 'Object variable not set', 'Objek belum diisi (Nothing).');
      if (!obj.kind) {
        if (typeof obj === 'string' && name === 'length') return obj.length;
        throw rt(424, 'Object required', `"${orig}" dipanggil pada nilai biasa, bukan objek.`);
      }
      const bad = () => rt(438, "Object doesn't support this property or method", `Objek ${obj.kind} tidak punya properti/metode "${orig}" (atau belum didukung simulator).`);
      switch (obj.kind) {
        case 'range': return this.rangeMember(obj, name, orig, args, bad);
        case 'sheet': {
          const sh = obj.sh;
          switch (name) {
            case 'name': return sh.name;
            case 'range': return this.fnRange(sh, args || []);
            case 'cells': return args ? this.fnCells(sh, args) : { kind: 'range', sh, r1: 1, c1: 1, r2: S.MAX_ROW, c2: S.MAX_COL };
            case 'usedrange': { const m = sh.maxExtent(); return { kind: 'range', sh, r1: 1, c1: 1, r2: Math.max(m.r, 1), c2: Math.max(m.c, 1) }; }
            case 'activate': case 'select': this.wb.active = sh; return null;
            case 'delete': if (this.wb.sheets.length < 2) throw rt(1004, 'Application-defined or object-defined error', 'Buku kerja harus punya minimal satu lembar.'); this.wb.sheets.splice(this.wb.sheets.indexOf(sh), 1); if (this.wb.active === sh) this.wb.active = this.wb.sheets[0]; return null;
            case 'rows': return { kind: 'rc', axis: 'rows', all: true };
            case 'columns': return { kind: 'rc', axis: 'cols', all: true };
            case 'parent': return { kind: 'workbook' };
            default: throw bad();
          }
        }
        case 'workbook':
          switch (name) {
            case 'worksheets': case 'sheets': return args ? this.getMember({ kind: 'sheets' }, 'item', 'Item', args) : { kind: 'sheets' };
            case 'activesheet': return this.sheetObj(this.wb.active);
            case 'name': return 'Latihan.xlsm';
            default: throw bad();
          }
        case 'sheets':
          if (name === 'count') return this.wb.sheets.length;
          if (name === 'add') {
            let n = this.wb.sheets.length + 1; while (this.wb.sheet(`Sheet${n}`)) n++;
            const sh = this.wb.addSheet(`Sheet${n}`); this.wb.active = sh; return this.sheetObj(sh);
          }
          if (name === 'item') {
            const k = args && args[0];
            let sh = null;
            if (typeof k === 'string') sh = this.wb.sheet(k); else if (typeof k === 'number') sh = this.wb.sheets[Math.trunc(k) - 1];
            if (!sh) throw rt(9, 'Subscript out of range', `Lembar kerja ${typeof k === 'string' ? `"${k}"` : k} tidak ditemukan. Lembar yang ada: ${this.wb.sheets.map((s) => `"${s.name}"`).join(', ')}.`);
            return this.sheetObj(sh);
          }
          throw bad();
        case 'application':
          switch (name) {
            case 'worksheetfunction': return { kind: 'wf' };
            case 'activesheet': return this.sheetObj(this.wb.active);
            case 'screenupdating': case 'enableevents': case 'displayalerts': return true;
            case 'calculation': return -4105;
            default: if (S.FN[name.toUpperCase()]) return this.getMember({ kind: 'wf' }, name, orig, args); throw bad();
          }
        case 'wf': {
          const fn = S.FN[name.toUpperCase()];
          if (!fn) throw rt(438, "Object doesn't support this property or method", `WorksheetFunction.${orig} belum didukung. Yang tersedia: ${Object.keys(S.FN).join(', ')}.`);
          const fa = (args || []).map((a) => (isRange(a) ? this.toRV(a) : a instanceof VBDate ? a.serial : a));
          try { return fn(fa); } catch (e) {
            if (e && e.ferr) throw rt(1004, 'Unable to get the property of the WorksheetFunction class', `WorksheetFunction.${orig} gagal (${e.ferr}). Periksa argumen dan isi rentangnya.`);
            throw e;
          }
        }
        case 'dict': return this.dictMember(obj, name, args, bad);
        case 'coll': return this.collMember(obj, name, args, bad);
        case 'udt':
          if (!obj.f.has(name)) throw rt(438, "Object doesn't support this property or method", `Tipe ${obj.type.orig} tidak punya anggota "${orig}".`);
          return obj.f.get(name);
        case 'debug': if (name === 'print') { this.debugPrint(args || []); return null; } throw bad();
        case 'err':
          if (name === 'number') return this.lastErr.number;
          if (name === 'description') return this.lastErr.description;
          if (name === 'clear') { this.lastErr = { number: 0, description: '' }; return null; }
          if (name === 'raise') {
            const a = args || []; const n = Math.trunc(coerceNum(a[0]));
            const desc = a[2] !== undefined && a[2] !== null ? coerceStr(a[2]) : 'Application-defined or object-defined error';
            const e = rt(n, a[1] ? coerceStr(a[1]) : 'Application-defined or object-defined error', desc); e.desc = desc; throw e;
          }
          throw bad();
        case 'rc':
          if (name === 'count') return obj.all ? (obj.axis === 'rows' ? S.MAX_ROW : S.MAX_COL) : (obj.axis === 'rows' ? obj.r.r2 - obj.r.r1 + 1 : obj.r.c2 - obj.r.c1 + 1);
          if (name === 'autofit') return null;
          if (name === 'item' && !obj.all) { const k = Math.trunc(coerceNum(args[0])); const r = obj.r; return obj.axis === 'rows' ? { kind: 'range', sh: r.sh, r1: r.r1 + k - 1, c1: r.c1, r2: r.r1 + k - 1, c2: r.c2 } : { kind: 'range', sh: r.sh, r1: r.r1, c1: r.c1 + k - 1, r2: r.r2, c2: r.c1 + k - 1 }; }
          throw bad();
        case 'font': case 'interior': return this.fmtGet(obj, name);
        default: throw bad();
      }
    }

    dictMember(d, name, args, bad) {
      const a = args || [];
      switch (name) {
        case 'count': return d.map.size;
        case 'add': {
          const key = dictKey(d, a[0]);
          if (d.map.has(key)) throw rt(457, 'This key is already associated with an element of this collection', `Kunci ${describeValue(a[0])} sudah ada di Dictionary. Periksa dengan Exists, atau tulis d(kunci) = nilai untuk menimpa.`);
          d.map.set(key, { key: a[0], item: a[1] }); return null;
        }
        case 'item': { const key = dictKey(d, a[0]); if (!d.map.has(key)) d.map.set(key, { key: a[0], item: null }); return d.map.get(key).item; }
        case 'exists': return d.map.has(dictKey(d, a[0]));
        case 'keys': case 'items': {
          const arr = new VBArray(0, d.map.size - 1, null); arr.data = [...d.map.values()].map((x) => (name === 'keys' ? x.key : x.item)); return arr;
        }
        case 'remove': { const key = dictKey(d, a[0]); if (!d.map.has(key)) throw rt(32811, 'Application-defined or object-defined error', 'Kunci yang akan dihapus tidak ada di Dictionary.'); d.map.delete(key); return null; }
        case 'removeall': d.map.clear(); return null;
        case 'comparemode': return d.text ? 1 : 0;
        default: throw bad();
      }
    }
    collMember(c, name, args, bad) {
      const a = args || [];
      const find = (k) => (typeof k === 'string' ? c.items.findIndex((x) => x.key !== null && x.key.toLowerCase() === k.toLowerCase()) : Math.trunc(coerceNum(k)) - 1);
      switch (name) {
        case 'count': return c.items.length;
        case 'add': {
          const key = a[1] === undefined || a[1] === null ? null : coerceStr(a[1]);
          if (key !== null && find(key) >= 0) throw rt(457, 'This key is already associated with an element of this collection', `Kunci "${key}" sudah dipakai di Collection ini.`);
          c.items.push({ key, item: a[0] }); return null;
        }
        case 'item': { const i = find(a[0]); if (i < 0 || i >= c.items.length) throw rt(5, 'Invalid procedure call or argument', 'Item Collection tidak ditemukan (indeks mulai dari 1, atau kunci tidak ada).'); return c.items[i].item; }
        case 'remove': { const i = find(a[0]); if (i < 0 || i >= c.items.length) throw rt(5, 'Invalid procedure call or argument', 'Item Collection yang akan dihapus tidak ditemukan.'); c.items.splice(i, 1); return null; }
        default: throw bad();
      }
    }

    debugPrint(args) { const t = args.map((a) => coerceStr(this.scalar(a))).join(' '); this.immediate.push(t); }

    toRV(r) {
      const ext = r.sh.maxExtent();
      const r2 = Math.min(r.r2, Math.max(ext.r, r.r1)); const c2 = Math.min(r.c2, Math.max(ext.c, r.c1));
      const vals = [];
      for (let i = r.r1; i <= r2; i++) for (let j = r.c1; j <= c2; j++) vals.push(r.sh.getValue(i, j));
      return S.rv(r2 - r.r1 + 1, c2 - r.c1 + 1, vals);
    }

    eachCell(r, fn) {
      const cap = (r.r2 - r.r1 + 1) * (r.c2 - r.c1 + 1);
      if (cap > 200000) { // rentang besar: hanya sel yang berisi
        for (const [k] of r.sh.cells) { const rr = Math.floor(k / 20000); const cc = k % 20000; if (rr >= r.r1 && rr <= r.r2 && cc >= r.c1 && cc <= r.c2) fn(rr, cc); }
        return;
      }
      for (let i = r.r1; i <= r.r2; i++) for (let j = r.c1; j <= r.c2; j++) fn(i, j);
    }

    rangeMember(r, name, orig, args, bad) {
      const sh = r.sh; const single = r.r1 === r.r2 && r.c1 === r.c2;
      switch (name) {
        case 'value': case 'value2': case 'text': {
          if (!single) {
            if (name === 'text') throw rt(13, 'Type mismatch', 'Baca .Text per sel.');
            const nr = r.r2 - r.r1 + 1; const nc = r.c2 - r.c1 + 1;
            if (nr * nc > 200000) throw rt(0, 'Rentang terlalu besar', 'Membaca rentang sebesar itu ke larik tidak didukung. Batasi rentangnya, mis. Range("A1:D500").');
            const arr = new VBArray(0, 0, null, [{ lo: 1, hi: nr }, { lo: 1, hi: nc }]);
            for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) arr.data[i * nc + j] = this.cellValueForVba(sh, r.r1 + i, r.c1 + j, name !== 'value2');
            return arr;
          }
          if (name === 'text') return sh.display(r.r1, r.c1);
          return this.cellValueForVba(sh, r.r1, r.c1, name !== 'value2');
        }
        case 'formula': { if (!single) throw rt(13, 'Type mismatch', 'Baca .Formula per sel.'); const c = sh.cell(r.r1, r.c1); return c && c.f !== null ? c.f : sh.getValue(r.r1, r.c1); }
        case 'row': return r.r1;
        case 'column': return r.c1;
        case 'count': return (r.r2 - r.r1 + 1) * (r.c2 - r.c1 + 1);
        case 'rows': return args ? this.getMember({ kind: 'rc', axis: 'rows', r }, 'item', 'Item', args) : { kind: 'rc', axis: 'rows', r };
        case 'columns': return args ? this.getMember({ kind: 'rc', axis: 'cols', r }, 'item', 'Item', args) : { kind: 'rc', axis: 'cols', r };
        case 'cells': {
          if (!args) return r;
          if (args.length === 1) { const w = r.c2 - r.c1 + 1; const k = Math.trunc(coerceNum(args[0])) - 1; return { kind: 'range', sh, r1: r.r1 + Math.floor(k / w), c1: r.c1 + (k % w), r2: r.r1 + Math.floor(k / w), c2: r.c1 + (k % w) }; }
          const rr = Math.trunc(coerceNum(args[0])); let cc = args[1]; if (typeof cc === 'string') cc = S.colToNum(cc); cc = Math.trunc(coerceNum(cc));
          return { kind: 'range', sh, r1: r.r1 + rr - 1, c1: r.c1 + cc - 1, r2: r.r1 + rr - 1, c2: r.c1 + cc - 1 };
        }
        case 'item': return this.rangeMember(r, 'cells', 'Cells', args, bad);
        case 'offset': {
          const dr = Math.trunc(coerceNum(args && args[0] != null ? args[0] : 0)); const dc = Math.trunc(coerceNum(args && args[1] != null ? args[1] : 0));
          if (r.r1 + dr < 1 || r.c1 + dc < 1 || r.r2 + dr > S.MAX_ROW || r.c2 + dc > S.MAX_COL) throw rt(1004, 'Application-defined or object-defined error', 'Offset keluar dari lembar kerja.');
          return { kind: 'range', sh, r1: r.r1 + dr, c1: r.c1 + dc, r2: r.r2 + dr, c2: r.c2 + dc };
        }
        case 'resize': {
          const nr = args && args[0] != null ? Math.trunc(coerceNum(args[0])) : r.r2 - r.r1 + 1; const nc = args && args[1] != null ? Math.trunc(coerceNum(args[1])) : r.c2 - r.c1 + 1;
          return { kind: 'range', sh, r1: r.r1, c1: r.c1, r2: r.r1 + nr - 1, c2: r.c1 + nc - 1 };
        }
        case 'end': {
          const d = Math.trunc(coerceNum(args && args[0]));
          const dir = { '-4162': [-1, 0], '-4121': [1, 0], '-4159': [0, -1], '-4161': [0, 1] }[d];
          if (!dir) throw rt(1004, 'Application-defined or object-defined error', 'Arah End tidak valid (gunakan xlUp, xlDown, xlToLeft, atau xlToRight).');
          const pos = this.endMove(sh, r.r1, r.c1, dir[0], dir[1]);
          return { kind: 'range', sh, r1: pos.r, c1: pos.c, r2: pos.r, c2: pos.c };
        }
        case 'address': {
          const abs = !(args && args[0] === false);
          const a = S.addr(r.r1, r.c1, abs);
          return single ? a : `${a}:${S.addr(r.r2, r.c2, abs)}`;
        }
        case 'worksheet': case 'parent': return this.sheetObj(sh);
        case 'font': case 'interior': return { kind: name, r };
        case 'numberformat': { const c = sh.cell(r.r1, r.c1); return (c && c.fmt.numFmt) || 'General'; }
        case 'clearcontents': this.eachCell(r, (i, j) => sh.clearCell(i, j, true)); return null;
        case 'clear': this.eachCell(r, (i, j) => sh.clearCell(i, j, false)); return null;
        case 'currentregion': return this.currentRegion(r);
        case 'find': return this.rangeFind(r, args || []);
        case 'sort': this.rangeSort(r, args || []); return null;
        case 'delete': this.rangeShift(r, -1); return null;
        case 'insert': this.rangeShift(r, 1); return null;
        case 'copy': {
          const nm = (args && args.names) || []; const di = nm.indexOf('destination'); const dest = di >= 0 ? args[di] : (args && args[0]);
          if (isRange(dest)) this.copyRange(r, dest, false); else this.clip = r;
          return null;
        }
        case 'pastespecial': case 'paste': {
          if (!this.clip) throw rt(1004, 'Application-defined or object-defined error', 'Tidak ada yang disalin. Panggil Range(...).Copy lebih dulu.');
          this.copyRange(this.clip, r, !!(args && args[0] === -4163)); return null;
        }
        case 'select': case 'activate': case 'autofit': case 'columnwidth': case 'rowheight': return null;
        case 'entirerow': return { kind: 'range', sh, r1: r.r1, c1: 1, r2: r.r2, c2: S.MAX_COL };
        case 'entirecolumn': return { kind: 'range', sh, r1: 1, c1: r.c1, r2: S.MAX_ROW, c2: r.c2 };
        default: throw bad();
      }
    }

    cellValueForVba(sh, r, c, asDate) {
      const v = sh.getValue(r, c);
      if (asDate && typeof v === 'number') { const cell = sh.cell(r, c); if (cell && S.isDatePattern(cell.fmt.numFmt)) return new VBDate(v); }
      return v;
    }
    writeArray(rg, arr) {
      const sh = rg.sh; if (arr.dims.length > 2) throw rt(13, 'Type mismatch', 'Larik lebih dari 2 dimensi tidak bisa ditulis ke sel.');
      const nr = arr.dims.length === 2 ? arr.dims[0].hi - arr.dims[0].lo + 1 : 1; const nc = arr.dims.length === 2 ? arr.dims[1].hi - arr.dims[1].lo + 1 : arr.data.length;
      const rr = rg.r2 - rg.r1 + 1; const cc = rg.c2 - rg.c1 + 1;
      if (rr !== nr || cc !== nc) throw rt(1004, 'Application-defined or object-defined error', `Ukuran tujuan (${rr}×${cc}) harus sama dengan ukuran larik (${nr}×${nc}). Gunakan Range(...).Resize(${nr}, ${nc}).Value = larik.`);
      for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) {
        const v = arr.data[i * nc + j];
        if (v instanceof VBDate) { sh.setValue(rg.r1 + i, rg.c1 + j, v.serial); const cell = sh.cell(rg.r1 + i, rg.c1 + j); if (!S.isDatePattern(cell.fmt.numFmt)) sh.setFmt(rg.r1 + i, rg.c1 + j, 'numFmt', 'dd/mm/yyyy'); } else if (typeof v === 'string' && v[0] === '=') sh.setFormula(rg.r1 + i, rg.c1 + j, v); else sh.setValue(rg.r1 + i, rg.c1 + j, v);
      }
    }
    currentRegion(r) {
      const sh = r.sh; const ext = sh.maxExtent();
      let r1 = r.r1; let r2 = r.r2; let c1 = r.c1; let c2 = r.c2; let grew = true;
      const any = (ra, rb, ca, cb) => { for (let i = Math.max(1, ra); i <= Math.min(rb, ext.r); i++) for (let j = Math.max(1, ca); j <= Math.min(cb, ext.c); j++) if (sh.isFilled(i, j)) return true; return false; };
      while (grew) {
        grew = false;
        if (r1 > 1 && any(r1 - 1, r1 - 1, c1 - 1, c2 + 1)) { r1--; grew = true; }
        if (any(r2 + 1, r2 + 1, c1 - 1, c2 + 1)) { r2++; grew = true; }
        if (c1 > 1 && any(r1 - 1, r2 + 1, c1 - 1, c1 - 1)) { c1--; grew = true; }
        if (any(r1 - 1, r2 + 1, c2 + 1, c2 + 1)) { c2++; grew = true; }
      }
      return { kind: 'range', sh, r1, c1, r2, c2 };
    }
    rangeFind(r, args) {
      const nm = args.names || []; const get = (name, idx) => { const i = nm.indexOf(name); return i >= 0 ? args[i] : args[idx]; };
      const what = this.scalar(get('what', 0)); const whole = get('lookat', 3) === 1; const matchCase = get('matchcase', 6) === true;
      if (what === undefined || what === null) throw rt(1004, 'Application-defined or object-defined error', 'Find memerlukan nilai yang dicari (What:=...).');
      const needle = coerceStr(what); const norm = (x) => (matchCase ? x : x.toLowerCase());
      for (let i = r.r1; i <= Math.min(r.r2, r.sh.maxExtent().r); i++) for (let j = r.c1; j <= Math.min(r.c2, r.sh.maxExtent().c); j++) {
        const v = r.sh.getValue(i, j); if (v === null || v === '') continue;
        const t = norm(coerceStr(v)); const n = norm(needle);
        if (whole ? t === n : t.includes(n)) return { kind: 'range', sh: r.sh, r1: i, c1: j, r2: i, c2: j };
      }
      return NOTHING;
    }
    rangeSort(r, args) {
      const nm = args.names || []; const get = (name, idx) => { const i = nm.indexOf(name); return i >= 0 ? args[i] : args[idx]; };
      const key = get('key1', 0);
      if (!isRange(key)) throw rt(1004, 'Application-defined or object-defined error', 'Sort memerlukan Key1:=Range("..."), yaitu sel di kolom yang menjadi kunci.');
      if (key.c1 < r.c1 || key.c1 > r.c2) throw rt(1004, 'Application-defined or object-defined error', 'Kolom kunci berada di luar rentang yang diurutkan.');
      const dir = get('order1', 1) === 2 ? -1 : 1; const header = get('header', 7) === 1;
      const sh = r.sh; const start = r.r1 + (header ? 1 : 0); const rows = [];
      for (let i = start; i <= r.r2; i++) {
        const cells = []; for (let j = r.c1; j <= r.c2; j++) { const c = sh.cell(i, j); cells.push(c ? { v: c.v, f: c.f, fmt: Object.assign({}, c.fmt) } : null); }
        rows.push({ key: sh.getValue(i, key.c1), cells, idx: i });
      }
      const rank = (v) => (v === null || v === '' ? 3 : typeof v === 'number' ? 1 : 2);
      rows.sort((x, y) => {
        const rx = rank(x.key); const ry = rank(y.key);
        if (rx === 3 || ry === 3) return rx === ry ? x.idx - y.idx : rx - ry;
        if (rx !== ry) return (rx - ry) * dir;
        const c = rx === 1 ? x.key - y.key : String(x.key).toLowerCase() < String(y.key).toLowerCase() ? -1 : String(x.key).toLowerCase() > String(y.key).toLowerCase() ? 1 : 0;
        return c !== 0 ? c * dir : x.idx - y.idx;
      });
      rows.forEach((row, k) => {
        row.cells.forEach((c, jj) => {
          const i = start + k; const j = r.c1 + jj; sh.clearCell(i, j, false);
          if (c) { if (c.f !== null) sh.setFormula(i, j, c.f); else if (c.v !== null) sh.setValue(i, j, c.v); Object.keys(c.fmt).forEach((fk) => sh.setFmt(i, j, fk, c.fmt[fk])); }
        });
      });
    }
    // dir -1: hapus (geser naik/kiri), +1: sisip (geser turun/kanan). Hanya baris/kolom penuh atau geser vertikal dalam kolom rentang.
    rangeShift(r, dir) {
      const sh = r.sh; const k = r.r2 - r.r1 + 1; const kc = r.c2 - r.c1 + 1;
      const fullRows = r.c1 === 1 && r.c2 === S.MAX_COL; const fullCols = r.r1 === 1 && r.r2 === S.MAX_ROW;
      const touched = [];
      const entries = [...sh.cells.entries()].map(([key, cell]) => [Math.floor(key / 20000), key % 20000, cell]);
      sh.cells.clear(); sh._max = null;
      for (const [rr, cc, cell] of entries) {
        let nr = rr; let nc = cc; let keep = true;
        if (fullCols && !fullRows) { if (dir < 0) { if (cc >= r.c1 && cc <= r.c2) keep = false; else if (cc > r.c2) nc = cc - kc; } else if (cc >= r.c1) nc = cc + kc; } else if (fullRows || !fullCols) {
          const inCols = fullRows || (cc >= r.c1 && cc <= r.c2);
          if (inCols) { if (dir < 0) { if (rr >= r.r1 && rr <= r.r2) keep = false; else if (rr > r.r2) nr = rr - k; } else if (rr >= r.r1) nr = rr + k; }
        }
        touched.push([rr, cc]);
        if (keep) { if (nr > S.MAX_ROW || nc > S.MAX_COL) continue; sh.cells.set(sh.key(nr, nc), cell); touched.push([nr, nc]); }
      }
      sh._max = null; for (const [tr, tc] of touched) sh.wb.touch(sh, tr, tc);
    }
    copyRange(src, dst, valuesOnly) {
      const nr = src.r2 - src.r1 + 1; const nc = src.c2 - src.c1 + 1; const out = [];
      for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { const c = src.sh.cell(src.r1 + i, src.c1 + j); out.push(c ? { v: c.v, f: c.f, fv: src.sh.getValue(src.r1 + i, src.c1 + j), fmt: Object.assign({}, c.fmt) } : null); }
      out.forEach((c, idx) => {
        const i = Math.floor(idx / nc); const j = idx % nc; const tr = dst.r1 + i; const tc = dst.c1 + j;
        if (tr > S.MAX_ROW || tc > S.MAX_COL) return;
        dst.sh.clearCell(tr, tc, false);
        if (!c) return;
        if (c.f !== null && !valuesOnly) dst.sh.setFormula(tr, tc, S.shiftFormula(c.f, tr - (src.r1 + i), tc - (src.c1 + j)));
        else if (c.f !== null) dst.sh.setValue(tr, tc, c.fv); else if (c.v !== null) dst.sh.setValue(tr, tc, c.v);
        if (!valuesOnly) Object.keys(c.fmt).forEach((fk) => dst.sh.setFmt(tr, tc, fk, c.fmt[fk]));
      });
    }

    endMove(sh, r, c, dr, dc) {
      const ext = sh.maxExtent();
      if (dr < 0 && r > ext.r + 1) r = ext.r + 1;
      if (dc < 0 && c > ext.c + 1) c = ext.c + 1;
      const inb = (x, y) => x >= 1 && y >= 1 && x <= S.MAX_ROW && y <= S.MAX_COL;
      let nr = r + dr; let nc = c + dc;
      if (inb(nr, nc) && sh.isFilled(r, c) && sh.isFilled(nr, nc)) {
        while (inb(nr + dr, nc + dc) && sh.isFilled(nr + dr, nc + dc)) { nr += dr; nc += dc; }
        return { r: nr, c: nc };
      }
      while (inb(nr, nc) && !sh.isFilled(nr, nc)) { nr += dr; nc += dc; if (dr > 0 && nr > ext.r) { nr = S.MAX_ROW + 1; break; } if (dc > 0 && nc > ext.c) { nc = S.MAX_COL + 1; break; } }
      if (!inb(nr, nc)) return { r: Math.min(Math.max(nr, 1), S.MAX_ROW), c: Math.min(Math.max(nc, 1), S.MAX_COL) };
      return { r: nr, c: nc };
    }

    fmtGet(obj, name) {
      const r = obj.r; const c = r.sh.cell(r.r1, r.c1);
      return { kind: name, r, get: (k) => (c ? c.fmt[k] : undefined) };
    }

    setMember(obj, name, orig, args, value) {
      if (obj === NOTHING || obj === null) throw rt(91, 'Object variable not set', 'Objek belum diisi (Nothing).');
      if (!obj || !obj.kind) throw rt(424, 'Object required', `"${orig}" tidak bisa diatur pada nilai biasa.`);
      const v = isRange(value) ? this.scalar(value) : value;
      switch (obj.kind) {
        case 'range': this.setRangeProp(obj, name, v, orig); return;
        case 'sheet': if (name === 'name') { obj.sh.name = coerceStr(v); return; } break;
        case 'application': if (['screenupdating', 'enableevents', 'displayalerts', 'calculation', 'statusbar'].includes(name)) return; break;
        case 'font': this.eachCell(obj.r, (i, j) => {
          const m = { bold: 'bold', italic: 'italic', color: 'color', size: 'size', name: 'name' }[name];
          if (m) obj.r.sh.setFmt(i, j, m, v);
        }); if (['bold', 'italic', 'color', 'size', 'name', 'underline'].includes(name)) return; break;
        case 'interior': if (name === 'color' || name === 'colorindex' || name === 'pattern') { if (name === 'color') this.eachCell(obj.r, (i, j) => obj.r.sh.setFmt(i, j, 'fill', coerceNum(v))); return; } break;
        case 'err': if (name === 'number') { this.lastErr.number = v; return; } break;
        case 'dict':
          if (name === 'item') { const key = dictKey(obj, args && args[0]); const ex = obj.map.get(key); if (ex) ex.item = v; else obj.map.set(key, { key: args[0], item: v }); return; }
          if (name === 'comparemode') { obj.text = coerceNum(v) === 1; return; }
          break;
        case 'coll': break;
        case 'udt': {
          const f = obj.type.fields.find((x) => x.name === name);
          if (!f) throw rt(438, "Object doesn't support this property or method", `Tipe ${obj.type.orig} tidak punya anggota "${orig}".`);
          obj.f.set(name, value && value.kind === 'udt' ? copyUdt(value) : coerceTo(f.type, v)); return;
        }
        default: break;
      }
      throw rt(438, "Object doesn't support this property or method", `Properti "${orig}" tidak bisa diatur pada objek ${obj.kind} (atau belum didukung simulator).`);
    }

    setRangeProp(r, name, v, orig) {
      const sh = r.sh;
      const cap = (r.r2 - r.r1 + 1) * (r.c2 - r.c1 + 1);
      switch (name) {
        case 'value': case 'value2': {
          if (v instanceof VBArray) { this.writeArray(r, v); return; }
          if (v instanceof VBDate) { this.eachCell(r, (i, j) => { sh.setValue(i, j, v.serial); if (!S.isDatePattern(sh.cell(i, j).fmt.numFmt)) sh.setFmt(i, j, 'numFmt', 'dd/mm/yyyy'); }); return; }
          if (v && v.kind) throw rt(13, 'Type mismatch', 'Objek tidak bisa ditulis ke sel. Tulis nilainya, mis. .Value = objek.Item.')
          if (cap > 100000) throw rt(0, 'Rentang terlalu besar', 'Menulis ke rentang sebesar itu tidak didukung simulator.');
          if (typeof v === 'string' && v[0] === '=') { this.eachCell(r, (i, j) => sh.setFormula(i, j, S.shiftFormula(v, i - r.r1, j - r.c1))); return; }
          this.eachCell(r, (i, j) => sh.setValue(i, j, v));
          return;
        }
        case 'formula': {
          const f = coerceStr(v);
          if (f[0] !== '=') { this.eachCell(r, (i, j) => sh.setValue(i, j, v)); return; }
          if (cap > 100000) throw rt(0, 'Rentang terlalu besar', 'Menulis rumus ke rentang sebesar itu tidak didukung simulator.');
          this.eachCell(r, (i, j) => sh.setFormula(i, j, S.shiftFormula(f, i - r.r1, j - r.c1)));
          return;
        }
        case 'numberformat': this.eachCell(r, (i, j) => sh.setFmt(i, j, 'numFmt', coerceStr(v))); return;
        case 'horizontalalignment': case 'verticalalignment': case 'wraptext': case 'columnwidth': case 'rowheight': case 'locked': return;
        default: throw rt(438, "Object doesn't support this property or method", `Properti Range "${orig}" tidak bisa diatur (atau belum didukung simulator).`);
      }
    }

    // ---- dialog ----
    msgBox(text, buttons, title) {
      this.messages.push({ text, title: title || 'Microsoft Excel', buttons });
      const b = buttons & 15;
      const ans = this.answers.length ? this.answers.shift() : null;
      if (ans !== null && ans !== undefined) return ans;
      if (b === 4 || b === 3) return 6;
      return 1;
    }
    inputBox(promptText, title, def) {
      if (this.inputs.length) return this.inputs.shift();
      if (this.opts.promptFn) { const r = this.opts.promptFn(promptText, def); return r === null || r === undefined ? '' : String(r); }
      return def === undefined ? '' : String(def);
    }
  }

  class ExitSignal { constructor(what) { this.what = what; } }
  class GotoSignal { constructor(label) { this.label = label; } }
  class ResumeSignal { constructor(mode, label) { this.mode = mode; this.label = label; } }

  function likeMatch(s, pat) {
    let re = '^';
    for (let i = 0; i < pat.length; i++) {
      const ch = pat[i];
      if (ch === '*') re += '.*'; else if (ch === '?') re += '.'; else if (ch === '#') re += '\\d';
      else if (ch === '[') { const j = pat.indexOf(']', i); if (j > i) { re += '[' + pat.slice(i + 1, j).replace(/^!/, '^').replace(/\\/g, '\\\\') + ']'; i = j; } else re += '\\['; }
      else re += ch.replace(/[.+^${}()|\\\]]/g, '\\$&');
    }
    return new RegExp(re + '$').test(s);
  }

  // ============================== FUNGSI BAWAAN ==============================
  const need = (a, n, name) => { if (a.length < n) throw rt(450, 'Wrong number of arguments', `${name} memerlukan minimal ${n} argumen.`); };
  const N = coerceNum; const T = coerceStr;
  const BUILTIN = {
    len: (a) => { need(a, 1, 'Len'); return T(a[0]).length; },
    left: (a) => { need(a, 2, 'Left'); return T(a[0]).slice(0, Math.max(0, N(a[1]))); },
    right: (a) => { need(a, 2, 'Right'); const s = T(a[0]); const n = Math.max(0, N(a[1])); return n === 0 ? '' : s.slice(-n); },
    mid: (a) => { need(a, 2, 'Mid'); const s = T(a[0]); const st = N(a[1]); if (st < 1) throw rt(5, 'Invalid procedure call or argument', 'Posisi awal Mid minimal 1.'); return a.length > 2 && a[2] !== undefined ? s.substr(st - 1, Math.max(0, N(a[2]))) : s.slice(st - 1); },
    ucase: (a) => T(a[0]).toUpperCase(),
    lcase: (a) => T(a[0]).toLowerCase(),
    trim: (a) => T(a[0]).replace(/^ +| +$/g, ''),
    ltrim: (a) => T(a[0]).replace(/^ +/, ''),
    rtrim: (a) => T(a[0]).replace(/ +$/, ''),
    space: (a) => ' '.repeat(Math.max(0, N(a[0]))),
    string: (a) => T(a[1]).charAt(0).repeat(Math.max(0, N(a[0]))),
    strreverse: (a) => T(a[0]).split('').reverse().join(''),
    chr: (a) => String.fromCharCode(N(a[0])),
    asc: (a) => { const s = T(a[0]); if (!s) throw rt(5, 'Invalid procedure call or argument', 'Asc memerlukan teks tidak kosong.'); return s.charCodeAt(0); },
    instr: (a) => {
      need(a, 2, 'InStr');
      let start = 1; let s; let f; let cmp = 0;
      if (typeof a[0] === 'number' && a.length >= 3) { start = a[0]; s = T(a[1]); f = T(a[2]); cmp = a[3] || 0; } else { s = T(a[0]); f = T(a[1]); cmp = a[2] || 0; }
      if (cmp === 1) { s = s.toLowerCase(); f = f.toLowerCase(); }
      return s.indexOf(f, start - 1) + 1;
    },
    replace: (a) => { need(a, 3, 'Replace'); const f = T(a[1]); if (!f) return T(a[0]); return T(a[0]).split(f).join(T(a[2])); },
    split: (a) => { const parts = T(a[0]).split(a.length > 1 && a[1] !== undefined ? T(a[1]) : ' '); const arr = new VBArray(0, parts.length - 1, ''); arr.data = parts; return arr; },
    join: (a) => { if (!(a[0] instanceof VBArray)) throw typeMismatch('Join memerlukan larik'); return a[0].data.map(T).join(a.length > 1 ? T(a[1]) : ' '); },
    array: (a) => { const arr = new VBArray(0, a.length - 1, null); arr.data = a.slice(); return arr; },
    ubound: (a) => { if (!(a[0] instanceof VBArray)) throw typeMismatch('UBound memerlukan larik'); return a[0].hi; },
    lbound: (a) => { if (!(a[0] instanceof VBArray)) throw typeMismatch('LBound memerlukan larik'); return a[0].lo; },
    cstr: (a) => T(a[0]),
    cint: (a) => coerceTo('integer', a[0]), clng: (a) => coerceTo('long', a[0]), cdbl: (a) => N(a[0]), csng: (a) => N(a[0]), ccur: (a) => coerceTo('currency', a[0]),
    cbool: (a) => coerceBool(a[0]),
    val: (a) => { const m = /^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(T(a[0])); return m ? parseFloat(m[0]) : 0; },
    abs: (a) => Math.abs(N(a[0])),
    int: (a) => Math.floor(N(a[0])),
    fix: (a) => Math.trunc(N(a[0])),
    sgn: (a) => Math.sign(N(a[0])),
    sqr: (a) => { const x = N(a[0]); if (x < 0) throw rt(5, 'Invalid procedure call or argument', 'Akar kuadrat dari bilangan negatif tidak valid.'); return Math.sqrt(x); },
    round: (a) => S.bankersRound(N(a[0]), a.length > 1 && a[1] !== undefined ? N(a[1]) : 0),
    format: (a) => { const v = a[0]; if (a.length < 2) return T(v); if (typeof v === 'number') return S.formatNumber(v, T(a[1])); return T(v); },
    isnumeric: (a) => (typeof a[0] === 'number') || (typeof a[0] === 'boolean' ? false : isNumericStr(a[0])),
    isempty: (a) => a[0] === null || a[0] === undefined,
    isnull: () => false,
    isarray: (a) => a[0] instanceof VBArray,
    isobject: (a) => !!(a[0] && a[0].kind),
    iserror: (a) => typeof a[0] === 'string' && a[0][0] === '#',
    iif: (a) => (coerceBool(a[0]) ? a[1] : a[2]),
    rgb: (a) => N(a[0]) + N(a[1]) * 256 + N(a[2]) * 65536,
    msgbox(a, node) {
      const named = {}; (node.args || []).forEach((x, i) => { if (x && x.name) named[x.name] = a[i]; });
      const text = T(a[0]); const buttons = a.length > 1 && a[1] !== undefined && !(node.args[1] && node.args[1].name) ? N(a[1]) : (named.buttons || 0);
      const title = a.length > 2 && a[2] !== undefined && !(node.args[2] && node.args[2].name) ? T(a[2]) : (named.title ? T(named.title) : '');
      return this.msgBox(text, buttons, title);
    },
    inputbox(a, node) {
      const named = {}; (node.args || []).forEach((x, i) => { if (x && x.name) named[x.name] = a[i]; });
      return this.inputBox(T(a[0]), a.length > 1 && !(node.args[1] && node.args[1].name) ? T(a[1]) : (named.title ? T(named.title) : ''), a.length > 2 && !(node.args[2] && node.args[2].name) ? a[2] : named.default);
    },
  };

  const todaySerial = () => { const d = new Date(); return S.dateToSerial(d.getFullYear(), d.getMonth() + 1, d.getDate()); };
  const addMonths = (serial, n) => {
    const { y, m, d } = S.serialToYMD(serial); const t = m - 1 + n; const yy = y + Math.floor(t / 12); const mm = ((t % 12) + 12) % 12 + 1;
    const last = S.serialToYMD(S.dateToSerial(yy, mm + 1, 0)).d; return S.dateToSerial(yy, mm, Math.min(d, last));
  };
  const dimOf = (arr, k) => {
    if (!(arr instanceof VBArray)) throw typeMismatch('UBound/LBound memerlukan larik');
    const d = arr.dims[(k === undefined ? 1 : N(k)) - 1];
    if (!d) throw rt(9, 'Subscript out of range', 'Nomor dimensi tidak valid untuk larik ini.');
    return d;
  };
  Object.assign(BUILTIN, {
    date: () => new VBDate(todaySerial()),
    dateserial: (a) => new VBDate(S.dateToSerial(N(a[0]), N(a[1]), N(a[2]))),
    datevalue: (a) => { const sr = S.parseDateText(T(a[0])); if (sr === null) throw typeMismatch(`"${T(a[0])}" bukan tanggal yang valid`); return new VBDate(sr); },
    cdate: (a) => coerceTo('date', a[0]),
    isdate: (a) => a[0] instanceof VBDate || (typeof a[0] === 'string' && S.parseDateText(a[0]) !== null),
    year: (a) => S.serialToYMD(N(a[0])).y,
    month: (a) => S.serialToYMD(N(a[0])).m,
    day: (a) => S.serialToYMD(N(a[0])).d,
    weekday: (a) => { const wd = S.serialToYMD(N(a[0])).wd; const first = a.length > 1 && a[1] !== undefined ? N(a[1]) : 1; return ((wd - (first - 1)) + 7) % 7 + 1; },
    monthname: (a) => { const i = N(a[0]); if (i < 1 || i > 12) throw rt(5, 'Invalid procedure call or argument', 'MonthName memerlukan angka 1–12.'); return (a.length > 1 && coerceBool(a[1]) ? S.MONTHS_SHORT : S.MONTHS)[i - 1]; },
    weekdayname: (a) => { const i = N(a[0]); if (i < 1 || i > 7) throw rt(5, 'Invalid procedure call or argument', 'WeekdayName memerlukan angka 1–7 (1 = Minggu).'); return (a.length > 1 && coerceBool(a[1]) ? S.DAYS[i - 1].slice(0, 3) : S.DAYS[i - 1]); },
    dateadd: (a) => {
      const iv = T(a[0]).toLowerCase(); const n = Math.trunc(N(a[1])); const d = N(a[2]);
      switch (iv) {
        case 'yyyy': return new VBDate(addMonths(d, n * 12));
        case 'q': return new VBDate(addMonths(d, n * 3));
        case 'm': return new VBDate(addMonths(d, n));
        case 'd': case 'y': case 'w': return new VBDate(Math.floor(d) + n);
        case 'ww': return new VBDate(Math.floor(d) + n * 7);
        default: throw rt(5, 'Invalid procedure call or argument', `Interval "${T(a[0])}" belum didukung (simulator hanya menangani tanggal: yyyy, q, m, d, ww).`);
      }
    },
    datediff: (a) => {
      const iv = T(a[0]).toLowerCase(); const d1 = N(a[1]); const d2 = N(a[2]); const y1 = S.serialToYMD(d1); const y2 = S.serialToYMD(d2);
      switch (iv) {
        case 'yyyy': return y2.y - y1.y;
        case 'q': return (y2.y - y1.y) * 4 + (Math.ceil(y2.m / 3) - Math.ceil(y1.m / 3));
        case 'm': return (y2.y - y1.y) * 12 + (y2.m - y1.m);
        case 'd': case 'y': return Math.floor(d2) - Math.floor(d1);
        case 'w': return Math.trunc((Math.floor(d2) - Math.floor(d1)) / 7);
        case 'ww': return Math.floor((Math.floor(d2) - 1) / 7) - Math.floor((Math.floor(d1) - 1) / 7);
        default: throw rt(5, 'Invalid procedure call or argument', `Interval "${T(a[0])}" belum didukung (yyyy, q, m, d, w, ww).`);
      }
    },
    strcomp: (a) => { let x = T(a[0]); let y = T(a[1]); if (a.length > 2 && N(a[2]) === 1) { x = x.toLowerCase(); y = y.toLowerCase(); } return x < y ? -1 : x > y ? 1 : 0; },
    instrrev: (a) => { const s2 = T(a[0]); const f = T(a[1]); return a.length > 2 && a[2] !== undefined && N(a[2]) > 0 ? s2.lastIndexOf(f, N(a[2]) - 1) + 1 : s2.lastIndexOf(f) + 1; },
    exp: (a) => Math.exp(N(a[0])),
    log: (a) => { const x = N(a[0]); if (x <= 0) throw rt(5, 'Invalid procedure call or argument', 'Log hanya untuk bilangan positif.'); return Math.log(x); },
    choose: (a) => { const i = Math.trunc(N(a[0])); return i >= 1 && i < a.length ? a[i] : null; },
    createobject: (a) => { const id = T(a[0]).toLowerCase(); if (id === 'scripting.dictionary') return new VBDict(false); throw rt(429, "ActiveX component can't create object", `Simulator hanya mendukung CreateObject("Scripting.Dictionary"), bukan "${T(a[0])}".`); },
    ubound: (a) => dimOf(a[0], a[1]).hi,
    lbound: (a) => dimOf(a[0], a[1]).lo,
    format: (a) => {
      const v = a[0]; if (a.length < 2 || a[1] === undefined) return T(v);
      let f = T(a[1]); const named = { 'short date': 'dd/mm/yyyy', 'long date': 'dddd, d mmmm yyyy', fixed: '0.00', standard: '#,##0.00', percent: '0.00%' };
      if (named[f.toLowerCase()]) f = named[f.toLowerCase()];
      if (v instanceof VBDate) return S.formatDate(v.serial, f);
      if (typeof v === 'number') return S.formatNumber(v, f);
      if (typeof v === 'string' && S.isDatePattern(f)) { const sr = S.parseDateText(v); if (sr !== null) return S.formatDate(sr, f); }
      return T(v);
    },
  });

  // ============================== API ==============================
  function check(src) { return parse(src); }

  // jalankan satu prosedur pada workbook; mengembalikan hasil atau melempar VBAError
  function run(prog, wb, procName, args, opts) {
    let it;
    try { it = new Interpreter(prog, wb, opts); } catch (e) {
      if (e instanceof VBAError) return { returned: undefined, error: e, messages: [], immediate: [], trace: null, steps: 0 };
      throw e;
    }
    let returned; let error = null;
    try { returned = it.runProc(procName, args); } catch (e) {
      if (e instanceof VBAError) error = e; else if (e instanceof ExitSignal) { /* End */ } else throw e;
    }
    if (error && it.trace) it.trace.push({ line: null, vars: [], writes: it.pendingWrites.splice(0), msgs: it.messages.length, imm: it.immediate.length, error: true });
    if (it.trace) wb.onWrite = null;
    return { returned, error, messages: it.messages, immediate: it.immediate, trace: it.trace, steps: it.steps };
  }

  // Mengevaluasi ekspresi (Watch) atau pernyataan (Immediate) memakai prosedur milik pengguna dan keadaan buku kerja saat itu.
  // opts: { statement: bool, preset: [[nama, nilai]...] }
  function evalSnippet(prog, wb, src, opts) {
    opts = opts || {};
    const text = opts.statement ? `Sub __imm()\n${src}\nEnd Sub` : `Function __w() As Variant\n__w = ${src}\nEnd Function`;
    const fail = (e) => ({ error: e, value: undefined, text: null, messages: [], immediate: [] });
    let extra;
    try { extra = parse(text); } catch (e) { if (e instanceof VBAError) { e.line = null; return fail(e); } throw e; }
    const prog2 = Object.assign({}, prog, { procs: new Map([...prog.procs, ...extra.procs]) });
    let it;
    try { it = new Interpreter(prog2, wb, { preset: opts.preset, maxMs: 500 }); } catch (e) { if (e instanceof VBAError) return fail(e); throw e; }
    try {
      const value = it.runProc(opts.statement ? '__imm' : '__w', []);
      return { error: null, value, text: opts.statement ? null : describeValue(value), messages: it.messages, immediate: it.immediate };
    } catch (e) {
      if (e instanceof VBAError) { e.line = null; return fail(e); }
      if (e instanceof ExitSignal) return { error: null, value: undefined, text: null, messages: it.messages, immediate: it.immediate };
      throw e;
    }
  }

  // Pemeriksaan statis tanpa menjalankan prosedur (sintaks + Option Explicit); mengembalikan VBAError atau null. Dipakai lint langsung di editor.
  function analyze(src) {
    try { const prog = parse(src); new Interpreter(prog, S.Workbook.fromSpec({ sheets: { Sheet1: [] } }), { maxMs: 100 }); return null; } catch (e) { if (e instanceof VBAError) return e; throw e; }
  }

  g.VBAEngine = { parse, check, run, evalSnippet, analyze, describeValue, VBAError, VBArray, VBDate, CONSTS, BUILTIN_NAMES: Object.keys(BUILTIN) };
})(typeof globalThis !== 'undefined' ? globalThis : this);
