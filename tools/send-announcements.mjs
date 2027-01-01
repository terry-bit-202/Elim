// Sends the phone alerts of the Elim app: announcements, board messages, and
// everything else that happens in the app (app-alerts.mjs decides who gets those).
// Runs on GitHub (see .github/workflows/announce.yml), up to every 5 minutes, so
// a run with nothing to send must read almost nothing (free limit: 50,000 a day).
// Board messages only alert members of the board(s) that can read them, and
// never the person who wrote them.
// It needs the secret FIREBASE_SERVICE_ACCOUNT (see SETUP.md, part 5).
// The GitHub log is public, so this script only prints counts, never names,
// messages or phone addresses.
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore, Timestamp } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';
import { whoToTell, bundle, words, isIn } from './app-alerts.mjs';

const APP_URL = process.env.APP_URL || 'https://eliminternationalministries.org/';
const LOOK_BACK_HOURS = 36; // older announcements are never alerted
const FORGET_PHONE_DAYS = 60; // phones that have not opened the app for this long are removed

const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) {
  console.log('Alerts are not set up yet (no FIREBASE_SERVICE_ACCOUNT secret).');
  process.exit(0);
}
let account;
try {
  account = JSON.parse(raw);
} catch {
  console.error('The FIREBASE_SERVICE_ACCOUNT secret is not valid. Paste the whole key file again.');
  process.exit(1);
}

initializeApp({ credential: cert(account) });
const db = getFirestore();
const fcm = getMessaging();

const started = Date.now();
// Only look at what is new since the last run (with 2 hours extra, for phones
// that were offline). Items that were already alerted carry "pushed".
const stateRef = db.collection('alertState').doc('main');
const lastRun = (await stateRef.get()).get('at') || 0;
const since = Math.max(started - LOOK_BACK_HOURS * 3600e3, lastRun - 2 * 3600e3);
const byTime = (a, b) => (a.get('createdAt') || 0) - (b.get('createdAt') || 0);
const fresh = async (col) =>
  (await db.collection(col).where('createdAt', '>', since).get()).docs.filter((d) => !d.get('pushed')).sort(byTime);
const [todo, boardTodo, noteSnap] = await Promise.all([
  fresh('news'),
  fresh('boardMsgs'),
  db.collection('alerts').where('done', '==', false).limit(300).get(),
]);

if (!todo.length && !boardTodo.length && !noteSnap.size) {
  await tidy();
  console.log('Nothing new to send.');
  process.exit(0);
}

// People and their phones, only read when there is something to send.
const [userSnap, phoneSnap] = await Promise.all([db.collection('users').get(), db.collection('pushTokens').get()]);
const users = new Map(userSnap.docs.map((d) => [d.id, d.data()]));
const oldest = started - FORGET_PHONE_DAYS * 864e5;
// Tidy up phones that have not opened the app for a long time.
await Promise.all(phoneSnap.docs.filter((d) => (d.get('at') || 0) < oldest).map((d) => d.ref.delete()));
const phonesOf = new Map(); // person -> their phones [{token, lang}]
for (const d of phoneSnap.docs) {
  if ((d.get('at') || 0) < oldest) continue;
  const uid = d.get('uid');
  if (!phonesOf.has(uid)) phonesOf.set(uid, []);
  phonesOf.get(uid).push({ token: d.id, lang: d.get('lang') || 'en' });
}
// Phones of approved people.
const phones = [...phonesOf].filter(([uid]) => isIn(users.get(uid))).flatMap(([, l]) => l.map((p) => p.token));

// Remembers this run (at most twice an hour) and removes notes older than 3 days.
async function tidy() {
  if (started - lastRun < 30 * 60e3) return;
  await stateRef.set({ at: started });
  const old = await db.collection('alerts').where('at', '<', Timestamp.fromMillis(started - 3 * 864e5)).limit(300).get();
  await Promise.all(old.docs.map((d) => d.ref.delete()));
}

const dead = new Set();
const DEAD_CODES = [
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
];

// Sends a list of {token, data} messages, 500 at a time. Returns [reached, notReached].
async function sendAll(list) {
  let sent = 0;
  let failed = 0;
  list = list.filter((m) => !dead.has(m.token));
  for (let i = 0; i < list.length; i += 500) {
    const chunk = list.slice(i, i + 500);
    const res = await fcm.sendEach(
      chunk.map((m) => ({
        token: m.token,
        data: m.data,
        webpush: { headers: { Urgency: 'high', TTL: String(3 * 24 * 3600) } },
      })),
    );
    res.responses.forEach((r, j) => {
      if (r.success) sent++;
      else {
        failed++;
        if (DEAD_CODES.includes(r.error?.code)) dead.add(chunk[j].token);
      }
    });
  }
  return [sent, failed];
}

