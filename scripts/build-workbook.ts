/**
 * Generates the research workbooks in /excel:
 *
 *   Mess-Personality-Research-LIVE.xlsx   empty, for real responses (upload to OneDrive)
 *   Mess-Personality-Research-TEST.xlsx   empty, for test/preview submissions
 *   Mess-Personality-SAMPLE-DEMO.xlsx     filled with simulated, clearly-labelled
 *                                         sample rows so you can see the dashboard working
 *
 * Run:  npm run workbook
 *
 * The three data sheets are real Excel TABLES (QuizResponses, IndividualAnswers,
 * BehaviouralFeedback). Power Automate's "Add a row into a table" needs tables.
 * The Dashboard uses plain COUNTIF/COUNTIFS/SUMPRODUCT formulas over fixed
 * ranges, so it recalculates instantly in Excel desktop AND Excel Online as rows arrive.
 */
import ExcelJS from 'exceljs';
import { mkdir } from 'node:fs/promises';
import path from 'node:path';
import { PERSONALITY_LIST } from '../src/quiz/personalities.js';
import { QUESTIONS } from '../src/quiz/questions.js';
import { INTENTION_OPTIONS, REFLECTION_OPTIONS } from '../src/quiz/feedback.js';
import { buildRecord, type CleanSubmission } from '../src/quiz/record.js';

const OUT = path.resolve(import.meta.dirname, '..', 'excel');
const MAX = Number(process.env.WORKBOOK_MAX_ROWS ?? 5000); // rows covered by dashboard formulas (quiz + feedback sheets)
const MAX_ANS = MAX * QUESTIONS.length;

const BROWN = 'FF49352B';
const CREAM = 'FFFFF8E9';
const YELLOW = 'FFF9C63D';

export const QUIZ_COLUMNS = [
  'Response ID',
  'Submission Date',
  'Submission Time',
  'Quiz Completed',
  'Personality Result',
  'Optimist Score',
  'Food Collector Score',
  'Copycat Score',
  'Overestimator Score',
  'Experimentalist Score',
  'Feedback Submitted',
  'Quiz Duration (sec)',
] as const;
export const ANSWER_COLUMNS = ['Response ID', 'Question Number', 'Question Text', 'Selected Answer', 'Answer Category / Score Mapping'] as const;
export const FEEDBACK_COLUMNS = [
  'Response ID',
  'Reflection Response',
  'Intention to Change',
  'Behaviour Change Plan',
  'Feedback Submission Date',
  'Personality Result',
] as const;

type Rec = ReturnType<typeof buildRecord>;

function headerStyle(row: ExcelJS.Row) {
  row.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  row.alignment = { vertical: 'middle', wrapText: true };
}

function addDataSheet(
  wb: ExcelJS.Workbook,
  sheetName: string,
  tableName: string,
  columns: readonly string[],
  rows: (string | number | null)[][],
  widths: number[],
  theme: string,
) {
  const ws = wb.addWorksheet(sheetName, { views: [{ state: 'frozen', ySplit: 1 }] });
  ws.addTable({
    name: tableName,
    ref: 'A1',
    headerRow: true,
    style: { theme: theme as 'TableStyleMedium2', showRowStripes: true },
    columns: columns.map((name) => ({ name, filterButton: true })),
    // Excel tables always hold at least one row; an empty one is left for Power Automate to append after.
    rows: rows.length ? rows : [columns.map(() => null)],
  });
  widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));
  headerStyle(ws.getRow(1));
  ws.getRow(1).height = 30;
  return ws;
}

