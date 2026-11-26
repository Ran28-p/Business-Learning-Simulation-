import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const src = (rel) => readFileSync(join(ROOT, rel), 'utf8');
let passed = 0, failed = 0;
const check = (condition, label) => {
  if (condition) passed++;
  else {
    failed++;
    console.log('  ✗ GAGAL: ' + label);
  }
};

function storage(initial = {}) {
  const values = new Map(Object.entries(initial));
  return {
    getItem: (key) => values.has(key) ? values.get(key) : null,
    setItem: (key, value) => values.set(key, String(value)),
    removeItem: (key) => values.delete(key),
    has: (key) => values.has(key)
  };
}

function makePortalAuth() {
  const localStorage = storage({
    spt_npwp: 'fiktif',
    'efpg:progress': '{"xp":20}',
    unified_portal_session: '{"email":"siswa@example.test"}',
    cloudsync_v1: '{}',
    excel_question_history: '[]',
    'bls.excel.vba.v1': '{"v":2}',
    'bls.excel.vba.packs.v1': '[]',
    gamehub_state_v1: '{}',
    livequiz_host_v1: '{}',
    theme: 'dark'
  });
  const sessionStorage = storage({ portal_user_name: 'Siswa', unified_last_module: './apps/spt/index.html' });
  const window = {
    localStorage,
    sessionStorage,
    PortalProgress: { MODULES: [{ keys: ['spt_npwp', 'efpg:progress'] }] },
    CloudSync: null
  };
  vm.runInNewContext(src('js/auth.js'), { window });
  return { auth: window.PortalAuth, window, localStorage, sessionStorage };
}

{
  const { auth, window, localStorage, sessionStorage } = makePortalAuth();
  let deletedUid = null, signedOut = false;
  auth.user = { uid: 'user-aaa', email: 'siswa@example.test', isGuest: false };
  auth.auth = { currentUser: { uid: 'user-aaa' }, signOut: async () => { signedOut = true; } };
  window.CloudSync = { deleteAccountData: async (uid) => { deletedUid = uid; } };
  await auth.deleteMyData();
  check(deletedUid === 'user-aaa', 'akun terautentikasi meminta penghapusan data cloud untuk uid sendiri');
  check(signedOut, 'sesi Firebase ditutup setelah penghapusan berhasil');
  check(!localStorage.has('spt_npwp') && !localStorage.has('efpg:progress') && !localStorage.has('unified_portal_session'), 'data SPT, progres, dan sesi lokal dihapus');
  check(!localStorage.has('cloudsync_v1') && !localStorage.has('excel_question_history') && !localStorage.has('gamehub_state_v1') && !localStorage.has('livequiz_host_v1'), 'data sinkron dan modul tambahan dihapus');
  check(!localStorage.has('bls.excel.vba.v1') && !localStorage.has('bls.excel.vba.packs.v1'), 'draf kode dan paket pengajar VBA dihapus');
  check(!sessionStorage.has('portal_user_name') && !sessionStorage.has('unified_last_module'), 'data pengguna di sessionStorage dihapus');
  check(localStorage.has('theme'), 'preferensi tampilan tetap ada');
  check(auth.user === null && auth.isGuest, 'UI kembali ke mode tamu tanpa membuat sesi akun baru');
}

{
  const { auth, window, localStorage } = makePortalAuth();
  let signedOut = false;
  auth.user = { uid: 'user-aaa', email: 'siswa@example.test', isGuest: false };
  auth.auth = { currentUser: { uid: 'user-aaa' }, signOut: async () => { signedOut = true; } };
  window.CloudSync = { deleteAccountData: async () => { throw new Error('permission_denied'); } };
  let error;
  try { await auth.deleteMyData(); } catch (e) { error = e; }
  check(error && /permission_denied/.test(error.message), 'kegagalan cloud disampaikan kepada pemanggil');
  check(localStorage.has('spt_npwp') && localStorage.has('efpg:progress'), 'data lokal dipertahankan bila penghapusan cloud gagal');
  check(!signedOut, 'sesi tetap aktif bila penghapusan cloud gagal');
}

