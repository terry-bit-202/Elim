// Sends phone alerts for new announcements and new board messages in the Elim app.
// Runs on GitHub every 15 minutes (see .github/workflows/announce.yml).
// Board messages only alert members of the board(s) that can read them, and
// never the person who wrote them.
// It needs the secret FIREBASE_SERVICE_ACCOUNT (see SETUP.md, part 5).
// The GitHub log is public, so this script only prints counts, never names,
// messages or phone addresses.
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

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

const since = Date.now() - LOOK_BACK_HOURS * 3600e3;
const newsSnap = await db.collection('news').where('createdAt', '>', since).get();
const todo = newsSnap.docs
  .filter((d) => !d.get('pushed'))
  .sort((a, b) => (a.get('createdAt') || 0) - (b.get('createdAt') || 0));

// Tidy up phones that have not opened the app for a long time.
const phoneSnap = await db.collection('pushTokens').get();
const oldest = Date.now() - FORGET_PHONE_DAYS * 864e5;
const stale = phoneSnap.docs.filter((d) => (d.get('at') || 0) < oldest);
await Promise.all(stale.map((d) => d.ref.delete()));
const phones = phoneSnap.docs.filter((d) => (d.get('at') || 0) >= oldest).map((d) => d.id);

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
if (!todo.length) console.log(`No new announcements. ${phones.length} phone(s) signed up for alerts.`);

// ---------- board messages: only members of the board(s) that can read them ----------
const BOARDS = { exec: 'Executive Board', rep: 'Representative Board' };
const boardSnap = await db.collection('boardMsgs').where('createdAt', '>', since).get();
const boardTodo = boardSnap.docs
  .filter((d) => !d.get('pushed'))
  .sort((a, b) => (a.get('createdAt') || 0) - (b.get('createdAt') || 0));

if (!boardTodo.length) {
  console.log('No new board messages.');
} else {
  const userSnap = await db.collection('users').get();
  const users = new Map(userSnap.docs.map((d) => [d.id, d.data()]));
  const nameOf = (id) => String(users.get(id)?.name || 'Someone');
  const phonesOf = new Map(); // person -> their phones
  for (const d of phoneSnap.docs) {
    if ((d.get('at') || 0) < oldest) continue;
    const uid = d.get('uid');
    if (!phonesOf.has(uid)) phonesOf.set(uid, []);
    phonesOf.get(uid).push(d.id);
  }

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
      if (!boards.includes(u.board) || !phonesOf.has(uid)) continue;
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
      for (const token of phonesOf.get(uid)) {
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

await Promise.all([...dead].map((t) => db.collection('pushTokens').doc(t).delete()));
if (dead.size) console.log(`Removed ${dead.size} phone(s) that no longer accept alerts.`);
