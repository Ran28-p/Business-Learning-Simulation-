// Sumber bundel CodeMirror 6 untuk editor VBA (lihat README.md di folder ini untuk cara membangun ulang).
// Diekspor sebagai global `CM6VBA` oleh esbuild (--format=iife --global-name=CM6VBA).
import { EditorState, StateField, StateEffect, RangeSet, Compartment, Prec } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, highlightActiveLine, highlightActiveLineGutter, drawSelection, Decoration, GutterMarker, gutter, tooltips } from '@codemirror/view';
import { history, historyKeymap, defaultKeymap, indentMore, indentLess, insertNewlineAndIndent } from '@codemirror/commands';
import { StreamLanguage, syntaxHighlighting, HighlightStyle, indentUnit, indentService, bracketMatching } from '@codemirror/language';
import { autocompletion, completionKeymap, closeBrackets, closeBracketsKeymap, snippetCompletion } from '@codemirror/autocomplete';
import { linter, lintGutter } from '@codemirror/lint';
import { tags as t } from '@lezer/highlight';

const KEYWORDS = 'Sub Function End Dim As If Then Else ElseIf For To Step Next Each In Do While Until Loop Wend Select Case With Exit Const Set Call Option Explicit Private Public ByVal ByRef Optional ReDim Preserve And Or Not Xor Mod Is Like On Error Resume GoTo Static Type Enum ParamArray New Friend'.split(' ');
const ATOMS = 'True False Nothing Empty Null'.split(' ');
const TYPES = 'Long Integer Double Single String Boolean Variant Object Range Worksheet Byte Currency Date Collection Dictionary Decimal'.split(' ');
const BUILTINS = 'MsgBox InputBox Len Left Right Mid UCase LCase Trim LTrim RTrim InStr InStrRev Replace Split Join Array UBound LBound CStr CInt CLng CDbl CSng CBool CDate CCur Val Abs Int Fix Sgn Sqr Round Format IsNumeric IsEmpty IsNull IsDate IsArray IsObject IsError IIf Choose Chr Asc Space String StrReverse StrComp DateSerial DateValue DateAdd DateDiff Year Month Day Weekday MonthName WeekdayName RGB Exp Log CreateObject'.split(' ');
const OBJECTS = 'Range Cells Rows Columns Worksheets Sheets ActiveSheet ThisWorkbook ActiveWorkbook Application WorksheetFunction Debug Err'.split(' ');
const CONSTS = 'vbCrLf vbNewLine vbTab vbCr vbLf vbNullString vbOK vbCancel vbYes vbNo vbOKOnly vbOKCancel vbYesNo vbYesNoCancel vbInformation vbExclamation vbCritical vbQuestion vbBlack vbRed vbGreen vbBlue vbYellow vbWhite xlUp xlDown xlToLeft xlToRight xlWhole xlPart xlAscending xlDescending xlYes xlNo xlPasteValues vbSunday vbMonday vbBinaryCompare vbTextCompare vbObjectError'.split(' ');
const NO_RECASE = new Set(['text', 'base', 'compare', 'error', 'type', 'string', 'date', 'object', 'range', 'format', 'day', 'month', 'year', 'left', 'right', 'mid', 'space', 'val', 'abs', 'int', 'fix', 'log', 'exp', 'array', 'join', 'split', 'replace', 'trim', 'round', 'choose', 'asc', 'chr', 'sub', 'in', 'is', 'on', 'to', 'as', 'or', 'and', 'not', 'xor', 'mod', 'new', 'each', 'step', 'with', 'case', 'set', 'call', 'end', 'next', 'loop', 'do', 'if', 'then', 'else', 'for', 'while', 'until', 'select', 'dim', 'const', 'exit', 'option', 'private', 'public', 'function', 'long', 'double', 'single', 'integer', 'boolean', 'variant', 'byte', 'currency', 'decimal', 'collection', 'dictionary', 'worksheet', 'static', 'enum', 'resume', 'goto', 'true', 'false', 'nothing', 'empty', 'null', 'like', 'explicit', 'preserve', 'redim', 'optional', 'byval', 'byref', 'paramarray', 'friend', 'wend', 'elseif']);
// Kapitalisasi otomatis hanya untuk kata kunci/tipe/fungsi yang "aman": sisanya dibiarkan agar tidak mengubah nama variabel pelajar.
const CANON = new Map();
for (const w of [...KEYWORDS, ...ATOMS, ...TYPES, ...BUILTINS, ...OBJECTS, ...CONSTS]) CANON.set(w.toLowerCase(), w);
for (const w of ['text', 'base', 'compare']) CANON.delete(w);
void NO_RECASE;
const KW_SET = new Set(KEYWORDS.map((w) => w.toLowerCase()));
const ATOM_SET = new Set(ATOMS.map((w) => w.toLowerCase()));
const TYPE_SET = new Set(TYPES.map((w) => w.toLowerCase()));
const BUILTIN_SET = new Set([...BUILTINS, ...OBJECTS, ...CONSTS].map((w) => w.toLowerCase()));

