import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { after, before, beforeEach, test } from 'node:test';
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment
} from '@firebase/rules-unit-testing';
import { get, ref, serverTimestamp, set } from 'firebase/database';

const projectId = 'demo-bls-rules';
const code = 'ABC234';
let testEnv;

before(async () => {
  const rules = await readFile(new URL('../../database.rules.json', import.meta.url), 'utf8');
  testEnv = await initializeTestEnvironment({
    projectId,
    database: { rules }
  });
});

beforeEach(async () => {
  await testEnv.clearDatabase();
});

after(async () => {
  await testEnv?.cleanup();
});

function dbFor(uid, provider = 'password') {
  return testEnv.authenticatedContext(uid, {
    firebase: { sign_in_provider: provider }
  }).database();
}

function room() {
  return {
    meta: {
      host: 'teacher-1',
      status: 'question',
      qIndex: 0,
      qCount: 1,
      timer: 20,
      title: 'Uji Rules',
      createdAt: Date.now()
    },
    questions: { 0: { q: 'Pilih jawaban', o: ['A', 'B'] } },
    key: { 0: 1 },
    starts: { 0: serverTimestamp() }
  };
}

test('users: hanya pemilik dapat membaca dan menulis payload valid', async () => {
  const owner = dbFor('user-1');
  const other = dbFor('user-2');
  const path = 'users/user-1';
  const payload = {
    xp: 120,
    level: 2,
    history: [],
    email: 'siswa@example.test',
    displayName: 'Siswa',
    updatedAt: Date.now()
  };

  await assertSucceeds(set(ref(owner, path), payload));
  await assertSucceeds(get(ref(owner, path)));
  await assertFails(get(ref(other, path)));
  await assertFails(set(ref(other, path), payload));
  await assertFails(set(ref(owner, 'users/user-3'), { ...payload, isAdmin: true }));
  await assertFails(get(ref(testEnv.unauthenticatedContext().database(), path)));
});

test('portalSync: email account owner may write; anonymous and other users may not', async () => {
  const owner = dbFor('user-1');
  const other = dbFor('user-2');
  const anonymousOwner = dbFor('user-1', 'anonymous');
  const path = 'portalSync/user-1/sqlpq';
  const payload = {
    rev: 1,
    updatedAt: Date.now(),
    device: 'test',
    hash: 'abc',
    xp: 12,
    act: 2,
    data: { sqlpq_progress_v1: '{"xp":12}' }
  };

  await assertSucceeds(set(ref(owner, path), payload));
  await assertSucceeds(get(ref(anonymousOwner, 'portalSync/user-1')));
  await assertFails(set(ref(anonymousOwner, path), payload));
  await assertFails(set(ref(other, path), payload));
});

test('liveRooms: host controls room and key; joined player can answer once', async () => {
  const host = dbFor('teacher-1');
  const player = dbFor('student-1');
  const outsider = dbFor('student-2');
  const roomPath = `liveRooms/${code}`;

  await assertSucceeds(set(ref(host, roomPath), room()));
  await assertFails(get(ref(player, `${roomPath}/key`)));
  await assertSucceeds(set(ref(player, `${roomPath}/players/student-1`), {
    name: 'Ani',
    joinedAt: serverTimestamp()
  }));
  await assertSucceeds(get(ref(host, `${roomPath}/players/student-1`)));
  await assertSucceeds(set(ref(player, `${roomPath}/answers/0/student-1`), {
    c: 1,
    t: serverTimestamp()
  }));
  await assertFails(set(ref(player, `${roomPath}/answers/0/student-1`), {
    c: 0,
    t: serverTimestamp()
  }));
  await assertFails(set(ref(outsider, `${roomPath}/answers/0/student-2`), {
    c: 1,
    t: serverTimestamp()
  }));
  await assertSucceeds(get(ref(host, `${roomPath}/key`)));
});

test('liveRooms: essay key and reveal require at least two rubric criteria', async () => {
  const host = dbFor('teacher-1');
  const rubric = {
    0: { label: 'Konsep', keywords: { 0: 'konsep' } },
    1: { label: 'Contoh', keywords: { 0: 'contoh' } }
  };
  const essayRoom = {
    meta: {
      host: 'teacher-1',
      status: 'lobby',
      timer: 60,
      createdAt: Date.now()
    },
    questions: { 0: { q: 'Jelaskan konsepnya', type: 'essay' } },
    key: { 0: { type: 'essay', answer: 'Contoh jawaban', rubric } }
  };

  await assertSucceeds(set(ref(host, `liveRooms/${code}`), essayRoom));
  await assertSucceeds(set(ref(host, `liveRooms/${code}/reveal/0`), {
    answer: 'Contoh jawaban',
    rubric
  }));
  await assertFails(set(ref(host, `liveRooms/${code}/key/0`), {
    type: 'essay',
    answer: 'Jawaban',
    rubric: { 0: { label: 'Satu kriteria', keywords: { 0: 'satu' } } }
  }));
});