function buildDashboard(wb: ExcelJS.Workbook, dataset: string) {
  const ws = wb.addWorksheet('Dashboard', { properties: { tabColor: { argb: YELLOW } } });
  ws.getColumn(1).width = 58;
  ws.getColumn(2).width = 16;
  ws.getColumn(3).width = 52;
  ws.getColumn(4).width = 12;
  ws.getColumn(5).width = 12;
  ws.getColumn(6).width = 34;

  const Q = (col: string) => `'Quiz Responses'!$${col}$2:$${col}$${MAX + 1}`;
  const F = (col: string) => `'Behavioural Feedback'!$${col}$2:$${col}$${MAX + 1}`;
  const A = (col: string) => `'Individual Answers'!$${col}$2:$${col}$${MAX_ANS + 1}`;

  let r = 1;
  const title = ws.getCell(`A${r}`);
  title.value = 'WHICH MESS PERSONALITY ARE YOU? · Research dashboard';
  title.font = { bold: true, size: 18, color: { argb: BROWN } };
  ws.getCell(`C${r}`).value = `DATASET: ${dataset}`;
  ws.getCell(`C${r}`).font = { bold: true, size: 14, color: { argb: dataset === 'LIVE' ? 'FF2F6B38' : 'FFC0392B' } };
  r++;
  ws.getCell(`A${r}`).value =
    'Updates automatically as new rows arrive. Reflection and intention are SELF-REPORTED measures. They are not evidence that food waste actually fell.';
  ws.getCell(`A${r}`).font = { italic: true, color: { argb: 'FF6B5446' } };
  r += 2;

  const section = (text: string) => {
    const c = ws.getCell(`A${r}`);
    c.value = text;
    c.font = { bold: true, size: 13, color: { argb: 'FFFFFFFF' } };
    ws.getRow(r).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BROWN } };
    for (const col of ['A', 'B', 'C', 'D', 'E', 'F']) ws.getCell(`${col}${r}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: BROWN } };
    r++;
  };
  const kpi = (label: string, formula: string, fmt?: string) => {
    ws.getCell(`A${r}`).value = label;
    const c = ws.getCell(`B${r}`);
    c.value = { formula };
    c.font = { bold: true, size: 13 };
    if (fmt) c.numFmt = fmt;
    r++;
    return `B${r - 1}`;
  };

  // ── headline numbers ──
  section('HEADLINE NUMBERS');
  const participants = kpi(
    'Total quiz participants (unique response IDs)',
    `SUMPRODUCT((${Q('A')}<>"")/COUNTIF(${Q('A')},${Q('A')}&""))`,
    '0',
  );
  kpi('Total completed quizzes', `COUNTIF(${Q('D')},"Yes")`, '0');
  const fbCount = kpi('Feedback forms submitted', `COUNTA(${F('A')})`, '0');
  kpi('Feedback response rate', `IFERROR(${fbCount}/${participants},0)`, '0%');
  const mostCommonRow = r;
  kpi('Most common personality', '""'); // filled below once the table position is known
  kpi(
    '% who said the quiz made them think about portions ("Yes, definitely!" or "A little.")',
    `IFERROR((COUNTIF(${F('B')},"${REFLECTION_OPTIONS[0]}")+COUNTIF(${F('B')},"${REFLECTION_OPTIONS[1]}"))/${fbCount},0)`,
    '0%',
  );
  kpi('   …of which strongly ("Yes, definitely!")', `IFERROR(COUNTIF(${F('B')},"${REFLECTION_OPTIONS[0]}")/${fbCount},0)`, '0%');
  kpi(
    '% who intend to change their portion-taking ("Yes, definitely." or "Maybe, I\'ll try.")',
    `IFERROR((COUNTIF(${F('C')},"${INTENTION_OPTIONS[0]}")+COUNTIF(${F('C')},"${INTENTION_OPTIONS[1]}"))/${fbCount},0)`,
    '0%',
  );
  kpi('   …of which strongly ("Yes, definitely.")', `IFERROR(COUNTIF(${F('C')},"${INTENTION_OPTIONS[0]}")/${fbCount},0)`, '0%');
  kpi('Average time to finish the quiz (seconds)', `IFERROR(AVERAGE(${Q('L')}),0)`, '0');
  r++;

  // ── personalities ──
  section('STUDENTS PER PERSONALITY');
  const head = ws.getRow(r);
  head.values = ['Personality', 'Students', 'Next-meal challenge given', 'Share', 'Thought about it*', 'Bar'];
  head.font = { bold: true };
  r++;
  const pStart = r;
  for (const p of PERSONALITY_LIST) {
    ws.getCell(`A${r}`).value = p.name;
    ws.getCell(`A${r}`).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF' + p.color.soft.slice(1) } };
    ws.getCell(`B${r}`).value = { formula: `COUNTIF(${Q('E')},A${r})` };
    ws.getCell(`C${r}`).value = p.challenge;
    ws.getCell(`C${r}`).alignment = { wrapText: true, vertical: 'top' };
    ws.getCell(`D${r}`).value = { formula: `IFERROR(B${r}/SUM($B$${pStart}:$B$${pStart + 4}),0)` };
    ws.getCell(`D${r}`).numFmt = '0%';
    ws.getCell(`E${r}`).value = {
      formula: `IFERROR((COUNTIFS(${F('F')},A${r},${F('B')},"${REFLECTION_OPTIONS[0]}")+COUNTIFS(${F('F')},A${r},${F('B')},"${REFLECTION_OPTIONS[1]}"))/COUNTIF(${F('F')},A${r}),"-")`,
    };
    ws.getCell(`E${r}`).numFmt = '0%';
    ws.getCell(`F${r}`).value = { formula: `REPT("█",ROUND(D${r}*30,0))` };
    ws.getCell(`F${r}`).font = { color: { argb: 'FF' + p.color.deep.slice(1) } };
    ws.getRow(r).height = 32;
    r++;
  }
  const pEnd = r - 1;
  ws.getCell(`B${mostCommonRow}`).value = {
    formula: `IF(MAX(B${pStart}:B${pEnd})=0,"-",INDEX(A${pStart}:A${pEnd},MATCH(MAX(B${pStart}:B${pEnd}),B${pStart}:B${pEnd},0)))`,
  };
  ws.getCell(`A${r}`).value = '*Share of that personality\'s feedback respondents answering "Yes, definitely!" or "A little."';
  ws.getCell(`A${r}`).font = { italic: true, size: 9, color: { argb: 'FF6B5446' } };
  r += 2;

  // ── feedback distributions ──
  const distribution = (titleText: string, options: readonly string[], col: string) => {
    section(titleText);
    ws.getRow(r).values = ['Answer', 'Responses', '', 'Share', '', 'Bar'];
    ws.getRow(r).font = { bold: true };
    r++;
    const start = r;
    for (const o of options) {
      ws.getCell(`A${r}`).value = o;
      ws.getCell(`B${r}`).value = { formula: `COUNTIF(${F(col)},A${r})` };
      ws.getCell(`D${r}`).value = { formula: `IFERROR(B${r}/SUM($B$${start}:$B$${start + options.length - 1}),0)` };
      ws.getCell(`D${r}`).numFmt = '0%';
      ws.getCell(`F${r}`).value = { formula: `REPT("█",ROUND(D${r}*30,0))` };
      r++;
    }
    r++;
  };
  distribution('REFLECTION: "Did discovering your mess personality make you think about how much food you usually take?"', REFLECTION_OPTIONS, 'B');
  distribution('INTENTION: "Do you think you\'ll try changing your portion-taking habits during your next meal?"', INTENTION_OPTIONS, 'C');

  // ── plans ──
  section('BEHAVIOUR-CHANGE PLANS (free text): common themes');
  ws.getRow(r).values = ['Theme (keyword searched, case-insensitive)', 'Mentions', 'Example of what it catches'];
  ws.getRow(r).font = { bold: true };
  r++;
  ws.getCell(`A${r}`).value = 'Plans written (non-empty)';
  // ROWS - COUNTBLANK: COUNTBLANK also treats empty-text cells ("") as blank
  ws.getCell(`B${r}`).value = { formula: `ROWS(${F('D')})-COUNTBLANK(${F('D')})` };
  r++;
  const themes: [string, string, string][] = [
    ['Smaller first serving: "small"', 'small', 'take a smaller portion'],
    ['Taking less: "less"', 'less', 'less rice'],
    ['Going back for seconds: "second"', 'second', 'go back for seconds'],
    ['Tasting first: "tast"', 'tast', 'taste before taking'],
    ['Checking own hunger: "hung"', 'hung', 'check how hungry I am'],
    ['Not copying friends: "friend"', 'friend', 'not copy my friends'],
    ['Finishing the plate: "finish"', 'finish', 'finish what I take'],
    ['Rice / dal portions: "rice"', 'rice', 'one scoop of rice'],
    ['Choosing fewer dishes: "choose"', 'choose', 'choose 2 dishes'],
  ];
  for (const [label, kw, ex] of themes) {
    ws.getCell(`A${r}`).value = label;
    ws.getCell(`B${r}`).value = { formula: `COUNTIF(${F('D')},"*${kw}*")` };
    ws.getCell(`C${r}`).value = ex;
    r++;
  }
  ws.getCell(`A${r}`).value = 'Tip: read the plans themselves in the Behavioural Feedback sheet. Add your own keyword rows by copying a row above.';
  ws.getCell(`A${r}`).font = { italic: true, size: 9, color: { argb: 'FF6B5446' } };
  r += 2;

  // ── individual answer distribution ──
  section('ANSWER DISTRIBUTION PER QUESTION');
  ws.getRow(r).values = ['Question / answer', 'Times chosen', 'Score mapping', 'Share', '', 'Bar'];
  ws.getRow(r).font = { bold: true };
  r++;
  QUESTIONS.forEach((q, qi) => {
    const qc = ws.getCell(`A${r}`);
    qc.value = `Q${qi + 1}. ${q.text}`;
    qc.font = { bold: true };
    qc.alignment = { wrapText: true };
    ws.getRow(r).height = 32;
    r++;
    const start = r;
    for (const o of q.options) {
      ws.getCell(`A${r}`).value = o.label;
      ws.getCell(`A${r}`).alignment = { indent: 1, wrapText: true };
      ws.getCell(`B${r}`).value = { formula: `COUNTIFS(${A('B')},${qi + 1},${A('D')},A${r})` };
      ws.getCell(`C${r}`).value = Object.entries(o.points)
        .map(([id, v]) => `${PERSONALITY_LIST.find((p) => p.id === id)!.name} +${v}`)
        .join(', ');
      ws.getCell(`D${r}`).value = { formula: `IFERROR(B${r}/SUM($B$${start}:$B$${start + 3}),0)` };
      ws.getCell(`D${r}`).numFmt = '0%';
      ws.getCell(`F${r}`).value = { formula: `REPT("█",ROUND(D${r}*30,0))` };
      r++;
    }
  });
}

function buildAbout(wb: ExcelJS.Workbook, dataset: string) {
  const ws = wb.addWorksheet('About');
  ws.getColumn(1).width = 30;
  ws.getColumn(2).width = 110;
  const lines: [string, string][] = [
    ['Workbook', `Which Mess Personality Are You? · ${dataset} dataset`],
    ['Purpose', 'Anonymous responses for a Behaviour Design project at FLAME University on portion-taking and food waste.'],
    ['Data source', 'Rows are added automatically by a Power Automate flow called from the quiz website (/api/submit). Do not type into the data tables.'],
    ['Quiz Responses', 'One row per completed quiz. Scores are recalculated on the server; ties are broken as documented in src/quiz/scoring.ts.'],
    ['Individual Answers', 'Eight rows per completed quiz: one per question, with the chosen answer and its score mapping.'],
    ['Behavioural Feedback', 'One row per submitted feedback form, linked by Response ID. "Personality Result" is repeated here for easy cross-tabs.'],
    ['Reflection', 'Measures awareness ("did it make you think?"). SELF-REPORT.'],
    ['Intention to Change', 'Measures intention ("will you try?"). SELF-REPORT. Not proof that behaviour or waste changed; use a follow-up survey after a real meal for that.'],
    ['Times', 'Indian Standard Time (Asia/Kolkata), set by the server.'],
    ['Privacy', 'No names, emails, phone numbers or student IDs are collected. Emails/phone numbers typed in the free-text box are replaced with [removed].'],
    ['Duplicates', 'The flow skips a Response ID that already exists. The dashboard also counts unique Response IDs.'],
  ];
  if (dataset !== 'LIVE') lines.unshift(['⚠ WARNING', `This is the ${dataset} workbook. Never mix these rows with real research data.`]);
  lines.forEach(([k, v], i) => {
    ws.getCell(`A${i + 1}`).value = k;
    ws.getCell(`A${i + 1}`).font = { bold: true };
    ws.getCell(`B${i + 1}`).value = v;
    ws.getCell(`B${i + 1}`).alignment = { wrapText: true, vertical: 'top' };
  });
}

async function makeWorkbook(dataset: 'LIVE' | 'TEST' | 'SAMPLE', records: Rec[], file: string) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Mess Personality quiz';
  wb.created = new Date();
  wb.calcProperties.fullCalcOnLoad = true;

  buildDashboard(wb, dataset);

  const quizRows = records.map((x) => [
    x.responseId, x.submissionDate, x.submissionTime, x.quizCompleted, x.personalityResult,
    x.optimistScore, x.foodCollectorScore, x.copycatScore, x.overestimatorScore, x.experimentalistScore,
    x.feedbackSubmitted, x.quizDurationSec,
  ]);
  const answerRows = records.flatMap((x) => x.answers.map((a) => [a.responseId, a.questionNumber, a.questionText, a.selectedAnswer, a.scoreMapping]));
  const fbRows = records
    .filter((x) => x.feedback)
    .map((x) => [x.feedback!.responseId, x.feedback!.reflection, x.feedback!.intention, x.feedback!.plan, x.feedback!.feedbackDate, x.feedback!.personalityResult]);

  addDataSheet(wb, 'Quiz Responses', 'QuizResponses', QUIZ_COLUMNS, quizRows, [40, 15, 14, 13, 22, 11, 13, 11, 13, 14, 13, 13], 'TableStyleMedium3');
  addDataSheet(wb, 'Individual Answers', 'IndividualAnswers', ANSWER_COLUMNS, answerRows, [40, 11, 60, 60, 40], 'TableStyleMedium7');
  addDataSheet(wb, 'Behavioural Feedback', 'BehaviouralFeedback', FEEDBACK_COLUMNS, fbRows, [40, 20, 20, 60, 22, 22], 'TableStyleMedium4');
  buildAbout(wb, dataset);

  if (dataset !== 'LIVE') {
    for (const ws of wb.worksheets) ws.properties.tabColor = { argb: 'FFC0392B' };
  }
  wb.getWorksheet('Dashboard')!.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: CREAM } };

  await wb.xlsx.writeFile(path.join(OUT, file));
  console.log('wrote', path.join('excel', file), `(${records.length} sample responses)`);
}

/* ── simulated sample data (clearly labelled, never real) ── */
function simulate(n: number): Rec[] {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const plans = [
    'Take a smaller first serving of rice',
    'Taste the new dish before taking a full portion',
    'Check if I am actually hungry instead of copying friends',
    'Go back for seconds instead of piling up',
    'Choose my 2 favourite dishes',
    'Take less dal',
    '',
    '',
  ];
  const out: Rec[] = [];
  for (let i = 0; i < n; i++) {
    // each simulated student leans toward one personality
    const lean = PERSONALITY_LIST[Math.floor(rand() * 5)].id;
    const answers: Record<string, string> = {};
    for (const q of QUESTIONS) {
      const preferred = q.options.find((o) => (o.points[lean] ?? 0) >= 2);
      answers[q.id] = preferred && rand() < 0.6 ? preferred.id : q.options[Math.floor(rand() * 4)].id;
    }
    const giveFeedback = rand() < 0.75;
    const sub: CleanSubmission = {
      responseId: `00000000-0000-4000-8000-${String(i + 1).padStart(12, '0')}`,
      phase: giveFeedback ? 'feedback' : 'quiz',
      answers,
      feedback: giveFeedback
        ? {
            reflection: REFLECTION_OPTIONS[Math.min(3, Math.floor(rand() * rand() * 4.5))],
            intention: INTENTION_OPTIONS[Math.min(3, Math.floor(rand() * rand() * 4.5))],
            plan: plans[Math.floor(rand() * plans.length)],
          }
        : null,
      durationSec: 50 + Math.floor(rand() * 70),
    };
    const rec = buildRecord(sub, 'test');
    rec.responseId = `SAMPLE-${String(i + 1).padStart(4, '0')}`;
    rec.answers.forEach((a) => (a.responseId = rec.responseId));
    if (rec.feedback) rec.feedback.responseId = rec.responseId;
    out.push(rec);
  }
  return out;
}

await mkdir(OUT, { recursive: true });
await makeWorkbook('LIVE', [], 'Mess-Personality-Research-LIVE.xlsx');
await makeWorkbook('TEST', [], 'Mess-Personality-Research-TEST.xlsx');
await makeWorkbook('SAMPLE', simulate(80), 'Mess-Personality-SAMPLE-DEMO.xlsx');