const vbaLang = StreamLanguage.define({
  name: 'vba',
  token(stream) {
    if (stream.eatSpace()) return null;
    if (stream.match(/^'.*/)) return 'comment';
    if (stream.match(/^"(?:[^"]|"")*"?/)) return 'string';
    if (stream.match(/^(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[#!@%]?/)) return 'number';
    if (stream.match(/^[A-Za-z_][A-Za-z0-9_]*\$?/)) {
      const w = stream.current().toLowerCase().replace('$', '');
      if (ATOM_SET.has(w)) return 'atom';
      if (KW_SET.has(w)) return 'keyword';
      if (TYPE_SET.has(w)) return 'typeName';
      if (BUILTIN_SET.has(w)) return 'builtin';
      return 'variableName';
    }
    if (stream.match(/^(?::=|<>|<=|>=|[-+*/\\^&=<>])/)) return 'operator';
    stream.next();
    return null;
  },
  languageData: { commentTokens: { line: "'" }, closeBrackets: { brackets: ['(', '"'] } },
});

const highlight = HighlightStyle.define([
  { tag: t.keyword, color: 'var(--xl-syn-kw)', fontWeight: '700' },
  { tag: t.atom, color: 'var(--xl-syn-kw)' },
  { tag: t.typeName, color: 'var(--xl-syn-ty)' },
  { tag: t.string, color: 'var(--xl-syn-str)' },
  { tag: t.comment, color: 'var(--xl-syn-com)', fontStyle: 'italic' },
  { tag: t.number, color: 'var(--xl-syn-num)' },
  { tag: t.standard(t.variableName), color: 'var(--xl-syn-fn)' },
  { tag: t.operator, color: 'var(--xl-code-fg)' },
]);

// ---- indentasi bertingkat (algoritma yang sama dengan tombol "Rapikan") ----
function blockDepths(texts) {
  let depth = 0; const before = []; const after = [];
  for (const raw of texts) {
    const l = raw.trim().toLowerCase().replace(/'.*$/, '').trim();
    let pre = 0;
    if (!l) { before.push(depth); after.push(depth); continue; }
    if (/^end\s+select\b/.test(l)) depth -= 2;
    else if (/^(end\s+(if|sub|function|with|type|enum)\b|next\b|loop\b|wend\b)/.test(l)) depth -= 1;
    else if (/^(else\b|elseif\b|case\b)/.test(l)) pre = -1;
    if (depth < 0) depth = 0;
    before.push(Math.max(0, depth + pre));
    if (/^(public\s+|private\s+|friend\s+|static\s+)?(sub|function)\b/.test(l)) depth += 1;
    else if (/^(public\s+|private\s+)?(type|enum)\s+\w+$/.test(l)) depth += 1;
    else if (/^if\b.*\bthen$/.test(l)) depth += 1;
    else if (/^(for|do|while|with)\b/.test(l)) depth += 1;
    else if (/^select\s+case\b/.test(l)) depth += 2;
    after.push(depth);
  }
  return { before, after };
}
function formatText(code) {
  const lines = code.split('\n'); const { before } = blockDepths(lines);
  return lines.map((ln, i) => (ln.trim() ? '    '.repeat(before[i]) + ln.trim() : '')).join('\n');
}
function indentFor(state, lineNumber) {
  const texts = []; for (let i = 1; i <= lineNumber; i++) texts.push(state.doc.line(i).text);
  return blockDepths(texts).before[lineNumber - 1] * 4;
}

// ---- pelengkapan otomatis ----
const MEMBERS = [
  ['Value', 'nilai sel'], ['Value2', 'nilai mentah sel'], ['Formula', 'rumus sel'], ['Text', 'teks yang tampil'], ['Row', 'nomor baris'], ['Column', 'nomor kolom'],
  ['Count', 'jumlah item'], ['Address', 'alamat sel'], ['Offset', 'geser rentang'], ['Resize', 'ubah ukuran rentang'], ['End', 'ujung data (xlUp/xlDown…)'],
  ['Rows', 'baris'], ['Columns', 'kolom'], ['Cells', 'sel di dalam rentang'], ['Font', 'font (Bold, Italic, Color)'], ['Interior', 'isian (Color)'],
  ['NumberFormat', 'format angka/tanggal'], ['Clear', 'hapus isi+format'], ['ClearContents', 'hapus isi'], ['Sort', 'urutkan'], ['Find', 'cari nilai'],
  ['Copy', 'salin'], ['PasteSpecial', 'tempel'], ['CurrentRegion', 'blok data sekitar'], ['Delete', 'hapus'], ['Insert', 'sisipkan'], ['EntireRow', 'seluruh baris'],
  ['EntireColumn', 'seluruh kolom'], ['Bold', 'tebal (Font)'], ['Italic', 'miring (Font)'], ['Color', 'warna'], ['Name', 'nama'], ['Add', 'tambah'],
  ['Item', 'ambil item'], ['Exists', 'cek kunci ada'], ['Keys', 'daftar kunci'], ['Items', 'daftar nilai'], ['Remove', 'hapus item'], ['RemoveAll', 'kosongkan'],
  ['UsedRange', 'area terpakai'], ['Activate', 'aktifkan lembar'], ['Number', 'nomor galat (Err)'], ['Description', 'deskripsi galat (Err)'], ['Raise', 'picu galat (Err)'],
  ['Print', 'tulis ke Immediate (Debug)'], ['Sum', 'WorksheetFunction.Sum'], ['Average', 'WorksheetFunction.Average'], ['Max', 'WorksheetFunction.Max'], ['Min', 'WorksheetFunction.Min'],
  ['CountIf', 'WorksheetFunction.CountIf'], ['SumIf', 'WorksheetFunction.SumIf'], ['VLookup', 'WorksheetFunction.VLookup'], ['WorksheetFunction', 'fungsi lembar kerja'],
].map(([label, detail]) => ({ label, detail, type: 'property' }));
const SNIPPETS = [
  snippetCompletion('Sub ${Nama}()\n    ${}\nEnd Sub', { label: 'Sub', detail: 'prosedur', type: 'text' }),
  snippetCompletion('Function ${Nama}(${x} As Double) As Double\n    ${Nama} = ${}\nEnd Function', { label: 'Function', detail: 'fungsi', type: 'text' }),
  snippetCompletion('For ${baris} = ${2} To ${akhir}\n    ${}\nNext ${baris}', { label: 'For', detail: 'perulangan For…Next', type: 'text' }),
  snippetCompletion('For Each ${sel} In ${Range("A2:A10")}\n    ${}\nNext ${sel}', { label: 'ForEach', detail: 'For Each…Next', type: 'text' }),
  snippetCompletion('If ${kondisi} Then\n    ${}\nEnd If', { label: 'If', detail: 'If…Then…End If', type: 'text' }),
  snippetCompletion('If ${kondisi} Then\n    ${}\nElse\n    \nEnd If', { label: 'IfElse', detail: 'If…Else', type: 'text' }),
  snippetCompletion('Select Case ${ekspresi}\n    Case ${nilai}\n        ${}\n    Case Else\n        \nEnd Select', { label: 'SelectCase', detail: 'Select Case', type: 'text' }),
  snippetCompletion('Do While ${kondisi}\n    ${}\nLoop', { label: 'DoWhile', detail: 'Do While…Loop', type: 'text' }),
  snippetCompletion('With ${Range("A1")}\n    ${}\nEnd With', { label: 'With', detail: 'With…End With', type: 'text' }),
  snippetCompletion('akhir = Cells(Rows.Count, ${1}).End(xlUp).Row', { label: 'BarisAkhir', detail: 'baris terakhir kolom', type: 'text' }),
  snippetCompletion('On Error GoTo Galat\n${}\nExit Sub\nGalat:\n    MsgBox "Galat " & Err.Number & ": " & Err.Description', { label: 'PenangananGalat', detail: 'On Error GoTo', type: 'text' }),
];
const STATIC_OPTIONS = [
  ...KEYWORDS.map((label) => ({ label, type: 'keyword', boost: -1 })), ...ATOMS.map((label) => ({ label, type: 'keyword', boost: -1 })),
  ...TYPES.map((label) => ({ label, type: 'type' })), ...BUILTINS.map((label) => ({ label, type: 'function' })),
  ...OBJECTS.map((label) => ({ label, type: 'class' })), ...CONSTS.map((label) => ({ label, type: 'constant', boost: -2 })),
];
const inStringOrComment = (before) => { const t2 = before.replace(/"(?:[^"]|"")*"/g, '""'); return /'/.test(t2) || ((t2.match(/"/g) || []).length % 2 === 1); };
function collectIdents(doc) {
  const out = new Map();
  for (const m of doc.matchAll(/\b(?:Dim|Const|Static|ReDim)\s+([^'\n]+)/gi)) for (const part of m[1].split(',')) { const n = /^\s*([A-Za-z_]\w*)/.exec(part); if (n) out.set(n[1], 'variable'); }
  for (const m of doc.matchAll(/\b(?:Sub|Function)\s+([A-Za-z_]\w*)/gi)) out.set(m[1], 'function');
  return [...out].map(([label, type]) => ({ label, type, boost: 2 }));
}
function vbaSource(ctx) {
  const line = ctx.state.doc.lineAt(ctx.pos); const before = line.text.slice(0, ctx.pos - line.from);
  if (inStringOrComment(before)) return null;
  const dot = ctx.matchBefore(/\.[A-Za-z_]*$/);
  if (dot) return { from: dot.from + 1, options: MEMBERS, validFor: /^[A-Za-z_]*$/ };
  const w = ctx.matchBefore(/[A-Za-z_][A-Za-z0-9_]*/);
  if (!w && !ctx.explicit) return null;
  if (w && w.to - w.from < 2 && !ctx.explicit) return null;
  return { from: w ? w.from : ctx.pos, options: [...SNIPPETS, ...collectIdents(ctx.state.doc.toString()), ...STATIC_OPTIONS], validFor: /^[A-Za-z_][A-Za-z0-9_]*$/ };
}

// ---- dekorasi baris (langkah/galat) & breakpoint ----
const setMark = StateEffect.define();
const markField = StateField.define({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);
    for (const e of tr.effects) if (e.is(setMark)) {
      const { line, kind } = e.value;
      if (!line || line < 1 || line > tr.state.doc.lines || !kind) deco = Decoration.none;
      else deco = Decoration.set([Decoration.line({ class: `cm-vba-${kind}` }).range(tr.state.doc.line(line).from)]);
    }
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});
class BpMarker extends GutterMarker {
  toDOM() { const el = document.createElement('span'); el.className = 'cm-bp-dot'; el.textContent = '●'; return el; }
}
const bpMarker = new BpMarker();
const bpToggle = StateEffect.define({ map: (v, m) => ({ pos: m.mapPos(v.pos), on: v.on }) });
const bpReplace = StateEffect.define();
const bpField = StateField.define({
  create: () => RangeSet.empty,
  update(set, tr) {
    set = set.map(tr.changes);
    for (const e of tr.effects) {
      if (e.is(bpToggle)) set = e.value.on ? set.update({ add: [bpMarker.range(e.value.pos)] }) : set.update({ filter: (from) => from !== e.value.pos });
      if (e.is(bpReplace)) set = RangeSet.of(e.value.filter((ln) => ln >= 1 && ln <= tr.state.doc.lines).map((ln) => bpMarker.range(tr.state.doc.line(ln).from)), true);
    }
    return set;
  },
});
function bpLines(state) { const out = []; const it = state.field(bpField).iter(); while (it.value) { out.push(state.doc.lineAt(it.from).number); it.next(); } return [...new Set(out)]; }

const darkTheme = EditorView.theme({
  '&': { height: '100%', backgroundColor: 'var(--xl-code-bg)', color: 'var(--xl-code-fg)', fontSize: '13px' },
  '&.cm-focused': { outline: 'none' },
  '.cm-scroller': { fontFamily: 'var(--font-mono, ui-monospace, Consolas, monospace)', lineHeight: '20px', overflow: 'auto' },
  '.cm-content': { caretColor: 'var(--xl-white)', padding: '12px 0' },
  '.cm-line': { padding: '0 12px' },
  '.cm-gutters': { backgroundColor: 'var(--xl-gutter-bg)', color: 'var(--xl-gutter-fg)', borderRight: '1px solid var(--xl-gutter-line)' },
  '.cm-lineNumbers .cm-gutterElement': { padding: '0 8px 0 6px', minWidth: '30px' },
  '.cm-activeLine': { backgroundColor: 'var(--xl-active-line)' },
  '.cm-activeLineGutter': { backgroundColor: 'var(--xl-active-line)', color: 'var(--xl-code-fg)' },
  '&.cm-focused .cm-selectionBackground, .cm-selectionBackground, ::selection': { backgroundColor: 'var(--xl-selection)' },
  '.cm-cursor': { borderLeftColor: 'var(--xl-white)' },
  '.cm-vba-step': { backgroundColor: 'var(--xl-line-step)', boxShadow: 'inset 3px 0 0 var(--xl-yellow)' },
  '.cm-vba-error': { backgroundColor: 'var(--xl-line-error)', boxShadow: 'inset 3px 0 0 var(--xl-red)' },
  '.cm-breakpoint-gutter': { width: '16px', cursor: 'pointer' },
  '.cm-breakpoint-gutter .cm-gutterElement': { color: 'var(--xl-red)', textAlign: 'center', lineHeight: '20px' },
  '.cm-bp-dot': { fontSize: '12px' },
  '.cm-tooltip': { backgroundColor: 'var(--xl-tooltip-bg)', color: 'var(--xl-code-fg)', border: '1px solid var(--xl-gutter-line)', borderRadius: '6px' },
  '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: 'var(--xl-selection)', color: 'var(--xl-code-fg)' },
  '.cm-completionDetail': { color: 'var(--xl-gutter-fg)', fontStyle: 'normal', marginLeft: '8px' },
  '.cm-diagnostic': { color: 'var(--xl-code-fg)' },
  '.cm-lintRange-error': { backgroundImage: 'none', textDecoration: 'underline wavy var(--xl-red)' },
  '.cm-lintRange-warning': { backgroundImage: 'none', textDecoration: 'underline wavy var(--xl-yellow)' },
  '.cm-matchingBracket': { backgroundColor: 'var(--xl-selection)', outline: 'none' },
}, { dark: true });

function create(parent, opts) {
  opts = opts || {};
  let tabTrap = true;
  const roComp = new Compartment();
  const onChange = opts.onChange || (() => {});
  const extensions = [
    lineNumbers(), highlightActiveLineGutter(), highlightActiveLine(), drawSelection(), history(), bracketMatching(), closeBrackets(),
    EditorState.tabSize.of(4), indentUnit.of('    '), vbaLang, syntaxHighlighting(highlight), darkTheme,
    indentService.of((ctx, pos) => indentFor(ctx.state, ctx.state.doc.lineAt(pos).number)),
    markField, bpField,
    gutter({
      class: 'cm-breakpoint-gutter', markers: (v) => v.state.field(bpField), initialSpacer: () => bpMarker,
      domEventHandlers: {
        mousedown(view, line) {
          let has = false; view.state.field(bpField).between(line.from, line.from, () => { has = true; });
          view.dispatch({ effects: bpToggle.of({ pos: line.from, on: !has }) });
          if (opts.onBreakpoints) opts.onBreakpoints(bpLines(view.state));
          return true;
        },
      },
    }),
    tooltips({ parent: opts.tooltipParent || document.body }),
    autocompletion({ override: [vbaSource], icons: true, maxRenderedOptions: 40 }),
    opts.lint ? [linter((view) => {
      const out = []; const doc = view.state.doc;
      for (const d of opts.lint(doc.toString()) || []) {
        const ln = Math.min(Math.max(d.line || 1, 1), doc.lines); const l = doc.line(ln);
        out.push({ from: l.from, to: Math.max(l.to, l.from + 1 > doc.length ? l.from : l.from + 1), message: d.message, severity: d.severity || 'error' });
      }
      return out;
    }, { delay: 450 }), lintGutter()] : [],
    EditorView.inputHandler.of((view, from, to, text) => {
      if (from !== to || !/^[ (,.]$/.test(text)) return false;
      const line = view.state.doc.lineAt(from); const before = line.text.slice(0, from - line.from);
      const m = /([A-Za-z_][A-Za-z0-9_]*)$/.exec(before); if (!m) return false;
      const word = m[1]; const canon = CANON.get(word.toLowerCase());
      if (!canon || canon === word) return false;
      const prefix = before.slice(0, before.length - word.length);
      if (inStringOrComment(prefix) || /\.$/.test(prefix)) return false;
      view.dispatch({ changes: [{ from: from - word.length, to: from, insert: canon }, { from, to, insert: text }], selection: { anchor: from + text.length }, userEvent: 'input.type' });
      return true;
    }),
    EditorView.domEventHandlers({
      keydown(e) { if (e.key !== 'Escape' && e.key !== 'Tab') tabTrap = true; return false; },
      blur() { tabTrap = true; return false; },
    }),
    EditorView.contentAttributes.of({ 'aria-label': opts.label || 'Kode makro VBA', spellcheck: 'false', autocapitalize: 'off', autocorrect: 'off', ...(opts.describedBy ? { 'aria-describedby': opts.describedBy } : {}) }),
    Prec.highest(keymap.of([
      { key: 'F5', run: () => { if (opts.onRun) opts.onRun(); return true; }, preventDefault: true },
      { key: 'Mod-Enter', run: () => { if (opts.onRun) opts.onRun(); return true; } },
      { key: 'Escape', run: () => { tabTrap = false; return false; } },
      { key: 'Tab', run: (v) => (tabTrap ? indentMore(v) : false) },
      { key: 'Shift-Tab', run: (v) => (tabTrap ? indentLess(v) : false) },
      {
        key: 'Enter', run: (view) => {
          const sel = view.state.selection.main;
          if (view.state.selection.ranges.length === 1 && sel.empty) {
            const line = view.state.doc.lineAt(sel.head); const cur = /^ */.exec(line.text)[0].length; const want = indentFor(view.state, line.number);
            if (line.text.trim() && cur !== want) view.dispatch({ changes: { from: line.from, to: line.from + cur, insert: ' '.repeat(want) } });
          }
          return insertNewlineAndIndent(view);
        },
      },
    ])),
    keymap.of([...closeBracketsKeymap, ...completionKeymap, ...historyKeymap, ...defaultKeymap]),
    roComp.of([EditorState.readOnly.of(false), EditorView.editable.of(true)]),
    EditorView.updateListener.of((u) => { if (u.docChanged) onChange(u.state.doc.toString()); }),
  ];
  const view = new EditorView({ state: EditorState.create({ doc: opts.doc || '', extensions }), parent });
  const api = {
    view,
    getValue: () => view.state.doc.toString(),
    setValue(text) { view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: text }, effects: [setMark.of({ line: 0 })] }); },
    focus: () => view.focus(),
    setReadOnly(b) { view.dispatch({ effects: roComp.reconfigure([EditorState.readOnly.of(!!b), EditorView.editable.of(!b)]) }); },
    markLine(line, kind) {
      view.dispatch({ effects: [setMark.of({ line, kind })] });
      if (line && line >= 1 && line <= view.state.doc.lines) view.dispatch({ effects: EditorView.scrollIntoView(view.state.doc.line(line).from, { y: 'center' }) });
    },
    getBreakpoints: () => bpLines(view.state),
    setBreakpoints(lines) { view.dispatch({ effects: bpReplace.of(lines) }); },
    insert(text) { view.dispatch(view.state.replaceSelection(text)); view.focus(); },
    indent() { indentMore(view); view.focus(); },
    outdent() { indentLess(view); view.focus(); },
    format() { const next = formatText(view.state.doc.toString()); if (next !== view.state.doc.toString()) view.dispatch({ changes: { from: 0, to: view.state.doc.length, insert: next } }); },
    destroy() { view.destroy(); },
  };
  return api;
}

export { create, formatText, blockDepths };
export const version = 'cm6-vba-1';
