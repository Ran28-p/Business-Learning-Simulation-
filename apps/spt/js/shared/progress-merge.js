/* ==============================================================================
   Progress merge — gabungkan progres SPT dari dua sumber (perangkat vs cloud)
   tanpa ada yang hilang, dan batasi ukuran riwayat.

   SEBELUMNYA onAuthStateChanged memilih SATU salinan utuh berdasarkan updatedAt
   (jam perangkat). Salinan yang kalah terbuang: percobaan & XP dari perangkat
   offline hilang diam-diam, dan perangkat dengan jam maju selalu menang.
   Sekarang: XP = yang tertinggi, riwayat digabung tanpa duplikat persis,
   updatedAt = yang terbesar, level dihitung ulang dari XP gabungan.

   Juga memuat pushHistory(): riwayat dibatasi MAX_HISTORY entri terbaru, supaya
   tidak pernah menembus batas indeks 4 digit di database.rules.json (10.000).

   WAJIB: <script> file ini dimuat sebelum js/app-main.js.
   ============================================================================== */
(function (global) {
  const MAX_HISTORY = 500;      // entri terbaru yang disimpan (rules menolak indeks > 9999)
  const XP_PER_LEVEL = 200;     // harus sama dengan updateProfileUI() di app-main.js

  const levelFromXp = (xp) => Math.floor((Number(xp) || 0) / XP_PER_LEVEL) + 1;
  const num = (v) => (typeof v === 'number' && isFinite(v) ? v : 0);
  const keyOf = (e) => JSON.stringify([e && e.date, e && e.module, e && e.mode, e && e.score]);

  function capHistory(list, max) {
    const limit = max || MAX_HISTORY;
    return list.length > limit ? list.slice(list.length - limit) : list;
  }

  /** Tambah satu entri ke user.history lalu pangkas ke MAX_HISTORY entri terbaru. */
  function pushHistory(user, entry) {
    if (!Array.isArray(user.history)) user.history = [];
    user.history.push(entry);
    user.history = capHistory(user.history);
    return user.history;
  }

  /**
   * Gabung riwayat sebagai multiset: entri yang sama persis di dua sisi dihitung SATU,
   * tetapi dua percobaan kembar yang memang terjadi di satu perangkat tetap dua.
   * Urutan: riwayat lokal dulu, lalu entri milik cloud yang belum ada di lokal.
   */
  function mergeHistory(a, b) {
    const A = Array.isArray(a) ? a : [], B = Array.isArray(b) ? b : [];
    const count = (list) => list.reduce((m, e) => m.set(keyOf(e), (m.get(keyOf(e)) || 0) + 1), new Map());
    const ca = count(A), cb = count(B);
    const used = new Map(), out = [];
    A.concat(B).forEach((e) => {
      const k = keyOf(e);
      const allowed = Math.max(ca.get(k) || 0, cb.get(k) || 0);
      const n = used.get(k) || 0;
      if (n < allowed) { used.set(k, n + 1); out.push(e); }
    });
    return capHistory(out);
  }

  /** Gabungkan dua rekaman user SPT ({xp, level, history, email, displayName, updatedAt}). */
  function mergeUser(local, remote) {
    const L = local || {}, R = remote || {};
    const newer = num(R.updatedAt) > num(L.updatedAt) ? R : L;
    const older = newer === R ? L : R;
    const xp = Math.max(num(L.xp), num(R.xp));
    return {
      xp: xp,
      level: levelFromXp(xp),
      history: mergeHistory(L.history, R.history),
      email: newer.email || older.email || '',
      displayName: newer.displayName || older.displayName || '',
      updatedAt: Math.max(num(L.updatedAt), num(R.updatedAt))
    };
  }

  global.SptProgress = { MAX_HISTORY, levelFromXp, capHistory, pushHistory, mergeHistory, mergeUser };
})(typeof window !== 'undefined' ? window : globalThis);
