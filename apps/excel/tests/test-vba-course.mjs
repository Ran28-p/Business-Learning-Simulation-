// Pengujian otomatis kursus "Belajar VBA Interaktif" (Node.js, tanpa browser):
//   1. Mesin lembar kerja & rumus, 2. interpreter VBA (sintaks, tipe, pesan error),
//   3. semua pelajaran: solusi referensi harus LULUS, kerangka awal TIDAK boleh lulus,
//      contoh materi harus berjalan, dan jawaban "asal cocok" (hardcode) harus ditolak.
// Jalankan: node tests/test-vba-course.mjs
import '../interactive/js/vba-sheet.js';
import '../interactive/js/vba-interpreter.js';
import '../interactive/js/vba-lessons.js';
import './lib/load-vba.mjs';
import '../interactive/js/lessons/level-1.js';
import '../interactive/js/lessons/level-2.js';
import '../interactive/js/lessons/level-3.js';
import '../interactive/js/lessons/level-4.js';
import '../interactive/js/lessons/level-5.js';
import '../interactive/js/vba-grader.js';

const { VBASheet: S, VBAEngine: E, VBALessons: L, VBAGrader: G } = globalThis;
let pass = 0; let fail = 0;
function check(label, actual, expected) {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) pass += 1; else { fail += 1; console.log(`FAIL: ${label}\n  expected: ${JSON.stringify(expected)}\n  actual:   ${JSON.stringify(actual)}`); }
}
const sheet = (rows) => S.Workbook.fromSpec({ sheets: { Data: rows } });
const runSrc = (src, wb, name, args, opts) => E.run(E.parse(src), wb, name, args || [], opts || {});
const errOf = (src, name) => {
  try { const r = runSrc(src, sheet([['a', 1]]), name || 'T'); return r.error ? (r.error.kind === 'syntax' ? { syntax: r.error.message, line: r.error.line } : { n: r.error.number, t: r.error.title, line: r.error.line }) : null; } catch (e) { return { syntax: e.message, line: e.line }; }
};

// ---------- 1. Mesin rumus ----------
{
  const wb = sheet([[1, 2, 3], [4, 5, 6], ['=SUM(A1:C1)', '=A2*2+1', '=IF(B2>5,"besar","kecil")'], ['=AVERAGE(A1:A2)', '=A1/0', '=ROUND(2.5,0)']]);
  const d = wb.sheet('Data');
  check('SUM', d.getValue(3, 1), 6); check('aritmetika', d.getValue(3, 2), 9); check('IF', d.getValue(3, 3), 'kecil');
  check('AVERAGE', d.getValue(4, 1), 2.5); check('div0', d.getValue(4, 2), '#DIV/0!'); check('ROUND Excel 2,5 → 3', d.getValue(4, 3), 3);
  check('shiftFormula', S.shiftFormula('=E2*0.1+$A$1', 2, 1), '=F4*0.1+$A$1');
  check('bankir 2,5', S.bankersRound(2.5, 0), 2); check('bankir 3,5', S.bankersRound(3.5, 0), 4); check('bankir 12,5', S.bankersRound(12.5, 0), 12);
  check('format #,##0.00', S.formatNumber(1234567.5, '#,##0.00'), '1.234.567,50');
  check('format 000', S.formatNumber(7, '000'), '007'); check('format persen', S.formatNumber(0.256, '0.0%'), '25,6%');
}

