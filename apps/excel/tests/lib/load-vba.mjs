// Memuat seluruh skrip simulator VBA ke globalThis (dipakai tes dan guard repo).
import { fileURLToPath, pathToFileURL } from 'node:url';
import { dirname, join } from 'node:path';
import { readdirSync } from 'node:fs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'interactive', 'js');
export async function loadVba() {
  if (globalThis.VBAGrader && globalThis.VBALessons && globalThis.VBALessons.__loaded) return globalThis;
  const load = (file) => import(pathToFileURL(file).href);
  await load(join(root, 'vba-sheet.js'));
  await load(join(root, 'vba-interpreter.js'));
  await load(join(root, 'vba-lessons.js'));
  for (const f of readdirSync(join(root, 'lessons')).filter((x) => /^level-\d+\.js$/.test(x)).sort()) await load(join(root, 'lessons', f));
  await load(join(root, 'lessons', 'latihan-ragam.js'));
  await load(join(root, 'vba-grader.js'));
  for (const f of ['vba-progress.js', 'vba-placement.js', 'vba-packs.js']) await load(join(root, f));
  globalThis.VBALessons.__loaded = true;
  return globalThis;
}
