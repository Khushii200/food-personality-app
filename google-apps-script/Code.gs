/**
 * WHICH MESS PERSONALITY ARE YOU? · Google Sheets response collector
 * ------------------------------------------------------------------
 * Paste this whole file into Extensions → Apps Script of an EMPTY Google
 * Sheet, run setup() once, then Deploy → New deployment → Web app.
 * Full steps: docs/GOOGLE_SHEETS_SETUP.md
 *
 * The quiz website POSTs one JSON record per submission. This script:
 *   - validates it (shape, lengths, allowed answers)
 *   - neutralises anything that could act as a spreadsheet formula
 *   - skips a Response ID that is already stored (no duplicate rows)
 *   - appends to "Quiz Responses", "Individual Answers", "Behavioural Feedback"
 *   - replies {ok:true} only after the rows are written
 */

/** 'LIVE' for the real research sheet. Use 'TEST' in a separate test copy. */
var DATASET = 'LIVE';

/**
 * Leave empty when this script is attached to the sheet (Extensions → Apps Script).
 * For a standalone script (script.google.com), paste the sheet's ID: the long
 * code between /d/ and /edit in the sheet's address.
 */
var SPREADSHEET_ID = '';

function book_() {
  return SPREADSHEET_ID ? SpreadsheetApp.openById(SPREADSHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

var QUIZ_SHEET = 'Quiz Responses';
var ANSWER_SHEET = 'Individual Answers';
var FEEDBACK_SHEET = 'Behavioural Feedback';
var DASHBOARD_SHEET = 'Dashboard';

var QUIZ_HEADERS = ['Response ID', 'Submission Date', 'Submission Time', 'Quiz Completed', 'Personality Result',
  'Optimist Score', 'Food Collector Score', 'Copycat Score', 'Overestimator Score', 'Experimentalist Score',
  'Feedback Submitted', 'Quiz Duration (sec)'];
var ANSWER_HEADERS = ['Response ID', 'Question Number', 'Question Text', 'Selected Answer', 'Answer Category / Score Mapping'];
var FEEDBACK_HEADERS = ['Response ID', 'Reflection Response', 'Intention to Change', 'Behaviour Change Plan',
  'Feedback Submission Date', 'Personality Result'];

var PERSONALITIES = ['The Optimist', 'The Food Collector', 'The Copycat', 'The Overestimator', 'The Experimentalist'];
var REFLECTION = ['Yes, definitely!', 'A little.', 'Not really.', 'Not at all.'];
var INTENTION = ['Yes, definitely.', "Maybe, I'll try.", 'Probably not.', 'No.'];
var QUESTION_COUNT = 8;

/* ───────────────────────────── web app ───────────────────────────── */

function doGet() {
  return json_({ ok: true, status: 'Mess Personality collector is running', dataset: DATASET });
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000); // one writer at a time → duplicate checks are reliable
    var record;
    try { record = JSON.parse((e && e.postData && e.postData.contents) || ''); } catch (parseErr) { invalid_('Body is not JSON'); }
    var clean = validate_(record);
    var result = store_(clean);
    return json_({ ok: true, mode: DATASET === 'LIVE' ? 'live' : 'test', duplicate: result.duplicate });
  } catch (err) {
    var code = err && err.code ? err.code : 'server';
    if (code !== 'invalid') console.error(err);
    return json_({ ok: false, error: code, message: code === 'invalid' ? String(err.message) : 'Could not save right now.' });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ──────────────────────────── validation ─────────────────────────── */

function invalid_(message) {
  var e = new Error(message);
  e.code = 'invalid';
  throw e;
}

/** Text cell: trimmed, capped, and never interpretable as a formula. */
function text_(v, max) {
  if (v === null || v === undefined) return '';
  var s = String(v).replace(/[\u0000-\u001F\u007F]+/g, ' ').trim().slice(0, max);
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  return s;
}

function int_(v, min, max, name) {
  if (typeof v !== 'number' || Math.floor(v) !== v || v < min || v > max) invalid_('Bad ' + name);
  return v;
}

function scrubPlan_(s) {
  return String(s || '')
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[removed]')
    .replace(/\+?\d(?:[\s-]?\d){7,}/g, '[removed]')
    .replace(/https?:\/\/\S+/gi, '[link removed]');
}

function validate_(r) {
  if (!r || typeof r !== 'object') invalid_('Expected a JSON object');
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(r.responseId || '')) invalid_('Bad responseId');
  if (r.phase !== 'quiz' && r.phase !== 'feedback') invalid_('Bad phase');
  if (PERSONALITIES.indexOf(r.personalityResult) < 0) invalid_('Bad personality');
  if (r.quizCompleted !== 'Yes') invalid_('Quiz not completed');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(r.submissionDate || '') || !/^\d{2}:\d{2}:\d{2}$/.test(r.submissionTime || '')) invalid_('Bad date');
  if (!Array.isArray(r.answers) || r.answers.length !== QUESTION_COUNT) invalid_('Answers must cover every question');

  var id = r.responseId.toLowerCase();
  var seen = {};
  var answers = r.answers.map(function (a) {
    var n = int_(a && a.questionNumber, 1, QUESTION_COUNT, 'question number');
    if (seen[n]) invalid_('Duplicate question');
    seen[n] = true;
    if (!a.selectedAnswer) invalid_('Missing answer');
    return [id, n, text_(a.questionText, 200), text_(a.selectedAnswer, 200), text_(a.scoreMapping, 120)];
  });

  var feedback = null;
  if (r.phase === 'feedback') {
    var f = r.feedback || {};
    if (REFLECTION.indexOf(f.reflection) < 0) invalid_('Bad reflection answer');
    if (INTENTION.indexOf(f.intention) < 0) invalid_('Bad intention answer');
    feedback = [id, f.reflection, f.intention, text_(scrubPlan_(f.plan), 280),
      r.submissionDate + ' ' + r.submissionTime, r.personalityResult];
  }

  var dur = r.quizDurationSec;
  var quiz = [id, r.submissionDate, r.submissionTime, 'Yes', r.personalityResult,
    int_(r.optimistScore, 0, 30, 'score'), int_(r.foodCollectorScore, 0, 30, 'score'), int_(r.copycatScore, 0, 30, 'score'),
    int_(r.overestimatorScore, 0, 30, 'score'), int_(r.experimentalistScore, 0, 30, 'score'),
    feedback ? 'Yes' : 'No', typeof dur === 'number' && dur >= 0 && dur < 86400 ? Math.round(dur) : ''];

  return { id: id, quiz: quiz, answers: answers, feedback: feedback };
}