// ---------- 2. Interpreter ----------
{
  const t = (body, rows) => { const wb = sheet(rows || [['x', 1, 2, 3]]); const r = runSrc(`Option Explicit\nSub T()\n${body}\nEnd Sub`, wb, 'T'); return { r, wb }; };
  const msg = (body, rows) => { const o = t(body, rows); if (o.r.error) return `ERR ${o.r.error.title}: ${o.r.error.message}`; return o.r.messages[0] && o.r.messages[0].text; };
  check('MsgBox + &', msg('MsgBox "a" & 1 + 2'), 'a3');
  check('kutip ganda dalam teks', msg('MsgBox "ia berkata ""hai"""'), 'ia berkata "hai"');
  check('prioritas -2^2', msg('MsgBox -2 ^ 2'), '-4');
  check('Mod dan \\', msg('MsgBox 17 Mod 5 & "," & 17 \\ 5'), '2,3');
  check('Round bankir di VBA', msg('MsgBox Round(2.5) & "," & Round(3.5)'), '2,4');
  check('Do Loop Until + Exit Do', msg('Dim i As Long\nDo\ni = i + 1\nIf i = 4 Then Exit Do\nLoop Until i > 10\nMsgBox i'), '4');
  check('For Step negatif', msg('Dim i As Long, s As String\nFor i = 5 To 1 Step -2\ns = s & i\nNext i\nMsgBox s'), '531');
  check('While Wend', msg('Dim i As Long\nWhile i < 3\ni = i + 1\nWend\nMsgBox i'), '3');
  check('Select Case Is/To', msg('Dim x As Long, s As String\nx = 7\nSelect Case x\nCase Is < 5\ns = "kecil"\nCase 5 To 9\ns = "sedang"\nCase Else\ns = "besar"\nEnd Select\nMsgBox s'), 'sedang');
  check('If satu baris + Else', msg('Dim x As Long\nx = 3\nIf x > 2 Then MsgBox "ya" Else MsgBox "tidak"'), 'ya');
  check('larik & UBound', msg('Dim a(1 To 3) As Long, i As Long\nFor i = 1 To 3\na(i) = i * i\nNext i\nMsgBox a(3) & UBound(a)'), '93');
  check('Split/Join', msg('Dim p As Variant\np = Split("a,b,c", ",")\nMsgBox UBound(p) & Join(p, "-")'), '2a-b-c');
  check('With + Font + Interior', (() => { const { wb } = t('With Range("A1")\n.Font.Bold = True\n.Interior.Color = RGB(255, 0, 0)\nEnd With'); const c = wb.sheet('Data').cell(1, 1); return [c.fmt.bold, c.fmt.fill]; })(), [true, 255]);
  check('Range("A5:B6").Value = 5', (() => { const { wb } = t('Range("A5:B6").Value = 5'); return [wb.sheet('Data').getValue(5, 1), wb.sheet('Data').getValue(6, 2)]; })(), [5, 5]);
  check('Offset/Rows.Count/Count', msg('MsgBox Range("A1").Offset(1, 2).Address & Range("A1:C4").Rows.Count & Range("A1:C4").Count'), '$C$2412');
  check('End(xlUp) data', msg('MsgBox Cells(Rows.Count, 1).End(xlUp).Row', [['h'], ['a'], ['b']]), '3');
  check('End(xlUp) kolom kosong', msg('MsgBox Cells(Rows.Count, 3).End(xlUp).Row', [['h']]), '1');
  check('Debug.Print', t('Debug.Print "x"; 1 + 1').r.immediate, ['x 2']);
  check('Function rekursif', runSrc('Function F(n As Long) As Long\nIf n <= 1 Then\nF = 1\nElse\nF = n * F(n - 1)\nEnd If\nEnd Function', sheet([[1]]), 'F', [5]).returned, 120);
  check('ByRef', runSrc('Sub Tambah(ByRef x As Long)\nx = x + 1\nEnd Sub\nSub T()\nDim a As Long\na = 4\nTambah a\nMsgBox a\nEnd Sub', sheet([[1]]), 'T').messages[0].text, '5');
  check('On Error Resume Next', msg('On Error Resume Next\nDim x As Long\nx = 1 / 0\nMsgBox "lanjut " & Err.Number'), 'lanjut 11');
  check('InputBox dari antrean', runSrc('Sub T()\nDim s As String\ns = InputBox("?")\nMsgBox "hai " & s\nEnd Sub', sheet([[1]]), 'T', [], { inputs: ['Ran'] }).messages[0].text, 'hai Ran');
  check('MsgBox vbYesNo', runSrc('Sub T()\nIf MsgBox("ok?", vbYesNo) = vbYes Then MsgBox "setuju"\nEnd Sub', sheet([[1]]), 'T').messages[1].text, 'setuju');
  check('Like', msg('MsgBox "BRG-001" Like "BRG-###"'), 'True');
  check('WorksheetFunction.CountIf', msg('MsgBox Application.WorksheetFunction.CountIf(Range("A1:A3"), ">1")', [[1], [2], [3]]), '2');
  check('WorksheetFunction.Sum rentang', msg('MsgBox WorksheetFunction.Sum(Range("A1:A3"))', [[1], [2], [3]]), '6');
  check('.Formula relatif', (() => { const { wb } = t('Range("B1:B3").Formula = "=A1*2"', [[1], [2], [3]]); return wb.sheet('Data').getValue(3, 2); })(), 6);
  check('Worksheets + Set', (() => { const wb = S.Workbook.fromSpec({ sheets: { A: [[5]], B: [[0]] } }); runSrc('Sub T()\nDim w As Worksheet\nSet w = Worksheets("A")\nWorksheets("B").Range("A1").Value = w.Cells(1, 1).Value * 2\nEnd Sub', wb, 'T'); return wb.sheet('B').getValue(1, 1); })(), 10);
  check('Const + koma desimal Indonesia', msg('Const PI2 As Double = 6.28\nMsgBox PI2'), '6,28');
  check('Trace menghasilkan langkah', runSrc('Sub T()\nDim i As Long\nFor i = 1 To 2\nNext i\nEnd Sub', sheet([[1]]), 'T', [], { trace: true }).trace.length >= 3, true);
}

