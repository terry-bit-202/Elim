// Decides who gets an alert, and what it says, for everything in the app except
// announcements and board messages (send-announcements.mjs does those).
// A note in "alerts" only says "this record changed". Here the record itself is
// checked, so a false note cannot send an alert.
// Alerts appear on locked phones: never put prayer texts, reasons for an
// appointment, amounts or comments in them.

const OLD_DEPTS = {
  'Choir & Worship': 'Worship Team', 'Ushering & Protocol': 'Ushers', Children: 'Sunday School',
  Media: 'Media Team', 'Finance & Welfare': 'Finance',
};
const dept = (d) => OLD_DEPTS[d] || d || '';

// key: [English, French, Kinyarwanda], each [title, text]. {} is filled in.
const TEXTS = {
  apptNew: [['📅 New appointment request', '{name}, {date} {time}'], ['📅 Nouvelle demande de rendez-vous', '{name}, {date} {time}'], ['📅 Ubusabe bushya bwa randevu', '{name}, {date} {time}']],
  apptConfirmed: [['📅 Appointment confirmed', '{name}, {date} {time}'], ['📅 Rendez-vous confirmé', '{name}, {date} {time}'], ['📅 Randevu yemejwe', '{name}, {date} {time}']],
  apptDeclined: [['📅 Appointment not possible', '{name}, {date} {time}. Open the app to choose another time.'], ['📅 Rendez-vous impossible', "{name}, {date} {time}. Ouvrez l'application pour choisir une autre heure."], ['📅 Randevu ntishobotse', '{name}, {date} {time}. Fungura porogaramu uhitemo indi saha.']],
  prayerNew: [['🙏 New prayer request', 'Open the app to read it.'], ['🙏 Nouvelle demande de prière', "Ouvrez l'application pour la lire."], ['🙏 Icyifuzo gishya cyo gusengera', 'Fungura porogaramu ugisome.']],
  prayed: [['🙏 We prayed for you', 'Your prayer request was prayed for.'], ['🙏 Nous avons prié pour vous', 'On a prié pour votre demande.'], ['🙏 Twagusengeye', 'Icyifuzo cyawe cyasengewe.']],
  plansNew: [['📝 New action plan', '{dept}, {name}'], ["📝 Nouveau plan d'action", '{dept}, {name}'], ["📝 Gahunda y'ibikorwa nshya", '{dept}, {name}']],
  plansApproved: [['📝 Action plan approved', '{dept}'], ["📝 Plan d'action approuvé", '{dept}'], ["📝 Gahunda y'ibikorwa yemejwe", '{dept}']],
  plansReturned: [['📝 Action plan returned for changes', '{dept}'], ["📝 Plan d'action renvoyé pour correction", '{dept}'], ["📝 Gahunda y'ibikorwa yasubijwe ngo ikosorwe", '{dept}']],
  plansComment: [['📝 New comment on your action plan', '{name}'], ["📝 Nouveau commentaire sur votre plan d'action", '{name}'], ["📝 Igitekerezo gishya kuri gahunda yawe y'ibikorwa", '{name}']],
  reportsNew: [['📊 New report', '{dept}, {name}'], ['📊 Nouveau rapport', '{dept}, {name}'], ['📊 Raporo nshya', '{dept}, {name}']],
  reportsApproved: [['📊 Report approved', '{dept}'], ['📊 Rapport approuvé', '{dept}'], ['📊 Raporo yemejwe', '{dept}']],
  reportsReturned: [['📊 Report returned for changes', '{dept}'], ['📊 Rapport renvoyé pour correction', '{dept}'], ['📊 Raporo yasubijwe ngo ikosorwe', '{dept}']],
  reportsComment: [['📊 New comment on your report', '{name}'], ['📊 Nouveau commentaire sur votre rapport', '{name}'], ['📊 Igitekerezo gishya kuri raporo yawe', '{name}']],
  rostersNew: [['👥 New Sunday team', '{dept}, {name}'], ['👥 Nouvelle équipe du dimanche', '{dept}, {name}'], ['👥 Itsinda rishya ryo ku cyumweru', '{dept}, {name}']],
  rostersApproved: [['👥 Sunday team approved', '{dept}, {date}'], ['👥 Équipe du dimanche approuvée', '{dept}, {date}'], ['👥 Itsinda ryo ku cyumweru ryemejwe', '{dept}, {date}']],
  rostersReturned: [['👥 Sunday team returned for changes', '{dept}, {date}'], ['👥 Équipe du dimanche renvoyée pour correction', '{dept}, {date}'], ['👥 Itsinda ryo ku cyumweru ryasubijwe ngo rikosorwe', '{dept}, {date}']],
  rostersComment: [['👥 New comment on your Sunday team', '{name}'], ['👥 Nouveau commentaire sur votre équipe du dimanche', '{name}'], ['👥 Igitekerezo gishya ku itsinda ryawe ryo ku cyumweru', '{name}']],
  receiptsNew: [['🧾 New payment receipt', '{dept}, {name}'], ['🧾 Nouveau reçu de paiement', '{dept}, {name}'], ["🧾 Inyemezabwishyu nshya", '{dept}, {name}']],
  receiptsApproved: [['🧾 Receipt approved', 'Open the app to see it.'], ['🧾 Reçu approuvé', "Ouvrez l'application pour le voir."], ['🧾 Inyemezabwishyu yemejwe', 'Fungura porogaramu uyirebe.']],
  receiptsReturned: [['🧾 Receipt returned', 'Open the app to see why.'], ['🧾 Reçu renvoyé', "Ouvrez l'application pour voir pourquoi."], ['🧾 Inyemezabwishyu yasubijwe', 'Fungura porogaramu urebe impamvu.']],
  receiptsPaid: [['🧾 Receipt marked as paid back', 'Open the app to see it.'], ['🧾 Reçu marqué comme remboursé', "Ouvrez l'application pour le voir."], ['🧾 Inyemezabwishyu yishyuwe', 'Fungura porogaramu uyirebe.']],
  receiptsComment: [['🧾 New comment on a receipt', '{name}'], ['🧾 Nouveau commentaire sur un reçu', '{name}'], ['🧾 Igitekerezo gishya ku nyemezabwishyu', '{name}']],
  joinsNew: [['🤝 Someone wants to join a department', '{name}, {dept}'], ["🤝 Quelqu'un veut rejoindre un département", '{name}, {dept}'], ['🤝 Hari ushaka kwinjira mu ishami', '{name}, {dept}']],
  joinsWelcomed: [['🤝 Welcome to the department', '{dept}'], ['🤝 Bienvenue dans le département', '{dept}'], ['🤝 Murakaza neza mu ishami', '{dept}']],
  mediaNew: [['🎧 New message to watch or listen to', '{title}'], ['🎧 Nouveau message à regarder ou à écouter', '{title}'], ['🎧 Ubutumwa bushya bwo kureba cyangwa kumva', '{title}']],
  compiledNew: [['📄 New final report', 'From {name}'], ['📄 Nouveau rapport final', 'De {name}'], ['📄 Raporo ya nyuma nshya', 'Ivuye kuri {name}']],
  compiledApproved: [['📄 Final report approved', '{name}'], ['📄 Rapport final approuvé', '{name}'], ['📄 Raporo ya nyuma yemejwe', '{name}']],
  compiledReturned: [['📄 Final report returned', '{name}'], ['📄 Rapport final renvoyé', '{name}'], ['📄 Raporo ya nyuma yasubijwe', '{name}']],
  usersNew: [['👤 New person waiting for approval', '{name}'], ["👤 Nouvelle personne en attente d'approbation", '{name}'], ['👤 Umuntu mushya utegereje kwemezwa', '{name}']],
  usersApproved: [['✅ You are approved', 'You can use the Elim app now.'], ['✅ Vous êtes approuvé(e)', "Vous pouvez maintenant utiliser l'application Elim."], ['✅ Wemejwe', 'Ubu ushobora gukoresha porogaramu ya Elim.']],
  usersRole: [['👤 Your role in the app was changed', 'Open the app to see it.'], ["👤 Votre rôle dans l'application a changé", "Ouvrez l'application pour le voir."], ['👤 Inshingano zawe muri porogaramu zahindutse', 'Fungura porogaramu uzirebe.']],
  flagsNew: [['⚠️ A board message was reported', 'Open the app to check it.'], ['⚠️ Un message du conseil a été signalé', "Ouvrez l'application pour le vérifier."], ["⚠️ Hari ubutumwa bw'inama bwamenyeshejwe", 'Fungura porogaramu uburebe.']],
  flagsDone: [['✅ Your report was checked', 'Thank you.'], ['✅ Votre signalement a été vérifié', 'Merci.'], ['✅ Ibyo wamenyesheje byarebwe', 'Murakoze.']],
};
const LANGS = { en: 0, fr: 1, rw: 2 };
const MORE = ['{n} new. Latest: ', '{n} nouveaux. Dernier : ', '{n} bishya. Iheruka: '];

