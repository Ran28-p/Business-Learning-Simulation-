// Pengambil halaman publik: satu permintaan, batas waktu, tanpa kredensial. fetchFn bisa diganti untuk uji.
export const UA = 'BusinessLearningSimulation-regulasi-monitor/1.0 (+https://github.com/Ran28-p/Business-Learning-Simulation-)';
const MAX_BYTES = 2_000_000;

export async function ambil(url, { fetchFn = globalThis.fetch, timeoutMs = 20000 } = {}) {
  const t0 = Date.now(), ac = new AbortController(), timer = setTimeout(() => ac.abort(), timeoutMs);
  const hasil = { url, status: 0, ok: false, ms: 0, body: '', error: null, waktu: new Date().toISOString() };
  try {
    const res = await fetchFn(url, { signal: ac.signal, redirect: 'follow', headers: { 'user-agent': UA, accept: 'application/json, application/xml, text/html;q=0.9, */*;q=0.5' } });
    hasil.status = res.status; hasil.ok = res.ok;
    if (res.ok) hasil.body = (await res.text()).slice(0, MAX_BYTES); else hasil.error = `HTTP ${res.status}`;
  } catch (e) {
    hasil.error = e.name === 'AbortError' ? `timeout ${timeoutMs / 1000} dtk` : String(e.cause?.code || e.message || e);
  } finally { clearTimeout(timer); hasil.ms = Date.now() - t0; }
  return hasil;
}
