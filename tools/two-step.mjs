// Two-step login tools for the Elim app (run from .github/workflows/two-step.yml).
// - Turn on two-step login (codes from an authenticator app) for the whole app.
//   Firebase has no button for this, so this job switches it on.
// - Remove two-step login from one person who lost their phone.
// - Mark one person's email as confirmed (needed before turning two-step login on).
// The GitHub log is public, so this never prints emails or names.
import { initializeApp, cert } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const task = process.env.TASK || '';
const email = (process.env.EMAIL || '').trim();
const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
if (!raw) {
  console.error('The FIREBASE_SERVICE_ACCOUNT secret is missing (see SETUP.md, part 5).');
  process.exit(1);
}
let account;
try {
  account = JSON.parse(raw);
} catch {
  console.error('The FIREBASE_SERVICE_ACCOUNT secret is not valid. Paste the whole key file again.');
  process.exit(1);
}
initializeApp({ credential: cert(account) });
const auth = getAuth();

async function findPerson() {
  if (!email) {
    console.error('Type the person\'s email in the "email" box, then run again.');
    process.exit(1);
  }
  try {
    return await auth.getUserByEmail(email);
  } catch (e) {
    console.error('No account was found with that email. Check the spelling and run again.');
    process.exit(1);
  }
}

try {
  if (task.startsWith('Turn on')) {
    await auth.projectConfigManager().updateProjectConfig({
      multiFactorConfig: {
        providerConfigs: [{ state: 'ENABLED', totpProviderConfig: { adjacentIntervals: 5 } }],
      },
    });
    const cfg = await auth.projectConfigManager().getProjectConfig();
    const on = (cfg.multiFactorConfig?.providerConfigs || []).some(
      (p) => p.state === 'ENABLED' && p.totpProviderConfig,
    );
    console.log(on ? 'Done: two-step login (authenticator app codes) is ON for the app.' : 'Firebase did not confirm the change. See SETUP.md part 13.');
    if (!on) process.exit(1);
  } else if (task.startsWith('Remove')) {
    const u = await findPerson();
    const n = (u.multiFactor?.enrolledFactors || []).length;
    if (!n) {
      console.log('That person does not have two-step login on. Nothing to do.');
    } else {
      await auth.updateUser(u.uid, { multiFactor: { enrolledFactors: null } });
      console.log('Done: two-step login was removed. They can sign in with only their password and turn it on again.');
    }
  } else if (task.startsWith('Mark')) {
    const u = await findPerson();
    await auth.updateUser(u.uid, { emailVerified: true });
    console.log('Done: their email is marked as confirmed.');
  } else {
    console.error('Unknown choice.');
    process.exit(1);
  }
} catch (e) {
  const msg = String((e && (e.code || e.message)) || e);
  console.error('Firebase said: ' + msg);
  if (/CONFIGURATION_NOT_FOUND|identity|not enabled|PERMISSION|billing/i.test(msg)) {
    console.error('Most likely Firebase Authentication has not been upgraded to "Identity Platform" yet (SETUP.md part 13, step A).');
  }
  process.exit(1);
}
