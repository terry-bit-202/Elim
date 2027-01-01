# Elim app – setup and safety guide

This guide is written for non-technical people. Follow the steps in order.

The app is one web page (`index.html`). It keeps its information (people,
plans, reports, prayers, appointments) in a free Google service called
**Firebase**, project **elim-app-224f8**.

The live app is at **https://eliminternationalministries.org/**. Any change saved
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
- only the three first-step reviewers can approve, only the Head reviewer and
  the Reviewer send the final report,
  and only the Bishop gives final approval,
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
4. If there is an **ok** field, change it to `true` (new people otherwise wait
   for approval, see part 20). Then set up two-step login when the app asks.

After that, the Bishop can give everyone else their role from the **People**
page inside the app.

---

## 3. Other recommended settings in Firebase

- **Authentication → Settings → Authorized domains**: keep only
  `eliminternationalministries.org`, `www.eliminternationalministries.org`,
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

## 5. Alerts on members' phones (announcements and board messages)

When the Bishop publishes an announcement, members now see a **New** label and
a red number on **Home**. Members who tap **Turn on alerts** on the Home page
also get a phone alert while the app is open. That part works already, with no
setup.

Members of the Executive Board or Representative Board who tap **Turn on
alerts** also get an alert when a new board message arrives (see part 7).

To also alert phones when the app is **closed**, a free GitHub job checks what
is new and sends the alerts. On its own, GitHub runs it only every 3 to 8 hours;
part 24 explains how to make it every 5 minutes, and which other things send an
alert. You set the job up once (about 15 minutes):

**A. Get the alert key from Firebase**

1. Open **https://console.firebase.google.com** and click **elim-app-224f8**.
2. Click the gear icon next to **Project Overview** → **Project settings**.
3. Open the **Cloud Messaging** tab.
4. Scroll to **Web configuration** → **Web Push certificates** and click
   **Generate key pair**.
5. Copy the long key that appears. This key is not secret. Send it to your
   helper, or paste it into `index.html` between the quotes of
   `var PUSH_KEY="";` near the top.

**B. Give GitHub permission to send alerts**

1. Still in **Project settings**, open the **Service accounts** tab.
2. Click **Generate new private key**, then **Generate key**. A small file
   ending in `.json` downloads. **This file is a password: never share it,
   email it or upload it anywhere except the step below.**
3. Open the file with Notepad (Windows) or TextEdit (Mac) and copy everything.
4. On GitHub, open this repository → **Settings** → **Secrets and variables** →
   **Actions** → **New repository secret**.
5. Name: `FIREBASE_SERVICE_ACCOUNT`. Secret: paste everything. Click
   **Add secret**.
6. Delete the downloaded `.json` file from your computer (and empty the bin).

**C. Publish the updated security rules** (same steps as part 1). The new rules
let each phone sign up for alerts.

**D. Test it**

1. On GitHub, open the **Actions** tab. If GitHub asks, click the green button
   to allow workflows.
2. In the app, sign in as a member on a phone, tap **Turn on notifications**,
   then close the app. (On iPhone, first add the app to the Home Screen and open it
   from there. Alerts on iPhone need iOS 16.4 or newer.)
3. As the Bishop, publish a test announcement.
4. On GitHub → **Actions** → **Send phone alerts** → **Run workflow**
   to send it straight away. The phone should show the alert. Remove the test announcement afterwards.

Good to know:

- If nobody changes anything in this repository for 60 days, GitHub pauses the
  job and emails you. Open **Actions** → **Send phone
  alerts** → **Enable workflow** to turn it back on.
- If the app moves to a new web address, add a GitHub variable named `APP_URL`
  (Settings → Secrets and variables → Actions → **Variables**) with the new
  address, so tapping an alert opens the right page.
- If alerts stop working, open **Actions** and click the newest run of
  **Send phone alerts**. The log only shows counts, never names or
  messages.

---

## 6. Backups

The Bishop sees a **Backup** section at the bottom of the **People** page.
**Download backup** saves one file with all church records (people, plans,
reports, Sunday teams, announcements, prayer requests, appointments). The Home
page reminds the Bishop when the last backup on that device is more than
14 days old.

- Keep backups somewhere safe and **private**, for example a USB stick or a
  private folder in Google Drive or OneDrive. They contain private prayer
  requests.
