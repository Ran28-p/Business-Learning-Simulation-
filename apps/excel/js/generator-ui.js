/**
 * generator-ui.js
 * ---------------------------------------------------------------------------
 * Menghubungkan panel "Generator Workbook (.xlsx)" di index.html ke 2 engine
 * terpisah:
 *   - Dataset Generator (js/dataset-generator.js, EXERCISE_MATERI_GENERATORS)
 *   - Exercise Generator (js/exercise-generator.js + js/export/exercise-workbook-writer.js)
 *
 * File ini HANYA mengurus UI (baca pilihan dropdown, panggil engine, picu
 * download .xlsx) — tidak mengandung logika dataset/soal/formula apa pun,
 * supaya kedua engine tetap 100% independen dari UI (bisa diuji dari Node
 * tanpa browser, lihat tests/test-exercise-generator.mjs).
 * ---------------------------------------------------------------------------
 */
import { EXERCISE_MATERI_GENERATORS } from './dataset-generator.js';
import { buildExerciseSpec } from './exercise-generator.js';

function downloadBuffer(buffer, fileName) {
  const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

let excelJsLoad = null;

function loadExcelJS() {
  if (window.ExcelJS) return Promise.resolve();
  if (excelJsLoad) return excelJsLoad;

  excelJsLoad = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = './vendor/exceljs/exceljs.min.js';
    script.async = false;
    script.onload = () => {
      if (!window.ExcelJS) {
        excelJsLoad = null;
        reject(new Error('ExcelJS gagal dimuat.'));
        return;
      }
      resolve();
    };
    script.onerror = () => {
      script.remove();
      excelJsLoad = null;
      reject(new Error('ExcelJS gagal dimuat. Hubungkan internet jika pustaka belum pernah diunduh, lalu coba lagi.'));
    };
    document.head.appendChild(script);
  });
  return excelJsLoad;
}

async function requireWriter() {
  if (typeof window.ExerciseWorkbookExport === 'undefined') {
    throw new Error('Modul export workbook belum siap.');
  }
  await loadExcelJS();
  return window.ExerciseWorkbookExport;
}

async function onGenerateDataset() {
  const materi = document.getElementById('egMateri').value;
  const entry = EXERCISE_MATERI_GENERATORS[materi];
  if (!entry) return;

  const btn = document.getElementById('btnGenerateDatasetXlsx');
  btn.disabled = true;
  try {
    const writer = await requireWriter();
    const dataset = entry.generate({ count: 30 });
    const buffer = await writer.renderDatasetOnlyWorkbook(dataset, entry.label);
    downloadBuffer(buffer, `dataset-${materi}.xlsx`);
  } catch (err) {
    console.error(err);
    BLSDialog.alert('Gagal membuat dataset: ' + (err?.message || 'kesalahan tidak diketahui'));
  } finally {
    btn.disabled = false;
  }
}

async function onGenerateExercise() {
  const level = document.getElementById('egLevel').value;
  const materi = document.getElementById('egMateri').value;

  const btn = document.getElementById('btnGenerateExerciseXlsx');
  btn.disabled = true;
  try {
    const writer = await requireWriter();
    const spec = buildExerciseSpec({ materi, level, rowCount: 15 });
    const buffer = await writer.renderExerciseWorkbook(spec);
    downloadBuffer(buffer, `latihan-excel-${level}-${materi}.xlsx`);
  } catch (err) {
    console.error(err);
    BLSDialog.alert('Gagal membuat workbook latihan: ' + (err?.message || 'kesalahan tidak diketahui'));
  } finally {
    btn.disabled = false;
  }
}

document.getElementById('btnGenerateDatasetXlsx')?.addEventListener('click', onGenerateDataset);
document.getElementById('btnGenerateExerciseXlsx')?.addEventListener('click', onGenerateExercise);