/* ───────────────────────────── storage ───────────────────────────── */

function sheet_(name) {
  var sh = book_().getSheetByName(name);
  if (!sh) { var e = new Error('Sheet "' + name + '" missing. Run setup() first.'); e.code = 'server'; throw e; }
  return sh;
}

/** Row number (1-based) of a Response ID in column A, or 0 if absent. */
function findRow_(sh, id) {
  var last = sh.getLastRow();
  if (last < 2) return 0;
  var ids = sh.getRange(2, 1, last - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) if (String(ids[i][0]).toLowerCase() === id) return i + 2;
  return 0;
}

function store_(c) {
  var quizSh = sheet_(QUIZ_SHEET);
  var answerSh = sheet_(ANSWER_SHEET);
  var feedbackSh = sheet_(FEEDBACK_SHEET);
  var duplicate = true;

  var quizRow = findRow_(quizSh, c.id);
  if (!quizRow) {
    duplicate = false;
    quizSh.getRange(quizSh.getLastRow() + 1, 1, 1, c.quiz.length).setValues([c.quiz]);
    answerSh.getRange(answerSh.getLastRow() + 1, 1, c.answers.length, c.answers[0].length).setValues(c.answers);
    quizRow = quizSh.getLastRow();
  }

  if (c.feedback && !findRow_(feedbackSh, c.id)) {
    duplicate = false;
    feedbackSh.getRange(feedbackSh.getLastRow() + 1, 1, 1, c.feedback.length).setValues([c.feedback]);
    quizSh.getRange(quizRow, 11).setValue('Yes'); // "Feedback Submitted"
  }
  SpreadsheetApp.flush();
  return { duplicate: duplicate };
}

