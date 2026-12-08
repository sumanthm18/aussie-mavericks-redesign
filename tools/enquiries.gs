/**
 * Aussie Mavericks website enquiries -> Google Sheet.
 * Paste into the sheet's Extensions > Apps Script, then Deploy > New deployment >
 * Web app (Execute as: Me, Who has access: Anyone) and put the /exec URL in main.js
 * (FORM_ENDPOINT).
 */
const SHEET_NAME = 'Enquiries';
const NOTIFY = 'aussiemavericks.official@gmail.com'; // gets an email for every enquiry

function doPost(e) {
  const p = (e && e.parameter) || {};
  if (p.company) return ok_(); // spam trap
  // Stop anything that looks like a formula from running in the sheet.
  const clean = v => String(v || '').slice(0, 4000).replace(/^[=+\-@]/, "'$&");
  const row = [new Date(), clean(p.as), clean(p.name), clean(p.email), clean(p.msg), clean(p.page), 'New'];
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try { SpreadsheetApp.getActive().getSheetByName(SHEET_NAME).appendRow(row); }
  finally { lock.releaseLock(); }
  try {
    MailApp.sendEmail({
      to: NOTIFY,
      replyTo: /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.email || '') ? p.email : undefined,
      subject: 'Website enquiry: ' + clean(p.as) + ' – ' + clean(p.name),
      body: 'Name: ' + clean(p.name) + '\nEmail: ' + clean(p.email) + '\nGetting in touch as: ' + clean(p.as) +
            '\n\n' + clean(p.msg) + '\n\nAll enquiries: ' + SpreadsheetApp.getActive().getUrl()
    });
  } catch (err) { /* the row is saved even if the email fails */ }
  return ok_();
}

function doGet() { return ok_(); }
function ok_() { return ContentService.createTextOutput('ok'); }
