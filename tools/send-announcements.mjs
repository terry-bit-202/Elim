// Sends a phone alert for each new announcement in the Elim app.
// Runs on GitHub every 15 minutes (see .github/workflows/announce.yml).
// It needs the secret FIREBASE_SERVICE_ACCOUNT (see SETUP.md, part 5).
// The GitHub log is public, so this script only prints counts, never names,
// messages or phone addresses.
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getMessaging } from 'firebase-admin/messaging';

const APP_URL = process.env.APP_URL || 'https://terry-bit-202.github.io/Elim/';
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

if (!todo.length) {
  console.log(`No new announcements. ${phones.length} phone(s) signed up for alerts.`);
  process.exit(0);
}

const dead = new Set();
const DEAD_CODES = [
  'messaging/registration-token-not-registered',
  'messaging/invalid-registration-token',
  'messaging/invalid-argument',
];

for (const doc of todo) {
  const n = doc.data();
  let sent = 0;
  let failed = 0;
  for (let i = 0; i < phones.length; i += 500) {
    const batch = phones.slice(i, i + 500).filter((t) => !dead.has(t));
    if (!batch.length) continue;
    const res = await fcm.sendEachForMulticast({
      tokens: batch,
      data: {
        title: String(n.title || 'New announcement').slice(0, 120),
        body: String(n.body || '').slice(0, 300),
        tag: 'news-' + doc.id,
        link: APP_URL,
      },
      webpush: { headers: { Urgency: 'high', TTL: String(3 * 24 * 3600) } },
    });
    res.responses.forEach((r, j) => {
      if (r.success) sent++;
      else {
        failed++;
        if (DEAD_CODES.includes(r.error?.code)) dead.add(batch[j]);
      }
    });
  }
  await doc.ref.update({ pushed: Date.now() });
  console.log(`Announcement alerted: ${sent} phone(s) reached, ${failed} not reached.`);
}

await Promise.all([...dead].map((t) => db.collection('pushTokens').doc(t).delete()));
if (dead.size) console.log(`Removed ${dead.size} phone(s) that no longer accept alerts.`);