// ---------- 2b. Pesan error ----------
{
  check('Option Explicit: variabel tak dideklarasikan', errOf('Option Explicit\nSub T()\nx = 1\nEnd Sub').syntax !== undefined, true);
  check('Option Explicit: baris yang dilaporkan', errOf('Option Explicit\nSub T()\nDim a As Long\nb = 1\nEnd Sub').line, 4);
  check('Overflow Integer', errOf('Sub T()\nDim x As Integer\nx = 40000\nEnd Sub'), { n: 6, t: 'Overflow', line: 3 });
  check('Type mismatch', errOf('Sub T()\nDim x As Long\nx = "abc"\nEnd Sub'), { n: 13, t: 'Type mismatch', line: 3 });
  check('Division by zero', errOf('Sub T()\nDim x As Long\nx = 1 / 0\nEnd Sub'), { n: 11, t: 'Division by zero', line: 3 });
  check('Subscript out of range', errOf('Sub T()\nDim a(1 To 3) As Long\na(4) = 1\nEnd Sub'), { n: 9, t: 'Subscript out of range', line: 3 });
  check('Next tanpa For', errOf('Sub T()\nNext i\nEnd Sub').syntax !== undefined, true);
  check('End Sub hilang', errOf('Sub T()\nMsgBox "a"').syntax !== undefined, true);
  check('kutip lengkung', /lengkung/.test(errOf('Sub T()\nMsgBox “a”\nEnd Sub').syntax), true);
  check('loop tak berujung dihentikan', errOf('Sub T()\nDo While True\nLoop\nEnd Sub').t, 'Batas langkah');
  check('If tanpa Then', errOf('Sub T()\nIf 1 = 1\nEnd If\nEnd Sub').syntax !== undefined, true);
  check('Next tidak cocok', errOf('Sub T()\nDim i As Long\nFor i = 1 To 2\nNext j\nEnd Sub').syntax !== undefined, true);
  check('"abc" > 0 → Type mismatch', errOf('Sub T()\nIf "abc" > 0 Then MsgBox "x"\nEnd Sub').n, 13);
  check('Worksheets tak ada', errOf('Sub T()\nWorksheets("Nope").Range("A1").Value = 1\nEnd Sub').n, 9);
}

// ---------- 3. Semua pelajaran (pemeriksaan kualitas lengkap) ----------
{
  const { checkLessons } = await import('./lib/vba-lesson-checks.mjs');
  const r = await checkLessons();
  r.problems.forEach((m) => console.log('  masalah pelajaran:', m));
  check(`semua ${r.count} pelajaran lolos pemeriksaan kualitas`, r.problems.length, 0);
}
{
  const find = (id) => L.LESSONS.find((l) => l.id === id);
  check('hardcode angka ditolak', G.grade(find('sel-dasar'), 'Sub HitungTotalBarisPertama()\n Range("E2").Value = 375000\nEnd Sub').ok, false);
  check('rumus salah ditolak', G.grade(find('for-total'), 'Sub HitungSemuaTotal()\n Dim b As Long\n For b = 2 To 6\n Cells(b, 5).Value = Cells(b, 3).Value + Cells(b, 4).Value\n Next b\nEnd Sub').stage, 'wrong');
  const stray = G.grade(find('for-total'), find('for-total').solution.replace('Next baris', 'Cells(baris, 1).Value = "x"\n    Next baris'));
  check('menimpa sel lain terdeteksi', stray.checks.some((c) => /Tidak mengubah/.test(c.label)), true);
  const noSelect = find('select-case').solution.replace(/Select Case[\s\S]*End Select/, 'Cells(baris, 7).Value = "Zona 1"');
  check('konsep wajib dicek', G.grade(find('select-case'), noSelect).ok, false);
  const dyn = find('baris-akhir').solution.replace('akhir = Cells(Rows.Count, 1).End(xlUp).Row', 'akhir = 6');
  check('batas baris kaku gagal pada data uji', G.grade(find('baris-akhir'), dyn).ok, false);
}

console.log(`\nVBA course: ${pass} lulus, ${fail} gagal`);
if (fail) process.exit(1);
