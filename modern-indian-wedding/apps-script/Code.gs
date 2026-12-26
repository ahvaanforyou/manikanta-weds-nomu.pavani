/**
 * Google Apps Script endpoint for the wedding RSVP form.
 * Bind this script to the “Mani & Nomu – Wedding RSVPs” spreadsheet and set
 * SPREADSHEET_ID below to that spreadsheet's ID before deploying as a web app.
 */
const SPREADSHEET_ID = '1wXBbT-i60-CxRj-JhJWvrUXqSDuRy3dc__k0fMvzxLI';
const SPREADSHEET_NAME = 'Mani & Nomu – Wedding RSVPs';
const RSVP_SHEET_NAME = 'RSVPs';
const RSVP_REPLY_ORIGIN = 'https://manikanta-weds-nomupavani.vercel.app';
const RSVP_HEADERS = ['Timestamp', 'Guest Name', 'Attendance', 'Message to Couple'];
const MAX_NAME_LENGTH = 120;
const MAX_MESSAGE_LENGTH = 2000;

function doPost(e) {
  const nonce = e && e.parameter ? String(e.parameter.nonce || '') : '';
  let stage = 'request_received';
  console.info('[RSVP] doPost entered');
  try {
    const params = e && e.parameter;
    if (!params) throw new Error('The request was empty. Please try again.');

    stage = 'validate_fields';
    console.info('[RSVP] request field presence: ' + JSON.stringify({
      guestName: Object.prototype.hasOwnProperty.call(params, 'guestName'),
      attendance: Object.prototype.hasOwnProperty.call(params, 'attendance'),
      message: Object.prototype.hasOwnProperty.call(params, 'message'),
      nonce: Object.prototype.hasOwnProperty.call(params, 'nonce')
    }));
    const guestName = String(params.guestName || '').trim();
    const attendance = String(params.attendance || '').trim();
    const message = String(params.message || '').trim();

    if (guestName.length < 2 || guestName.length > MAX_NAME_LENGTH) {
      throw new Error('Enter a guest name between 2 and 120 characters.');
    }
    if (attendance !== 'Attending' && attendance !== 'Not Attending') {
      throw new Error('Choose Attending or Not Attending.');
    }
    if (message.length > MAX_MESSAGE_LENGTH) {
      throw new Error('The message must be 2000 characters or fewer.');
    }
    if (!SPREADSHEET_ID || SPREADSHEET_ID === 'PASTE_SPREADSHEET_ID_HERE') {
      throw new Error('The RSVP spreadsheet is not configured.');
    }
    console.info('[RSVP] validation passed');

    stage = 'acquire_lock';
    console.info('[RSVP] waiting for script lock (limit 10 seconds)');
    const lock = LockService.getScriptLock();
    const lockWaitStartedAt = Date.now();
    lock.waitLock(10000);
    console.info('[RSVP] script lock acquired; wait ms: ' + (Date.now() - lockWaitStartedAt));
    try {
      stage = 'open_spreadsheet';
      console.info('[RSVP] opening configured spreadsheet');
      const spreadsheet = SpreadsheetApp.openById(SPREADSHEET_ID);
      const spreadsheetNameMatches = spreadsheet.getName() === SPREADSHEET_NAME;
      console.info('[RSVP] spreadsheet opened; expected name matches: ' + spreadsheetNameMatches);
      if (!spreadsheetNameMatches) {
        throw new Error('The configured spreadsheet does not have the expected name.');
      }

      stage = 'find_worksheet';
      console.info('[RSVP] locating existing RSVP worksheet');
      const sheet = spreadsheet.getSheetByName(RSVP_SHEET_NAME);
      console.info('[RSVP] RSVP worksheet found: ' + Boolean(sheet));
      if (!sheet) throw new Error('The existing RSVP worksheet was not found.');

      stage = 'check_headers';
      console.info('[RSVP] reading existing worksheet headers');
      const actualHeaders = sheet.getRange(1, 1, 1, RSVP_HEADERS.length).getDisplayValues()[0];
      const mismatchedHeaderIndexes = RSVP_HEADERS.reduce((indexes, header, index) => {
        if (actualHeaders[index] !== header) indexes.push(index + 1);
        return indexes;
      }, []);
      console.info('[RSVP] header check passed: ' + (mismatchedHeaderIndexes.length === 0));
      if (mismatchedHeaderIndexes.length > 0) {
        console.error('[RSVP] mismatched header column numbers: ' + mismatchedHeaderIndexes.join(','));
        throw new Error('The RSVP sheet headers do not match the required columns.');
      }

      stage = 'append_row';
      console.info('[RSVP] appending RSVP row');
      sheet.appendRow([new Date(), toSheetText_(guestName), attendance, toSheetText_(message)]);
      console.info('[RSVP] appendRow completed');

      stage = 'flush';
      console.info('[RSVP] flushing spreadsheet changes');
      SpreadsheetApp.flush();
      console.info('[RSVP] spreadsheet flush completed');
    } finally {
      try {
        lock.releaseLock();
        console.info('[RSVP] script lock released');
      } catch (releaseError) {
        stage = 'release_lock';
        throw releaseError;
      }
    }

    stage = 'build_success_reply';
    console.info('[RSVP] building success HTML reply');
    return makeReply_(nonce, true, 'Your RSVP has been saved.');
  } catch (error) {
    logRsvpError_(stage, error);
    try {
      console.info('[RSVP] building failure HTML reply');
      return makeReply_(nonce, false, error.message || 'The RSVP could not be saved. Please try again.');
    } catch (replyError) {
      logRsvpError_('build_failure_reply', replyError);
      throw replyError;
    }
  }
}

/** Logs technical failure details while redacting the configured spreadsheet ID. */
function logRsvpError_(stage, error) {
  const message = error && error.message ? String(error.message) : String(error);
  const stack = error && error.stack ? String(error.stack) : '(stack unavailable)';
  const safeDetails = (message + '\n' + stack).split(SPREADSHEET_ID).join('[spreadsheet ID redacted]');
  console.error('[RSVP] failed at ' + stage + '\n' + safeDetails);
}

// Keep guest text as literal cell content if it starts with a spreadsheet formula marker.
function toSheetText_(value) {
  return /^[=+@\-]/.test(value) ? "'" + value : value;
}

/** Return a small page into the submitting iframe so the browser can confirm the result. */
function makeReply_(nonce, success, message) {
  let stage = 'validate_nonce';
  try {
    const safeNonce = /^[0-9a-z-]{1,80}$/.test(nonce) ? nonce : '';
    console.info('[RSVP] makeReply started; nonce format valid: ' + Boolean(safeNonce));
    stage = 'serialize_reply';
    const reply = JSON.stringify({
      type: 'rsvp-result',
      nonce: safeNonce,
      success: Boolean(success),
      message: String(message)
    }).replace(/</g, '\\u003c');
    const html = '<!doctype html><html><head><meta charset="utf-8"></head><body>' +
      '<script>window.top.postMessage(' + reply + ', ' + JSON.stringify(RSVP_REPLY_ORIGIN) + ');</script>' +
      '</body></html>';
    stage = 'create_html_output';
    const output = HtmlService.createHtmlOutput(html)
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
    console.info('[RSVP] makeReply completed');
    return output;
  } catch (error) {
    logRsvpError_('makeReply_' + stage, error);
    throw error;
  }
}
