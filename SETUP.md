# Elim app – setup and safety guide

This guide is written for non-technical people. Follow the steps in order.

The app is one web page (`index.html`). It keeps its information (people,
plans, reports, prayers, appointments) in a free Google service called
**Firebase**, project **elim-app-224f8**.

The live app is at **https://terry-bit-202.github.io/Elim/**. Any change saved
to the `main` branch on GitHub appears there a minute or two later.

---

## 1. Protect the database (most important)

The app hides buttons depending on someone's role, but a clever person could
still go around the page and talk to the database directly. The **security
rules** in the file `firestore.rules` stop that. They make sure, for example,
that:

- a member cannot make themselves Bishop or Reviewer,
- private prayer requests and appointments are only seen by the right people,
- only leaders can send action plans, reports and Sunday teams,
- only reviewers can approve, and only the Bishop gives final approval,
- only the Bishop can post announcements and change people's roles.

### How to apply the rules (about 5 minutes)

1. Open **https://console.firebase.google.com** and sign in with the Google
   account that owns the Elim app.
2. Click the project **elim-app-224f8**.
3. In the menu on the left, open **Build → Firestore Database**.
4. Click the **Rules** tab at the top.
5. Select everything in the big text box and delete it.
6. On GitHub, open the file `firestore.rules` in this repository, click the
   **Copy raw file** button (two overlapping squares), and paste it into the
   text box in Firebase.
7. Click **Publish**.

### Check that it still works

Sign in to the app as the Bishop and open the **People** page. If you can see
everyone, the rules are working. Then ask one leader and one member to sign in
and try their usual tasks.

If someone sees the message *"You do not have permission"* while doing
something they should be allowed to do, tell your helper which person and which
button. To undo quickly, go back to the **Rules** tab, where Firebase keeps
earlier versions in the list on the left, and pick the previous one.

---

## 2. Make sure you are the Bishop

Every new account starts as a **Member**. The very first Bishop must be set by
hand once:

1. In Firebase, open **Firestore Database → Data**.
2. Click the **users** collection, then find your own entry (it shows your name).
3. Click the **role** field, change the value to `bishop`, and save.

After that, the Bishop can give everyone else their role from the **People**
page inside the app.

---

## 3. Other recommended settings in Firebase

- **Authentication → Settings → Authorized domains**: keep only
  `terry-bit-202.github.io`, `elim-app-224f8.firebaseapp.com` and `localhost`.
  This stops other websites from using your sign-in page.
- **Authentication → Templates**: you can change the wording of the
  "reset your password" email.

The Firebase settings near the top of `index.html` (the `apiKey` and so on) are
not passwords. Google expects them to be in the page. The security rules above
are what keep the data safe.

---

## 4. Connecting a new copy of the app to Firebase

Only needed if you ever create a new Firebase project.

1. In Firebase, click the gear icon → **Project settings** → **Your apps** →
   add a **Web app**.
2. Copy the `firebaseConfig` values it shows.
3. In `index.html`, replace the values inside `FIREBASE_CONFIG` (near the top,
   below the line `PASTE YOUR FIREBASE SETTINGS HERE`).
4. In Firebase, turn on **Authentication → Sign-in method → Email/Password**,
   create the **Firestore Database**, and apply the rules from step 1.

---

## Files in this repository

| File | What it is |
| --- | --- |
| `index.html` | The whole app |
| `firestore.rules` | Database security rules (see step 1) |
| `manifest.webmanifest`, `sw.js`, `icon-*.png`, `apple-touch-icon.png` | Let people install the app on their phone |