/* ────────────────────── one-time setup (run me) ───────────────────── */

function setup() {
  var ss = book_();
  makeSheet_(ss, QUIZ_SHEET, QUIZ_HEADERS, [36, 100, 90, 90, 150, 70, 90, 70, 90, 100, 90, 90]);
  makeSheet_(ss, ANSWER_SHEET, ANSWER_HEADERS, [36, 80, 420, 420, 260]);
  makeSheet_(ss, FEEDBACK_SHEET, FEEDBACK_HEADERS, [36, 140, 140, 420, 160, 150]);
  buildDashboard_(ss);
  ss.setActiveSheet(ss.getSheetByName(DASHBOARD_SHEET));
  ['Sheet1', 'Feuille 1', 'Hoja 1'].forEach(function (n) {
    var s = ss.getSheetByName(n);
    if (s && s.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s);
  });
}

function makeSheet_(ss, name, headers, widths) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  sh.getRange(1, 1, 1, headers.length).setValues([headers]).setFontWeight('bold')
    .setBackground('#49352B').setFontColor('#FFFFFF').setWrap(true);
  sh.setFrozenRows(1);
  widths.forEach(function (w, i) { sh.setColumnWidth(i + 1, w * 1.4); });
  if (DATASET !== 'LIVE') sh.setTabColor('#C0392B');
  return sh;
}

