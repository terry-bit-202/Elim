// A small free timer for Google Apps Script (https://script.google.com).
// Every 5 minutes it asks GitHub to send the waiting phone alerts of the Elim app.
// Setup: see SETUP.md, part 24. The GitHub key is NOT written here: it is saved
// in the script's own settings under the name GITHUB_KEY.

// Run this once to switch the timer on (running it again is harmless).
function start() {
  ScriptApp.getProjectTriggers().forEach(function (t) { ScriptApp.deleteTrigger(t); });
  sendAlerts();
  ScriptApp.newTrigger('sendAlerts').timeBased().everyMinutes(5).create();
  console.log('The timer is on.');
}

function sendAlerts() {
  var key = PropertiesService.getScriptProperties().getProperty('GITHUB_KEY');
  if (!key) throw new Error('GITHUB_KEY is missing. Add it in Project Settings, Script Properties.');
  // If GitHub refuses (for example because the key has expired), Google emails you.
  UrlFetchApp.fetch('https://api.github.com/repos/terry-bit-202/Elim/actions/workflows/announce.yml/dispatches', {
    method: 'post',
    contentType: 'application/json',
    headers: { Authorization: 'Bearer ' + key.trim(), Accept: 'application/vnd.github+json' },
    payload: JSON.stringify({ ref: 'main' }),
  });
}