- Keep at least the last few files; you can delete very old ones.
- If records are ever lost, give the newest backup file to your helper; they can
  put the records back into Firebase.
- Fully automatic daily backups inside Firebase need the paid **Blaze** plan
  (it asks for a payment card). The download button above is free.

---

## 7. Executive Board and Representative Board

**First, publish the updated security rules** (same steps as part 1). Until you
do, board messages cannot be sent or read.

1. Open the **People** page. Each person now has a **Board** box. Choose
   **Executive Board** or **Representative Board** for anyone who should be on it.
2. Those people get a **Boards** button at the bottom of the app with two
   conversations:
   - **Our board**: only members of their own board can read it.
   - **With the other board**: members of both boards can read it.
3. People who are not on a board cannot read any board messages, not even the
   Bishop account, unless it is also put on a board.
4. Anyone can delete their own messages. A Bishop on a board can delete any
   message they can see.

**Alerts for new board messages**

- Board members who tapped **Turn on alerts** on the Home page get a phone
  alert when someone else writes in one of their board conversations. Tapping
  the alert opens the right conversation.
- Only people on the board(s) that can read the message are alerted. The
  writer is not alerted about their own message.
- While the app is open, the alert comes straight away. When the app is
  closed, the alert comes from the GitHub job in part 5, so it can take
  15 minutes (sometimes a little longer when GitHub is busy). Part 5 must be
  set up for this.
- If several messages arrive close together, the phone shows one alert per
  conversation with the newest message.
- The alert shows who wrote and the start of the message, so it can be seen on
  a locked phone screen.

## 8. Extra protection against hackers (December 2026 security check-up)

No app can be made 100% unhackable, but these steps close the known gaps.
Step A is required. The others are strongly recommended.

**A. Publish the new database rules (required, 2 minutes)**

1. Open `firestore.rules` in this repository and copy all of it.
2. Go to the Firebase console → **Firestore Database** → **Rules**.
3. Select everything there, paste, and press **Publish**.

What the new rules add:
- Record names must be plain letters and numbers, so nobody can sneak code
  into a record's name.
- A department leader can only send plans, reports and Sunday teams for
  their own department.
- Reviewers can only *add* comments in their own name. Nobody can change or
  erase someone else's comment.
- Leaders can add Sunday-team duties but can no longer wipe out the list.
- Dates, times and text fields must be the right kind and size, so bad data
  cannot break the app for other people.

**B. Turn on App Check (recommended, about 15 minutes)**

App Check makes Firebase accept requests only from *your* app, not from
scripts or copies of it that someone else runs.

1. Go to <https://www.google.com/recaptcha/admin/create>. Sign in with the
   same Google account you use for Firebase.
2. Label: `Elim app`. Type: **Score based (v3)**. Domain:
   `eliminternationalministries.org`.
   Press **Submit**.
3. You get two keys: a **site key** and a **secret key**. Keep the page open.
4. In the Firebase console → **App Check** → **Apps** → click your web app →
   **reCAPTCHA** → paste the **secret key** → **Save**.
5. Put the **site key** in `index.html`, near the top, between the quotes of
   `var APPCHECK_KEY="";` (or send it to Claude to do for you).
6. Wait 2 or 3 days. In **App Check** → **APIs** → **Cloud Firestore**, check
   that almost all requests show as *verified*.
7. Then press **Enforce** for Cloud Firestore. From then on, requests that do
   not come from your app are refused. (Do not press Enforce before the app
   update in step 5 is live, or everyone will be locked out until you undo it.)

**C. Sign-in settings (recommended, 5 minutes)**

1. Firebase console → **Authentication** → **Settings** → **User actions**:
   make sure **Email enumeration protection** is turned on. This stops people
   finding out which email addresses have accounts.
2. **Authentication** → **Settings** → **Authorized domains**: keep only
   `eliminternationalministries.org`, `www.eliminternationalministries.org`,
   `terry-bit-202.github.io`, `elim-app-224f8.firebaseapp.com`,
   `elim-app-224f8.web.app` and `localhost`. Delete anything else.
3. The app now asks new members for passwords of at least 8 characters.
   Existing passwords keep working.

**D. Protect the accounts that control everything (most important habit)**

