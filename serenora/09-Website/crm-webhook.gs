// Google Apps Script bound to the CRM sheet (Extensions → Apps Script). Deploy as a Web app.
// Set Script Properties: TOKEN (same value as CRM_WEBHOOK_TOKEN in Cloudflare). Appends to the Leads tab.
function doPost(e) {
  // Apps Script web apps cannot read request headers, so the token is also accepted as ?token=…
  const token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  if (!e.parameter || e.parameter.token !== token) return ContentService.createTextOutput('{"ok":false}');
  const d = JSON.parse(e.postData.contents);
  const sh = SpreadsheetApp.getActive().getSheetByName('Leads');
  const id = 'L-' + String(sh.getLastRow()).padStart(4, '0');
  sh.appendRow([id, d.receivedAt, d.name, d.email, d.phone, d.lang, 'Website form', d.occasion, d.month, d.adults, d.teens, d.kids, d.tier, '', d.estimateK ? d.estimateK[1] * 1000 : '', 'New Lead', '', 'Reply within 2 business hours', '', 'Y', '', (d.message || '') + ' | slots: ' + (d.slots || []).join(',')]);
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'New NYIKARA lead ' + id, d.name + ' · ' + d.email);
  return ContentService.createTextOutput('{"ok":true}').setMimeType(ContentService.MimeType.JSON);
}