{
  const { auth, window, localStorage } = makePortalAuth();
  const removeItem = localStorage.removeItem;
  localStorage.removeItem = (key) => {
    if (key === 'spt_npwp') throw new Error('storage blocked');
    removeItem(key);
  };
  auth.user = { uid: 'user-aaa', email: 'siswa@example.test', isGuest: false };
  auth.auth = { currentUser: { uid: 'user-aaa' }, signOut: async () => {} };
  window.CloudSync = { deleteAccountData: async () => {} };
  let error;
  try { await auth.deleteMyData(); } catch (e) { error = e; }
  check(error && /storage blocked/.test(error.message), 'kegagalan pembersihan lokal dilaporkan');
  check(!localStorage.has('unified_portal_session'), 'kunci sesi dihapus sebelum pembersihan lokal lain');
  check(auth.user === null && auth.isGuest, 'sesi ditutup walau sebagian data lokal gagal dihapus');
}

{
  const { auth, window, localStorage } = makePortalAuth();
  auth.user = { uid: 'guest', email: '', isGuest: true };
  let cloudCalled = false;
  window.CloudSync = { deleteAccountData: async () => { cloudCalled = true; } };
  await auth.deleteMyData();
  check(!cloudCalled, 'mode tamu tidak menyentuh Firebase');
  check(!localStorage.has('spt_npwp') && !localStorage.has('efpg:progress'), 'mode tamu tetap bisa menghapus data lokal');
}

{
  const localStorage = storage({ unified_portal_session: '{"email":"siswa@example.test"}' });
  const user = { uid: 'user-aaa', email: 'siswa@example.test', isAnonymous: false };
  const updates = [];
  const firebase = {
    apps: [{}],
    auth: () => ({ onAuthStateChanged(callback) { Promise.resolve().then(() => callback(user)); return () => {}; } }),
    database: () => ({ ref: () => ({ update: async (data) => { updates.push(data); } }) })
  };
  const window = {
    PortalProgress: {}, CloudSyncCore: {}, PORTAL_FIREBASE_CONFIG: {}, firebase,
    localStorage,
    dispatchEvent() {},
    addEventListener() {}
  };
  const document = {
    currentScript: { src: 'https://example.test/js/shared/cloud-sync.js' },
    getElementsByTagName: () => [],
    readyState: 'loading',
    addEventListener() {}
  };
  const context = {
    window, document, localStorage, firebase, navigator: { onLine: true },
    Promise, JSON, Math, Date, URL, setTimeout, clearTimeout,
    CustomEvent: function CustomEvent() {}
  };
  vm.runInNewContext(src('js/shared/cloud-sync.js'), context);
  await window.CloudSync.deleteAccountData('user-aaa');
  check(JSON.stringify(updates[0]) === JSON.stringify({ 'users/user-aaa': null, 'portalSync/user-aaa': null }), 'adapter menghapus kedua jalur Firebase dalam satu update atomik');
}

{
  const localStorage = storage({ unified_portal_session: '{"email":"siswa@example.test"}' });
  const user = { uid: 'user-aaa', email: 'siswa@example.test', isAnonymous: false };
  let finishUpdate, updateStarted;
  const updateGate = new Promise((resolve) => { finishUpdate = resolve; });
  const started = new Promise((resolve) => { updateStarted = resolve; });
  const updates = [];
  const firebase = {
    apps: [{}],
    auth: () => ({ onAuthStateChanged(callback) { Promise.resolve().then(() => callback(user)); return () => {}; } }),
    database: () => ({ ref: () => ({ update(data) { updates.push(data); updateStarted(); return updateGate; } }) })
  };
  const window = {
    PortalProgress: {}, CloudSyncCore: { create: () => ({ units: [] }) },
    PORTAL_FIREBASE_CONFIG: {}, firebase, localStorage,
    dispatchEvent() {},
    addEventListener() {}
  };
  const document = {
    currentScript: { src: 'https://example.test/js/shared/cloud-sync.js' },
    getElementsByTagName: () => [], readyState: 'loading', addEventListener() {}
  };
  const context = {
    window, document, localStorage, firebase, navigator: { onLine: true },
    Promise, JSON, Math, Date, URL, setTimeout, clearTimeout,
    CustomEvent: function CustomEvent() {}
  };
  vm.runInNewContext(src('js/shared/cloud-sync.js'), context);
  const deletion = window.CloudSync.deleteAccountData('user-aaa');
  await started;
  const syncStatus = await window.CloudSync.syncNow();
  check(syncStatus.state === 'off', 'sinkronisasi baru ditahan selama penghapusan cloud');
  check(updates.length === 1, 'hanya operasi penghapusan menyentuh Firebase saat penghapusan berjalan');
  finishUpdate();
  await deletion;
}

console.log(`\n========== test-portal-privacy: ${passed} lulus, ${failed} gagal ==========`);
process.exit(failed ? 1 : 0);