- Anyone who gets into **your GitHub account** can change the app itself, and
  anyone who gets into **your Google account** can change the database. Turn on
  two-step verification for both:
  - GitHub: Settings → **Password and authentication** → **Enable two-factor
    authentication**.
  - Google: <https://myaccount.google.com/security> → **2-Step Verification**.
- The Bishop and Full-access accounts should use long passwords that are not
  used on any other website.
- Give the Bishop and Full-access roles to as few people as possible. When
  someone leaves a role, change it back to Member on the People page.
- Never share the `FIREBASE_SERVICE_ACCOUNT` file. If you think it leaked,
  delete that key in Google Cloud (IAM → Service accounts → Keys) and make a
  new one.
- Keep downloading backups (part 6), so a mistake or an attack can be undone.

**What is already safe**

- The Firebase settings at the top of `index.html` (`apiKey` and so on) are
  meant to be public. They are not passwords.
- The app does not use Firebase Storage, so there are no Storage rules to set.
  (Photos and documents in board messages are kept in the database itself; see
  part 9.)
- Everything people type (messages, reports, prayers, names) is shown as plain
  text, so it cannot run as code in someone else's phone.

---

## 9. Action plans for up to 3 months, and photos and documents in board messages

**What changed**

- In the action plan, each activity now has its own **cost** next to it. The
  app adds the costs together and shows the total, so there is no separate
  "Budget" box any more.
- Each activity also has its own **goal**, and the leader chooses **who pays**
  for it: *Paid by the people (contributions)* or *Church support*. The plan
  shows how much comes from each. (This part needed no rules change.)
- A leader can make one plan for **1, 2 or 3 months** ("Starting month" and
  "Plan covers"). Every activity's date must be inside that period. The limit
  of 3 activities per month and one department per day stays the same.
- On the **Boards** page, members can add **one photo or one document** to a
  message (PDF, Word, Excel, PowerPoint, or a text/CSV file).
  - Photos are made smaller automatically before sending.
  - Documents can be up to **700 KB**. Bigger files are refused with a message;
    saving a smaller copy as PDF usually fixes it.
  - Only members of the board(s) that can see the message can open its photo
    or document, exactly like the message text. Deleting the message also
    deletes its file.
  - Documents are always downloaded, never opened inside the app.

**Why there is a 700 KB limit**

Firebase's file storage (Cloud Storage) now needs the paid Blaze plan, even for
small use. To keep the app free, files are saved in the database, which allows
about 1 MB per record. That is plenty for phone photos and normal documents,
but not for videos or very large PDFs.

**What you need to do (required, 2 minutes)**

Publish the new database rules, the same way as before:

1. Open `firestore.rules` in this repository and copy all of it.
2. Go to the Firebase console → **Firestore Database** → **Rules**.
3. Select everything there, paste, and press **Publish**.

Until you do this, sending a photo or document in a board message will show an
error. You do **not** need to turn on Firebase Storage or change your plan.

---

## 10. Strong passwords and blocking after 3 wrong tries

**What changed in the app**