// ---------- announcements: every phone ----------
for (const doc of todo) {
  const n = doc.data();
  const [sent, failed] = await sendAll(
    phones.map((token) => ({
      token,
      data: {
        title: String(n.title || 'New announcement').slice(0, 120),
        body: String(n.body || '').slice(0, 300),
        tag: 'news-' + doc.id,
        link: APP_URL,
      },
    })),
  );
  await doc.ref.update({ pushed: Date.now() });
  console.log(`Announcement alerted: ${sent} phone(s) reached, ${failed} not reached.`);
}

// ---------- board messages: only members of the board(s) that can read them ----------
const BOARDS = { exec: 'Executive Board', rep: 'Representative Board' };
if (boardTodo.length) {
  const nameOf = (id) => String(users.get(id)?.name || 'Someone');

  // One alert per conversation: "Our board" of each board, and the shared one.
  const threads = new Map();
  for (const doc of boardTodo) {
    const m = doc.data();
    if (!BOARDS[m.from] || !BOARDS[m.to]) continue;
    const key = m.from === m.to ? 'in-' + m.from : 'both';
    if (!threads.has(key)) threads.set(key, []);
    threads.get(key).push(m);
  }

  const outbox = [];
  for (const [key, msgs] of threads) {
    const boards = key === 'both' ? ['exec', 'rep'] : [key.slice(3)];
    const title = key === 'both' ? '🏛 Executive & Representative Boards' : '🏛 ' + BOARDS[boards[0]];
    for (const [uid, u] of users) {
      if (!isIn(u) || !boards.includes(u.board) || !phonesOf.has(uid)) continue;
      const fromOthers = msgs.filter((m) => m.by !== uid);
      if (!fromOthers.length) continue;
      const last = fromOthers[fromOthers.length - 1];
      const f = last.file || {};
      const what = last.text
        ? String(last.text)
        : f.kind === 'image'
          ? '📷 Photo'
          : '📎 ' + String(f.name || 'Document');
      const preview = nameOf(last.by) + ': ' + what;
      const body =
        fromOthers.length === 1 ? preview : `${fromOthers.length} new messages. Latest from ${preview}`;
      for (const { token } of phonesOf.get(uid)) {
        outbox.push({
          token,
          data: {
            kind: 'board',
            title,
            body: body.slice(0, 240),
            tag: 'board-' + key,
            link: APP_URL + '#boards-' + (key === 'both' ? 'out' : 'in'),
            go: 'boards-' + (key === 'both' ? 'out' : 'in'),
          },
        });
      }
    }
  }
  const [sent, failed] = await sendAll(outbox);
  const now = Date.now();
  await Promise.all(boardTodo.map((d) => d.ref.update({ pushed: now })));
  console.log(
    `${boardTodo.length} new board message(s): ${sent} phone(s) reached, ${failed} not reached.`,
  );
}

// ---------- everything else: the people it concerns ----------
if (noteSnap.size) {
  const notes = noteSnap.docs.sort((a, b) => a.get('at').toMillis() - b.get('at').toMillis());
  const recs = await Promise.all(
    notes.map((n) => db.collection(n.get('col')).doc(n.get('doc')).get().catch(() => null)),
  );
  const list = [];
  notes.forEach((n, i) => {
    if (n.get('at').toMillis() < started - LOOK_BACK_HOURS * 3600e3) return; // too late to be useful
    try {
      list.push(...whoToTell(n.data(), recs[i]?.data(), users));
    } catch {
      console.log('One note could not be read and was skipped.');
    }
  });
  const outbox = [];
  for (const x of bundle(list)) {
    for (const { token, lang } of phonesOf.get(x.uid) || []) {
      outbox.push({
        token,
        // The tag changes every run, so a newer alert does not replace an unread one.
        data: { kind: 'app', ...words(x, lang), tag: `${x.key}-${started}`, link: `${APP_URL}#${x.go}`, go: x.go },
      });
    }
  }
  const [sent, failed] = await sendAll(outbox);
  await Promise.all(notes.map((n) => n.ref.update({ done: true })));
  console.log(`${notes.length} thing(s) happened in the app: ${sent} phone(s) reached, ${failed} not reached.`);
}

await tidy();
await Promise.all([...dead].map((t) => db.collection('pushTokens').doc(t).delete()));
if (dead.size) console.log(`Removed ${dead.size} phone(s) that no longer accept alerts.`);
