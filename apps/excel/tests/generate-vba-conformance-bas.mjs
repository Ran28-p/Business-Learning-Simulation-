// Membuat golden/KonformansiVBA.bas: modul VBA yang menjalankan semua kasus di Excel asli dan menulis golden/vba-golden.txt.
// Jalankan: node tests/generate-vba-conformance-bas.mjs   (keluaran dikomit; hasilnya deterministik)
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CASES } from './vba-conformance-cases.mjs';

const here = dirname(fileURLToPath(import.meta.url));

export function functionsSource() {
  return CASES.map((c) => `Function K_${c.id}() As Variant\n    On Error GoTo Galat\n    K_${c.id} = ${c.expr}\n    Exit Function\nGalat:\n    K_${c.id} = "ERR " & Err.Number\nEnd Function\n`).join('\n');
}
export function basSource() {
  const lines = CASES.map((c) => `    Print #f, "${c.id}" & vbTab & CStr(K_${c.id}())`).join('\n');
  return `Attribute VB_Name = "KonformansiVBA"\nOption Explicit\n\n' Dibuat otomatis oleh tests/generate-vba-conformance-bas.mjs — jangan diedit manual.\n' Cara pakai: lihat tests/golden/README.md\n\n${functionsSource()}\nSub JalankanKonformansi()\n    Dim f As Integer, p As String\n    p = ThisWorkbook.Path & Application.PathSeparator & "vba-golden.txt"\n    f = FreeFile\n    Open p For Output As #f\n${lines}\n    Close #f\n    MsgBox "Selesai. Berkas hasil: " & p\nEnd Sub\n`;
}
if (process.argv[1] && process.argv[1].endsWith('generate-vba-conformance-bas.mjs')) {
  mkdirSync(join(here, 'golden'), { recursive: true });
  writeFileSync(join(here, 'golden', 'KonformansiVBA.bas'), basSource().replace(/\n/g, '\r\n'), 'utf8');
  console.log(`golden/KonformansiVBA.bas dibuat: ${CASES.length} kasus.`);
}