- **New passwords must be strong.** When someone joins or changes their
  password, it must have at least 8 characters, with a capital letter (A-Z), a
  small letter (a-z), a number (0-9) and a symbol (like ! @ # $ %). A small
  checklist under the password box turns green as each part is done.
- **People with an old, weak password** are asked to choose a new strong one
  the next time they sign in, before they can use the app.
- **Anyone can change their password** with the 🔑 button at the top, next to
  "Sign out".
- **3 wrong passwords = blocked for 15 minutes.** After 3 wrong passwords for
  the same email, the app refuses to try that email again on that phone or
  computer for 15 minutes, and points the person to "Forgot password?".

**Be aware of the limits (honest version)**

- The 15-minute block is kept **on that phone or computer**. A skilled attacker
  could get around it by using another device or clearing the browser.
- What really stops attackers is **Firebase itself**: its servers notice many
  wrong passwords for an account and pause sign-in for a while, on every
  device ("Too many wrong tries" message). This cannot be switched off and
  costs nothing.
- We do **not** block an account forever. If we did, anyone who knows the
  Bishop's email could lock the Bishop out on purpose just by typing wrong
  passwords. A real person can always use "Forgot password?" to get back in.
- The best protection is a strong password that is not used on any other
  website, plus 2-step verification on your Google account (part 8).

**What you need to do (recommended, 3 minutes): make Firebase enforce the rule too**

The app checks passwords, but Firebase can also refuse weak passwords on its
own servers, so nobody can get around the rule. It is free.

1. Go to the Firebase console → **Authentication** → **Settings** tab →
   **Password policy**.
2. Turn the policy **on** and choose **Require enforcement** (not "Notify").
3. Set **Minimum length** to **8**.
4. Tick **Require uppercase character**, **Require lowercase character**,
   **Require numeric character** and **Require special character**.
5. If you see an option to **force users to update their password when they
   sign in**, leave it **off**. The app already asks those people to change
   their password nicely; the Firebase option would simply refuse them.
6. Press **Save**.

While you are in **Authentication → Settings**, check that **User actions →
Email enumeration protection** is turned **on** (it usually is). It stops
strangers from finding out which emails have an account.

No database rules change is needed for this part.

---

## 11. Privacy Policy, Terms of Use, age rule, account deletion, report and block

These are the things Google Play and the Apple App Store check inside the app.

**Public pages** (anyone can open them without signing in; the stores ask for these web addresses):

- Privacy Policy: `privacy.html` (today: https://eliminternationalministries.org/privacy.html)
- Terms of Use: `terms.html` (today: https://eliminternationalministries.org/terms.html)
- Delete your account: `delete.html` (today: https://eliminternationalministries.org/delete.html). Google Play asks for this one in its "Data safety" form.

When the church gets its own web address, the pages move with it (for example `https://yourdomain/privacy.html`).

**Joining:** people enter their date of birth and tick that they agree to the Terms. Under 13 cannot join. 13 to 17 must tick that a parent or guardian agrees. The date of birth is only checked, **not saved**.

**Delete my account:** on the Ministry (About) page, or under the 🔑 button. It asks for the password, then deletes the sign-in, profile, prayer and appointment requests, join requests, reports, blocked list and phone alerts. Plans, reports, Sunday teams, calendar dates and board messages stay as church records. A Bishop cannot delete their own account (so the church never loses its Bishop by mistake).

**Report and block:** every board message from someone else has **Report** and **Block** under it. Reports show to the Bishop on Home ("⚠️ message was reported") and at the top of the People page, with "Delete the message" or "Keep it, close report". The Terms promise reports are checked within about 24 hours, so please look when you see the alert.

### Step A – publish the new rules (needed)

1. Open https://console.firebase.google.com, project **elim-app-224f8**, then **Firestore Database > Rules**.
2. Replace everything with the contents of `firestore.rules` from this repository and click **Publish**.

Until you do this, "Delete my account" and "Report" will show an error.

### Step B – things only you can do for the stores

- **Church email address:** both stores require a contact email. Send it to Claude so it can be added to the pages, and use it in the store listings.
- **Google Play:** create a developer account ($25 one time). Fill in the "Data safety" form (Claude can give you the answers), the content rating form, and the target audience (13 and over). Add the Privacy Policy and Delete-account links.
- **Apple App Store:** developer account ($99 a year). Fill in "App Privacy" and the age rating. Apple sometimes refuses apps that are only a website inside a phone app, so plan Google Play first.
- When the stores ask for a test account for their reviewers, create a normal member account for them (and put it on a board if you want them to see Report and Block).

## 12. Member information form (first sign-in)

Everyone now fills in a short **member information form** the first time they sign in, before they can see the Home page or anything else. People who already have an account are asked the next time they open the app. The questions are the same as the church's "Contact Information" Google Form, in Kinyarwanda and English:

- Full name, marital status, partner's name (only asked if married)
- Email, address, phone number
- Baptized by immersion? If yes: in which church, and when
- Question or comment (optional)

Each person can see and change their own answers later: **Ministry** page > **My member information**.

**Who can see the answers:** only the person, the Bishop, and people with the "Full access (like Bishop)" role. Other members and leaders cannot.

**Seeing everyone's answers:** the Bishop (and Full access) see a **📋 Member information** card on Home and on the People page. Tap **Open** to see everyone's answers, search them, see who has not filled the form yet, and tap **Download as spreadsheet (Excel)** to save everything as a file that opens in Excel or Google Sheets. The answers are also included in the normal Bishop backup (part 6). Please keep these files private.

The Privacy Policy page was updated to say this information is collected.

### Step A – publish the new rules (needed)

1. Open https://console.firebase.google.com, project **elim-app-224f8**, then **Firestore Database > Rules**.
2. Delete everything there, paste in the whole contents of `firestore.rules` from this repository, and click **Publish**.

Until you do this, the app works as before and simply does not show the form, so nobody gets stuck. As soon as the rules are published, everyone is asked to fill it in.

## 13. Two-step login (a code from a phone app)

**What it is:** after typing their password, a person also types a 6-digit code
from a free **authenticator app** on their phone. The code changes every 30
seconds. A hacker who steals or guesses a password still cannot get in without
that phone.

- The **Bishop** and people with **Full access (like Bishop)** must turn it on.
  The app asks them the next time they open it, and they cannot use the app
  until it is done (about 3 minutes, only once).
- **Everyone else can choose** to turn it on: tap the **🔑** button at the top
  of the app, then **Turn on two-step login**.
- Authenticator apps (all free): on iPhone the built-in **Passwords** app
  works, or install **Google Authenticator** or **Microsoft Authenticator**.
- When someone turns it on, the app first sends them an email to confirm their
  address (Firebase requires this), then asks for their password, then shows a
  button, a QR picture and a key to add the church to their authenticator app.

**Cost: free.** It uses the free Spark plan. It needs a free upgrade inside
Firebase (step A) that allows up to 3,000 people signing in per day, far more
than the church needs. Text-message (SMS) codes were **not** used, because SMS
needs the paid Blaze plan and costs money for every message.

Do these steps **after this change is merged**, in order:

### Step A – free upgrade in Firebase

1. Open https://console.firebase.google.com, project **elim-app-224f8**.
2. Click **Authentication**, then the **Settings** tab.
3. Look for **Upgrade to Firebase Authentication with Identity Platform**
   (it may also show as a blue banner) and click **Upgrade** / **Next**.
   If it asks about billing or a credit card, **stop** and tell Claude: the
   upgrade should not need one on the free plan.

### Step B – switch on authenticator codes

Firebase has no button for this, so a small GitHub job does it:

1. Open https://github.com/terry-bit-202/Elim/actions/workflows/two-step.yml
2. Click **Run workflow**, choose **Turn on two-step login for the app**, leave
   the email box empty, and click the green **Run workflow** button.
3. After about a minute the run should get a green tick. (Or ask Claude to run
   it for you.)

### Step C – tell the app it is ready

Ask Claude to switch on two-step login in the app (it changes
`TWO_STEP_ON=false` to `true` at the top of the two-step section of
`index.html`). Until then, nobody sees anything new and nothing changes for
anyone.

### If someone loses their phone

1. Open https://github.com/terry-bit-202/Elim/actions/workflows/two-step.yml
2. Click **Run workflow**, choose **Remove two-step login from one person
   (lost phone)**, type their email, and run it.
3. They can now sign in with only their password. If they are the Bishop or
   Full access, the app asks them to set it up again on their new phone.

If someone never receives the confirmation email (step 1 of turning it on),
check their Spam folder first. If it still does not come, run the same job and
choose **Mark one person's email as confirmed**.

The email you type is hidden in GitHub's public log.

## 14. Website safety settings

The app tells the browser to only run code from its own site and from
Google/Firebase, and refuses to open inside another website (a trick used to
make people tap hidden buttons). These settings are inside `index.html`, so
they work on GitHub Pages. There is nothing to do.

Recommended once:

1. **Authorized domains:** Firebase console > **Authentication > Settings >
   Authorized domains**. Check that `eliminternationalministries.org` and
   `www.eliminternationalministries.org` are in the list.
   Keep `localhost`, `elim-app-224f8.firebaseapp.com` and
   `elim-app-224f8.web.app`. Remove any domain that you do not recognise.
2. **2-step verification on your own Google and GitHub accounts.** Whoever
   controls these accounts controls the app. (Google: myaccount.google.com >
   Security; GitHub: Settings > Password and authentication.)

## 15. Department leaders can see approved Sunday teams

Every department leader now has two tabs on the **Sunday team** page:

- **My department** – the Sunday team form and their own submissions, as before.
- **Approved teams** – every Sunday team the Approver has **approved**, from all departments, newest Sunday first. Leaders can only look at these. They cannot change, approve, return or comment on them, and they do not see the review comments. Teams that are still waiting or were returned stay hidden from other leaders.

### Step A – publish the new rules (needed)

1. Open https://console.firebase.google.com, project **elim-app-224f8**, then **Firestore Database > Rules**.
2. Delete everything there, paste in the whole contents of `firestore.rules` from this repository, and click **Publish**.

Until you do this, the **Approved teams** tab stays empty for leaders. Nothing else is affected.

## 16. Review and approval: Head reviewer, Approver, final report

Plans, reports and Sunday teams now go through two steps.

**Step 1 – first review.** When a department leader sends an action plan, a report or a Sunday team, it is seen first by these people:

| Person | Role to choose on the People page | What they can do |
|---|---|---|
| Pastor Clemence (Kremers) | **Head reviewer (approves, sends the final report)** | Sees plans, reports and Sunday teams, adds comments, **approves or returns** them, sends the final report |
| Simon | **Approver (approves or returns)** | Sees plans, reports and Sunday teams, adds comments, **approves or returns** them |
| Rutzimbisha | **Reviewer (approves plans and reports, sends the final report)** | Sees plans and reports (not Sunday teams), adds comments, **approves or returns** them, sends the final report |

All three can approve or return plans and reports. Sunday teams are approved by the Head reviewer or the Approver. Sunday teams stay with the Head reviewer and the Approver (department leaders still see approved teams, as in part 15). The Bishop and Full access can still look at everything, but no longer approve or comment at this step. The Review page has new buttons to show **All**, **Waiting**, **Approved** or **Returned**.

**Step 2 – final report.** On **Review > Final report**, the Head reviewer and the Reviewer can press **Combine and send**. It puts every approved report and every approved action plan of all departments for the chosen month into one final report. The final report is received by:

- the **Bishop** (and Full access), who can give the final approval or return it,
- everyone with the role **Pastor (receives the final report)** – choose this for Pastor Felix,
- anyone with the tick **Receives the final report** on the People page – tick this for Evangelist Fidel (secretary of the Representative Board). This tick does not change their other role, so Fidel can stay a department leader.

The Approver can also read the final reports. Note: people who had the role **Pastor** before this change no longer see plans, reports and Sunday teams before they are approved. They now receive the final report instead.

### Step A – publish the new rules (needed)

1. Open https://console.firebase.google.com, project **elim-app-224f8**, then **Firestore Database > Rules**.
2. Delete everything there, paste in the whole contents of `firestore.rules` from this repository, and click **Publish**.

These rules also fix an old mistake that blocked the **first** comment on a plan, report or Sunday team.

### Step B – set the roles

On the **People** page (Bishop): Pastor Clemence → Head reviewer, Simon → Approver, Rutzimbisha → Reviewer, Pastor Felix → Pastor (receives the final report), and tick **Receives the final report** for Fidel.

## 17. Action plans in 4-month periods from January 2027

**What changed**

- An action plan now always covers **4 months**. Each year has three plan
  periods: **January to April**, **May to August** and **September to
  December**. The first period is January to April 2027.
- On the Action Plan page the leader picks the period from a list (the
  current period and the next two). Every activity's date must be inside it.
  The limit of 3 activities per month and one department per day stays the same.
- Leaders can send plans from **27 December 2026**. Before that the Submit
  button is greyed out with a short note.
- Old test plans from 2026 are still shown as before.

**What you need to do:** nothing in Firebase. The rules did not change.

## 18. The app lives on GitHub, not on Netlify

The address of the app is **https://eliminternationalministries.org/**. GitHub
hosts it for free. Accounts, passwords and everything saved are in Firebase, so
nothing is lost by changing address.

1. Open the address above in Safari and sign in, to check that it works.
2. Add it to your Home Screen, then delete the old icon.
3. Send the address to everyone. People who still open the Netlify address see
   a note at the top with a link to the new one.
4. When everyone has moved, delete the Netlify project: Netlify > the project >
   **Project configuration > General > Delete this project**. Then remove
   `elim-international-ministries.netlify.app` from the Firebase authorized
   domains (part 14).

## 19. The web address eliminternationalministries.org

The domain was bought at Porkbun on 27 December 2026. It must be renewed every
year (keep auto-renew on), or the app loses its address.

- **Porkbun > DNS:** one `ALIAS` record on `eliminternationalministries.org`
  and one `CNAME` record with host `www`, both with the answer
  `terry-bit-202.github.io`. Do not delete these. Email records can be added
  next to them.
- **GitHub > this repository > Settings > Pages:** Custom domain is
  `eliminternationalministries.org`, with **Enforce HTTPS** ticked. GitHub saves
  this in a file called `CNAME`. Do not delete that file.
- The old address (terry-bit-202.github.io/Elim) forwards to the new one by
  itself.
- `robots.txt` and `sitemap.xml` tell Google which pages it may show.
- The logo beside the church's name in Google comes from `icon-192.png` and
  `favicon.ico`. Keep their names the same. Google can take from a few days to
  several weeks to show a new logo, and it does not promise to show one.

---

## 20. Approving new people, two-step login in the database, and the Bishop's role

Do these in this order:

1. Merge the pull request and wait about 5 minutes.
2. Open the app as Bishop. If it says **Please sign in once more**, sign in with
   your password and the code from your authenticator app. The Home page must
   open normally before you go on.
3. Publish the new rules: copy everything in `firestore.rules`, then Firebase
   console > **Firestore Database > Rules**, delete the old text, paste, and
   press **Publish**.

What changes:

- **New people wait for approval.** They fill in the member form and then see a
  waiting page. The Bishop sees them on Home and on the **People** page, and taps
  **Approve** or **Do not approve**. Everyone who joined before stays approved.
- **Bishop and Full access need the code.** The database gives them their
  powers only when they signed in with the authenticator code.
- **A Bishop cannot change their own role.** To hand over, make the new person
  Bishop first. After they have set up two-step login, they change your role.

If anything goes wrong after publishing, Firebase keeps the older rules in the
list beside the rules text. Pick the one before and publish it again.

---

## 21. Payment receipts to Finance

Do these in this order:

1. Merge the pull request and wait about 5 minutes.
2. Publish the new rules: copy everything in `firestore.rules`, then Firebase
   console > **Firestore Database > Rules**, delete the old text, paste, and
   press **Publish**. Until then the **Receipts** page only shows a short note.
3. On the **People** page, make sure the person who checks receipts has the role
   **Department Leader** and the department **Finance**.

How it works:

- A department leader opens **Receipts**, chooses **Pay me back** or **Church
  money I used**, fills in the payment and adds the receipt with one of three
  buttons: **Take a photo**, **Upload a photo** (from the phone) or **Add a PDF**.
- Finance can ask a question, approve the receipt or return it with a reason.
  After paying money back, Finance taps **Mark as paid back**.
- Nobody can check their own receipt. Receipts from the Finance department are
  checked by the Bishop or someone with Full access (or another Finance leader).
- The amount and the receipt cannot be changed after sending. The sender can
  take it back until it has been checked.
- Only the sender, Finance, the Bishop and Full access can see a receipt.
- The backup contains the details of the receipts, not the photos and PDFs.

---

## 22. French and Kinyarwanda

The app speaks English, French and Kinyarwanda. There is nothing to set up, and
the database rules do not change.

- The app starts in the language of the phone when that is French or
  Kinyarwanda, and otherwise in English.
- Anyone can change it: the language buttons on the sign-in page, the 🌐 button
  at the top of the app, or **Language** on the Ministry page. The phone
  remembers the choice.
- What people write themselves (announcements, messages, reports) is not
  translated.
- In French, the verses come from the Louis Segond 1910 Bible. Kinyarwanda
  Bibles may not be copied into the app, so there is a button that opens the
  chapter on Bible.com.

To correct a translation, open `lang.js` (or `lang-legal.js` for the privacy,
terms and delete-account pages), search for the wrong words and change them.
After each English text comes the French and then the Kinyarwanda. Keep signs
like `{}`: the app puts a name or a number there.

---

## 23. Appointments on Wednesdays, 13:00 to 15:00

Do these in this order:

1. Merge the pull request and wait about 5 minutes.
2. Publish the new rules: copy everything in `firestore.rules`, then Firebase
   console > **Firestore Database > Rules**, delete the old text, paste, and
   press **Publish**. Until then people can already book, but two people could
   choose the same time.

How it works:

- People can only choose a Wednesday (the next 8 are listed) and one of six
  times of 20 minutes: 13:00, 13:20, 13:40, 14:00, 14:20 or 14:40.
- The Bishop and each pastor have their own times. A time that someone asked
  for shows as taken to others, without the name. Declining frees it again.
- The Bishop or pastor confirms on the **Review** page, as before. The person
  then sees the confirmation, with the day, the time and the 20 minutes, on the
  **Appointments** page.

---

## 24. Phone notifications for everything

Besides announcements and board messages, phones now also get a notification for:

| What happens | Who is told |
| --- | --- |
| Appointment asked | The Bishop or pastor who was asked |
| Appointment confirmed or declined | The person who asked |
| Prayer request | Those who may read it (the text is never in the notification) |
| Prayer request prayed for | The person who sent it |
| Action plan or report sent | Everyone who may review or read it |
| Sunday team sent | The head reviewer, the approver, Bishop and full access |
| Plan, report or Sunday team approved, returned or commented on | The leader who sent it (an approved Sunday team: all leaders) |
| Payment receipt sent | The Finance leaders (receipts from Finance itself: the Bishop) |
| Receipt approved, returned, paid back or commented on | The leader who sent it, or Finance |
| Someone wants to join a department | That department's leader and the Bishop |
| Welcomed to a department | The person who asked |
| New weekly message | Everyone |
| Final report sent, approved or returned | Those who receive it, or the sender |
| New person waiting for approval | The Bishop |
| Approved, or role changed | That person |
| Board message reported, report checked | The Bishop, or the person who reported |

Nobody is told about something they did themselves. Notifications come in the
language the person chose in the app.

**Everyone must switch notifications on once, on their own phone.** The button is on
Home and on the Ministry page. On iPhone the app must first be on the Home Screen.

### Step A – publish the new rules (needed)

Do the same as in part 1: copy everything from `firestore.rules` into Firebase →
Firestore Database → **Rules** and click **Publish**. These rules also include
part 23. Until then the app works as before, without the new notifications.

### Step B – make them arrive within minutes (free, about 10 minutes)

A computer is easier than a phone for this.

1. Make a GitHub key. Open
   **https://github.com/settings/personal-access-tokens/new**. Name: `Elim timer`.
   Expiration: choose one year. Under **Repository access** choose **Only select
   repositories** → **Elim**. Under **Permissions**, add **Actions** and set it to
   **Read and write**. Click **Generate token** and copy it. **This key is a
   password: never send it to anyone, and do not paste it in a chat.**
2. Open **https://script.google.com** and click **New project**. Remove what is
   there and paste everything from `tools/google-timer.gs`. Click the save icon.
3. Click the gear icon (**Project Settings**) → **Script Properties** → **Add
   script property**. Property: `GITHUB_KEY`. Value: paste the key. Save.
4. Go back to the editor (the `< >` icon), choose **start** next to **Run**, and
   click **Run**. Google asks for permission: allow it. It may warn that the app is
   not verified, because you made it yourself: click **Advanced** → **Go to ...**.
5. At the bottom it says **The timer is on**.

If the key expires after a year, Google emails you. Make a new key and replace the
value in step 3. To stop the timer, open the project and delete it.

---

## Files in this repository

| File | What it is |
| --- | --- |
| `index.html` | The whole app |
| `lang.js`, `lang-legal.js` | The French and Kinyarwanda words (see part 22) |
| `privacy.html`, `terms.html`, `delete.html` | Public Privacy Policy, Terms of Use and delete-your-account pages (see part 11) |
| `robots.txt`, `sitemap.xml` | Tell Google which public pages exist (see part 19) |
| `firestore.rules` | Database security rules (see step 1) |
| `manifest.webmanifest`, `sw.js`, `icon-*.png`, `apple-touch-icon.png`, `favicon.ico` | Let people install the app on their phone and show alerts |
| `.github/workflows/announce.yml`, `tools/` | The free GitHub job that sends the phone alerts (see parts 5 and 24) |
| `tools/google-timer.gs` | A free Google timer that starts that job every 5 minutes (see part 24) |
| `.github/workflows/two-step.yml`, `tools/two-step.mjs` | Turns on two-step login, or removes it from someone who lost their phone (see part 13) |
| `new-year-2027.jpg` | The church picture for 2027: under the New Year greeting until 6 January, then on Home until 31 December 2027 |
| `qrcode.js` | Draws the QR picture when someone turns on two-step login (free, MIT license) |
| `netlify.toml` | Safety settings for the old Netlify address. Can be deleted once Netlify is switched off (see part 18) |