const dmy = (d) => (/^\d{4}-\d\d-\d\d$/.test(d || '') ? d.split('-').reverse().join('/') : '');

/** Is this person let in by the Bishop? */
export const isIn = (u) => !!u && u.ok !== false;

/**
 * note: {by, col, doc, ev}; rec: the record it is about (undefined if deleted);
 * users: Map of uid -> person. Returns [{uid, key, vars, go}], empty if nothing to send.
 */
export function whoToTell(note, rec, users) {
  const { by, col, ev } = note;
  const actor = users.get(by);
  if (!rec || !actor) return [];
  const all = [...users].filter(([, u]) => isIn(u));
  const withRole = (...roles) => all.filter(([, u]) => roles.includes(u.role)).map(([id]) => id);
  const final = () => withRole('bishop', 'senior');
  const isFinal = isIn(actor) && ['bishop', 'senior'].includes(actor.role);
  const isBishop = isIn(actor) && actor.role === 'bishop';
  const leadersOf = (d) => all.filter(([, u]) => u.role === 'leader' && dept(u.dept) === dept(d)).map(([id]) => id);
  const nameOf = (id) => String(users.get(id)?.name || '').slice(0, 60);
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  const vars = { name: nameOf(by), dept: dept(rec.dept), date: dmy(rec.date), time: String(rec.time || ''), title: String(rec.title || '').slice(0, 200) };
  // Never the person who did it, and only people who may use the app.
  const to = (ids, key, go) =>
    [...new Set(ids)].filter((id) => id !== by && isIn(users.get(id))).map((uid) => ({ uid, key, vars, go }));
  const mine = rec.by === by;
  const decided = rec.status === ev && rec.decidedBy === by;
  const last = Array.isArray(rec.comments) ? rec.comments[rec.comments.length - 1] : null;
  const commented = ev === 'comment' && last?.by === by;

  switch (col) {
    case 'appts':
      if (ev === 'new' && mine && rec.status === 'pending') return to([rec.to], 'apptNew', 'review-appts');
      if (['confirmed', 'declined'].includes(ev) && rec.status === ev && (rec.to === by || isFinal)) {
        vars.name = nameOf(rec.to);
        return to([rec.by], 'appt' + cap(ev), 'appt');
      }
      return [];
    case 'prayers':
      if (ev === 'new' && mine && rec.status === 'new') {
        const conf = all.filter(([, u]) => u.conf === true).map(([id]) => id);
        const open = rec.priv === false ? withRole('reviewer', 'commenter') : [];
        return to([...final(), ...conf, ...open], 'prayerNew', 'review-prayers');
      }
      if (ev === 'prayed' && rec.status === 'prayed' && (isFinal || actor.conf === true)) return to([rec.by], 'prayed', 'prayer');
      return [];
    case 'plans':
    case 'reports':
    case 'rosters': {
      const page = { plans: 'plan', reports: 'report', rosters: 'roster' }[col];
      if (ev === 'new' && mine && rec.status === 'submitted') {
        const readers = ['bishop', 'senior', 'reviewer', 'head'];
        if (col !== 'rosters') readers.push('commenter');
        return to(withRole(...readers), col + 'New', 'review-' + col);
      }
      if (['approved', 'returned'].includes(ev) && decided) {
        const own = to([rec.by], col + cap(ev), page);
        // Every department leader can see approved Sunday teams.
        const others = col === 'rosters' && ev === 'approved'
          ? to(withRole('leader').filter((id) => id !== rec.by), 'rostersApproved', 'roster-appr') : [];
        return own.concat(others);
      }
      return commented ? to([rec.by], col + 'Comment', page) : [];
    }
    case 'receipts': {
      const finance = leadersOf('Finance').filter((id) => id !== rec.by);
      const checkers = dept(rec.dept) === 'Finance' || !finance.length ? final() : finance;
      if (ev === 'new' && mine && rec.status === 'submitted') return to(checkers, 'receiptsNew', 'receipts');
      if (['approved', 'returned'].includes(ev) && decided) return to([rec.by], 'receipts' + cap(ev), 'receipts');
      if (ev === 'paid' && rec.status === 'paid' && rec.paidBy === by) return to([rec.by], 'receiptsPaid', 'receipts');
      return commented ? to(mine ? checkers : [rec.by], 'receiptsComment', 'receipts') : [];
    }
    case 'joins':
      if (ev === 'new' && mine && rec.status === 'new') return to([...leadersOf(rec.dept), ...withRole('bishop')], 'joinsNew', 'members');
      if (ev === 'welcomed' && rec.status === 'welcomed' && (isBishop || leadersOf(rec.dept).includes(by))) return to([rec.by], 'joinsWelcomed', 'info');
      return [];
    case 'media':
      return ev === 'new' && mine && isFinal ? to(all.map(([id]) => id), 'mediaNew', 'media') : [];
    case 'compiled':
      if (ev === 'new' && mine && rec.status === 'sent') {
        const fin = all.filter(([, u]) => u.fin === true).map(([id]) => id);
        return to([...withRole('bishop', 'senior', 'pastor'), ...fin], 'compiledNew', 'review-compiled');
      }
      return ['approved', 'returned'].includes(ev) && decided ? to([rec.by], 'compiled' + cap(ev), 'review-compiled') : [];
    case 'users':
      if (ev === 'new' && note.doc === by && rec.ok === false && !rec.no) return to(withRole('bishop'), 'usersNew', 'people');
      if (ev === 'approved' && isBishop && rec.ok === true) return to([note.doc], 'usersApproved', 'home');
      return ev === 'role' && isBishop ? to([note.doc], 'usersRole', 'home') : [];
    case 'flags':
      if (ev === 'new' && mine && rec.status === 'new') return to(withRole('bishop'), 'flagsNew', 'people');
      return ev === 'done' && isBishop && rec.status === 'done' ? to([rec.by], 'flagsDone', 'home') : [];
    default:
      return [];
  }
}

/** Several alerts of the same kind for one person become one. */
export function bundle(list) {
  const m = new Map();
  for (const x of list) {
    const k = x.uid + '|' + x.key;
    m.set(k, { ...x, n: (m.get(k)?.n || 0) + 1 });
  }
  return [...m.values()];
}

/** The words of an alert in the language of the phone ('en', 'fr' or 'rw'). */
export function words(x, lang) {
  const i = LANGS[lang] ?? 0;
  const [title, text] = TEXTS[x.key][i];
  let body = text.replace(/\{(\w+)\}/g, (_, k) => x.vars[k] || '').replace(/^[,\s]+|[,\s]+$/g, '');
  if (x.n > 1 && /\{/.test(text)) body = MORE[i].replace('{n}', x.n) + body;
  return { title, body: body.slice(0, 240) };
}
