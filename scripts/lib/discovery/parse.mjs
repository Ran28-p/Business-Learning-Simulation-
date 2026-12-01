// Parser format standar publik (JSON Feed, RSS, Atom) dan tautan /dok/<slug> di HTML JDIH Kemenkeu.
const ENT = { '&amp;': '&', '&quot;': '"', '&#39;': "'", '&lt;': '<', '&gt;': '>', '&nbsp;': ' ' };
export const bersih = (s) => String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, ' ').replace(/&(?:amp|quot|#39|lt|gt|nbsp);/g, (m) => ENT[m]).replace(/\s+/g, ' ').trim();
const abs = (href, base) => { try { return new URL(href, base).href; } catch { return null; } };

export function parseFeed(body, base) {
  const t = String(body || '').trim();
  const out = [];
  if (t.startsWith('{')) {
    let j; try { j = JSON.parse(t); } catch { return out; }
    for (const i of j.items || []) { const url = abs(i.url || i.external_url, base); if (i.title && url) out.push({ judul: bersih(i.title), url }); }
    return out;
  }
  for (const m of t.matchAll(/<(item|entry)\b[^>]*>([\s\S]*?)<\/\1>/gi)) {
    const blok = m[2];
    const judul = bersih((/<title[^>]*>([\s\S]*?)<\/title>/i.exec(blok) || [])[1]);
    const href = (/<link[^>]*\bhref="([^"]+)"/i.exec(blok) || [])[1] || bersih((/<link[^>]*>([\s\S]*?)<\/link>/i.exec(blok) || [])[1]);
    const url = abs(href, base);
    if (judul && url) out.push({ judul, url });
  }
  return out;
}

export function parseDokLinks(html, base) {
  const seen = new Set(), out = [];
  for (const m of String(html || '').matchAll(/<a\b[^>]*\bhref="([^"#?\s]*\/dok\/[^"#?\s]+)"[^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = abs(m[1], base), judul = bersih(m[2]);
    if (!url || !judul || /\/evaluasi\/?$/.test(url) || seen.has(url)) continue;
    seen.add(url); out.push({ judul, url });
  }
  return out;
}
