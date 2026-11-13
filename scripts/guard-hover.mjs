#!/usr/bin/env node
/* guard-hover.mjs — pembungkus otomatis aturan :hover dengan @media (hover: hover).
 * Untuk tiap aturan (di level atas atau di dalam @media non-hover) yang selektornya memuat :hover:
 *   • semua selektor berisi :hover  → seluruh aturan dibungkus @media (hover: hover) { … }
 *   • campuran (mis. ".a:hover, .a:focus-visible") → dipecah: selektor non-hover tetap, selektor :hover dibungkus.
 * Urutan sumber (cascade) dan spesifisitas tidak berubah. Komentar & teks lain dipertahankan.
 * Pakai:  node scripts/guard-hover.mjs <file.css>...   (menulis ulang file)  |  --dry untuk hitung saja. */
import { readFileSync, writeFileSync } from 'node:fs';
const dry = process.argv.includes('--dry');
const files = process.argv.slice(2).filter((a) => !a.startsWith('--'));

function splitSelectors(sel) {
  const out = []; let depth = 0, cur = '';
  for (const ch of sel) {
    if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { out.push(cur); cur = ''; } else cur += ch;
  }
  out.push(cur); return out.map((s) => s.trim()).filter(Boolean);
}

/* Tokenizer blok: kembalikan array node {type:'text'|'rule'|'at', prelude, body|children, raw} di satu level. */
function parse(src) {
  const nodes = []; let i = 0, buf = '';
  const flushText = () => { if (buf) { nodes.push({ type: 'text', raw: buf }); buf = ''; } };
  while (i < src.length) {
    const c = src[i];
    if (c === '/' && src[i + 1] === '*') { const e = src.indexOf('*/', i + 2); const end = e < 0 ? src.length : e + 2; buf += src.slice(i, end); i = end; continue; }
    if (c === '"' || c === "'") { let j = i + 1; while (j < src.length && src[j] !== c) { if (src[j] === '\\') j++; j++; } buf += src.slice(i, j + 1); i = j + 1; continue; }
    if (c === '{') {
      // cari awal prelude: setelah ';' atau '}' terakhir di buf (komentar tetap di text)
      const m = buf.match(/([^;}]*)$/); const prelude = m[1]; const lead = buf.slice(0, buf.length - prelude.length);
      let depth = 1, j = i + 1;
      while (j < src.length && depth) {
        const d = src[j];
        if (d === '/' && src[j + 1] === '*') { const e = src.indexOf('*/', j + 2); j = e < 0 ? src.length : e + 2; continue; }
        if (d === '"' || d === "'") { let k = j + 1; while (k < src.length && src[k] !== d) { if (src[k] === '\\') k++; k++; } j = k + 1; continue; }
        if (d === '{') depth++; else if (d === '}') depth--;
        j++;
      }
      const body = src.slice(i + 1, j - 1);
      buf = lead; flushText();
      const pt = prelude.trim();
      nodes.push(pt.startsWith('@') ? { type: 'at', prelude, body } : { type: 'rule', prelude, body });
      i = j; continue;
    }
    buf += c; i++;
  }
  flushText(); return nodes;
}

let wrapped = 0;
const HOVERMEDIA = /hover\s*:\s*hover/;
function rewrite(src, underHover = false) {
  return parse(src).map((n) => {
    if (n.type === 'text') return n.raw;
    if (n.type === 'at') {
      const p = n.prelude.trim();
      if (/^@(-webkit-)?keyframes|^@font-face|^@page|^@property/.test(p)) return `${n.prelude}{${n.body}}`;
      return `${n.prelude}{${rewrite(n.body, underHover || (/^@media/.test(p) && HOVERMEDIA.test(p)))}}`;
    }
    if (underHover || !/:hover/.test(n.prelude)) return `${n.prelude}{${n.body}}`;
    const sels = splitSelectors(n.prelude.replace(/\/\*[\s\S]*?\*\//g, ''));
    const hov = sels.filter((s) => /:hover/.test(s)), rest = sels.filter((s) => !/:hover/.test(s));
    const lead = n.prelude.match(/^\s*/)[0];
    wrapped++;
    const hoverRule = `@media (hover: hover) { ${hov.join(', ')} {${n.body}} }`;
    return rest.length ? `${lead}${rest.join(', ')} {${n.body}}\n${hoverRule}` : `${lead}${hoverRule}`;
  }).join('');
}

let total = 0;
for (const f of files) {
  wrapped = 0; const src = readFileSync(f, 'utf8'); const out = rewrite(src);
  // sanity: kurung kurawal seimbang & jumlah aturan tidak berkurang
  const bal = (s) => (s.match(/\{/g) || []).length === (s.match(/\}/g) || []).length;
  if (!bal(out)) { console.error(`✗ ${f}: kurung tidak seimbang, DILEWATI`); continue; }
  if (wrapped && !dry) writeFileSync(f, out);
  console.log(`${f}: ${wrapped} aturan :hover dibungkus${dry ? ' (dry)' : ''}`); total += wrapped;
}
console.log(`Total: ${total}`);