function buildDashboard_(ss) {
  var sh = ss.getSheetByName(DASHBOARD_SHEET) || ss.insertSheet(DASHBOARD_SHEET, 0);
  sh.clear();
  sh.setTabColor('#F9C63D');
  sh.setColumnWidth(1, 430);
  sh.setColumnWidth(2, 110);
  sh.setColumnWidth(3, 110);
  sh.setColumnWidth(4, 260);

  var Q = "'" + QUIZ_SHEET + "'!";
  var F = "'" + FEEDBACK_SHEET + "'!";
  var A = "'" + ANSWER_SHEET + "'!";
  var rows = [];
  var r = 1;
  function put(values) { rows.push({ row: r, values: values }); r++; }
  function section(title) { rows.push({ row: r, values: [title], section: true }); r++; }

  put(['WHICH MESS PERSONALITY ARE YOU? · Research dashboard', 'DATASET: ' + DATASET]);
  put(['Updates live. Reflection and intention are SELF-REPORTED. They are not proof that food waste fell.']);
  r++;
  section('HEADLINE NUMBERS');
  var kStart = r;
  put(['Total quiz participants (unique response IDs)', '=COUNTUNIQUE(' + Q + 'A2:A)']);
  put(['Total completed quizzes', '=COUNTIF(' + Q + 'D2:D,"Yes")']);
  put(['Feedback forms submitted', '=COUNTA(' + F + 'A2:A)']);
  put(['Feedback response rate', '=IFERROR(B' + (kStart + 2) + '/B' + kStart + ',0)']);
  var mostCommonRow = r;
  put(['Most common personality', '']);
  put(['% who said the quiz made them think about portions ("Yes, definitely!" or "A little.")',
    '=IFERROR((COUNTIF(' + F + 'B2:B,"Yes, definitely!")+COUNTIF(' + F + 'B2:B,"A little."))/B' + (kStart + 2) + ',0)']);
  put(['   …of which strongly ("Yes, definitely!")', '=IFERROR(COUNTIF(' + F + 'B2:B,"Yes, definitely!")/B' + (kStart + 2) + ',0)']);
  put(['% who intend to change their portion-taking ("Yes, definitely." or "Maybe, I\'ll try.")',
    '=IFERROR((COUNTIF(' + F + 'C2:C,"Yes, definitely.")+COUNTIF(' + F + 'C2:C,"Maybe, I\'ll try."))/B' + (kStart + 2) + ',0)']);
  put(['   …of which strongly ("Yes, definitely.")', '=IFERROR(COUNTIF(' + F + 'C2:C,"Yes, definitely.")/B' + (kStart + 2) + ',0)']);
  put(['Average time to finish the quiz (seconds)', '=IFERROR(ROUND(AVERAGE(' + Q + 'L2:L)),0)']);
  var pctRows = [kStart + 3, kStart + 5, kStart + 6, kStart + 7, kStart + 8];
  r++;

  section('STUDENTS PER PERSONALITY');
  put(['Personality', 'Students', 'Share', 'Bar']);
  var pStart = r;
  PERSONALITIES.forEach(function (p) {
    put([p, '=COUNTIF(' + Q + 'E2:E,A' + r + ')', '=IFERROR(B' + r + '/SUM(B$' + pStart + ':B$' + (pStart + 4) + '),0)',
      '=REPT("█",ROUND(C' + r + '*30))']);
  });
  var pEnd = r - 1;
  rows.push({ row: mostCommonRow, values: ['Most common personality',
    '=IF(MAX(B' + pStart + ':B' + pEnd + ')=0,"-",INDEX(A' + pStart + ':A' + pEnd + ',MATCH(MAX(B' + pStart + ':B' + pEnd + '),B' + pStart + ':B' + pEnd + ',0)))'] });
  r++;

  function dist(title, options, col) {
    section(title);
    put(['Answer', 'Responses', 'Share', 'Bar']);
    var s = r;
    options.forEach(function (o) {
      put([o, '=COUNTIF(' + F + col + '2:' + col + ',A' + r + ')', '=IFERROR(B' + r + '/SUM(B$' + s + ':B$' + (s + options.length - 1) + '),0)',
        '=REPT("█",ROUND(C' + r + '*30))']);
    });
    r++;
    return s;
  }
  var d1 = dist('REFLECTION: did discovering your personality make you think about how much you take?', REFLECTION, 'B');
  var d2 = dist('INTENTION: will you try changing your portion-taking at your next meal?', INTENTION, 'C');

  section('NEXT-MEAL PLANS (free text): common themes, case-insensitive');
  put(['Plans written', '=COUNTIF(' + F + 'D2:D,"?*")']);
  [['Smaller first serving', 'small'], ['Taking less', 'less'], ['Going back for seconds', 'second'], ['Tasting first', 'tast'],
    ['Checking own hunger', 'hung'], ['Not copying friends', 'friend'], ['Finishing the plate', 'finish'], ['Rice / dal', 'rice'],
    ['Choosing fewer dishes', 'choose']].forEach(function (t) {
    put([t[0] + ' ("' + t[1] + '")', '=COUNTIF(' + F + 'D2:D,"*' + t[1] + '*")']);
  });
  r++;

  section('ANSWER DISTRIBUTION PER QUESTION (updates automatically)');
  var qRow = r;
  put(['=QUERY(' + A + 'A1:E,"select B, D, count(A) where A is not null group by B, D order by B, count(A) desc label B \'Question\', D \'Answer\', count(A) \'Times chosen\'",1)']);

  rows.forEach(function (x) {
    var range = sh.getRange(x.row, 1, 1, x.values.length);
    range.setValues([x.values]);
    if (x.section) {
      sh.getRange(x.row, 1, 1, 4).setBackground('#49352B').setFontColor('#FFFFFF').setFontWeight('bold');
    }
  });
  sh.getRange(1, 1).setFontSize(16).setFontWeight('bold');
  sh.getRange(1, 2).setFontWeight('bold').setFontColor(DATASET === 'LIVE' ? '#2F6B38' : '#C0392B');
  sh.getRange(2, 1).setFontStyle('italic').setFontColor('#6B5446');
  pctRows.forEach(function (row) { sh.getRange(row, 2).setNumberFormat('0%'); });
  sh.getRange(pStart, 3, 5, 1).setNumberFormat('0%');
  sh.getRange(d1, 3, 4, 1).setNumberFormat('0%');
  sh.getRange(d2, 3, 4, 1).setNumberFormat('0%');
  sh.getRange(kStart, 2, 10, 1).setFontWeight('bold');
  sh.getRange(qRow, 1).setNote('Columns: Question number · Answer · Times chosen');
}
