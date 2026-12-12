# Connecting the quiz to Excel (OneDrive + Power Automate)

**Status:** the website, the secure `/api/submit` endpoint and the workbook are built and tested.
**Not connected yet:** the Power Automate flow. It needs *your* Microsoft account, so you have to create it.
Until you do, the live site will honestly say *"Response collection isn't switched on yet"*.
It will never pretend data was saved.

```
Student's phone ──► /api/submit (Vercel, holds the secret flow URL)
                       │  validates, recalculates the result, removes personal info
                       ▼
              Power Automate flow ("When an HTTP request is received")
                       │  skips duplicates, adds rows
                       ▼
     Mess-Personality-Research-LIVE.xlsx on OneDrive (Excel tables)
                       │
                       └─► Dashboard sheet updates by itself
```

---

## 0. Check the licence first ⚠️

| Piece | Licence it needs |
|---|---|
| **"When an HTTP request is received"** trigger | **Premium** connector. Needs a Power Automate Premium licence (or Power Apps/Dynamics licence that includes it), **or** the free **Power Automate Premium trial** (~90 days, started from make.powerautomate.com if your university allows self-service trials). |
| Excel Online (Business) actions | Standard. Included with Microsoft 365 work/school accounts. |
| Workbook location | **OneDrive for Business or SharePoint** (your FLAME Microsoft 365 account). Personal OneDrive (outlook.com) won't work with the Business connector. |

Most student Microsoft 365 (A1/A3/A5) licences include **standard** connectors only, so the HTTP trigger
usually needs the **trial** or a licence from FLAME IT. A 90-day trial covers a typical campaign + analysis.
If you get "This flow uses premium connectors", that's this. Ask IT or start the trial.

> **If Premium isn't possible:** the server just POSTs JSON to whatever URL is in `POWER_AUTOMATE_URL`.
> Any HTTPS webhook that accepts JSON works without code changes (e.g. a Google Apps Script web app writing to a
> Google Sheet that you later download as .xlsx). The JSON format is in `docs/power-automate-request-schema.json`.
> A direct Microsoft Graph integration is also possible but needs an Azure app registration with admin consent,
> which universities rarely grant to students.

---

## 1. Upload the workbook

1. In this project, run `npm run workbook` (already done: files are in `excel/`).
2. Upload **`excel/Mess-Personality-Research-LIVE.xlsx`** to your FLAME OneDrive, e.g. folder `Behaviour Design/`.
3. *(Recommended)* Also upload **`Mess-Personality-Research-TEST.xlsx`** for testing. Real and test data never mix.
4. Don't rename the tables: `QuizResponses`, `IndividualAnswers`, `BehaviouralFeedback`.
   Don't type into those sheets. Rows are added by the flow.

Open `excel/Mess-Personality-SAMPLE-DEMO.xlsx` locally to see what the dashboard looks like with 80 simulated
(clearly labelled SAMPLE) responses.

## 2. Create the flow

Go to **make.powerautomate.com** → **Create** → **Instant cloud flow** → *Skip* →
search trigger **"When an HTTP request is received"**.

### 2.1 Trigger
- **Who can trigger the flow?** → `Anyone` (our server calls it without a Microsoft login; it's protected by the
  secret URL **and** the `x-flow-key` check below).
- **Method:** `POST`
- **Request Body JSON Schema:** paste the contents of `docs/power-automate-request-schema.json`.

### 2.2 Security check (recommended)
Add **Condition**:
- `triggerOutputs()?['headers']?['x-flow-key']` **is equal to** `<the same value as FLOW_SHARED_SECRET>`
- **and** `triggerBody()?['dataset']` **is equal to** `LIVE` (use `TEST` in the test flow)

In **If no**: add **Response** (Status `401`, Body `{"status":"rejected"}`) then **Terminate** (Cancelled).
Put everything below inside **If yes**.

### 2.3 Has this Response ID already been stored? (duplicate protection)
1. **Excel Online (Business) → List rows present in a table**
   Location `OneDrive for Business` · Document Library `OneDrive` · File = your LIVE workbook · Table `QuizResponses`.
   Open the action's **Settings** → turn **Pagination** on, threshold `5000`.
2. **Data Operation → Filter array**
   - From: `value` (from *List rows present in a table*)
   - Condition (advanced mode): `@equals(item()?['Response ID'], triggerBody()?['responseId'])`
3. **Condition**: `length(body('Filter_array'))` **is equal to** `0`

### 2.4 If it's new → add the quiz rows (inside *If yes* of 2.3)
1. **Add a row into a table** → table `QuizResponses`, map:

   | Column | Dynamic content |
   |---|---|
   | Response ID | `responseId` |
   | Submission Date | `submissionDate` |
   | Submission Time | `submissionTime` |
   | Quiz Completed | `quizCompleted` |
   | Personality Result | `personalityResult` |
   | Optimist Score | `optimistScore` |
   | Food Collector Score | `foodCollectorScore` |
   | Copycat Score | `copycatScore` |
   | Overestimator Score | `overestimatorScore` |
   | Experimentalist Score | `experimentalistScore` |
   | Feedback Submitted | `feedbackSubmitted` |
   | Quiz Duration (sec) | `quizDurationSec` |

2. **Apply to each** over `answers` (Settings → Concurrency control **on**, degree `8`, so it's faster) →
   **Add a row into a table** → table `IndividualAnswers`:

   | Column | Value |
   |---|---|
   | Response ID | `items('Apply_to_each')?['responseId']` |
   | Question Number | `items('Apply_to_each')?['questionNumber']` |
   | Question Text | `items('Apply_to_each')?['questionText']` |
   | Selected Answer | `items('Apply_to_each')?['selectedAnswer']` |
   | Answer Category / Score Mapping | `items('Apply_to_each')?['scoreMapping']` |

### 2.5 Feedback (after the 2.3 condition, still inside the security *If yes*)
**Condition** `triggerBody()?['phase']` **is equal to** `feedback` → in *If yes*:
1. **List rows present in a table** → table `BehaviouralFeedback` (pagination on, 5000)
2. **Filter array** → `@equals(item()?['Response ID'], triggerBody()?['responseId'])`
3. **Condition** `length(body('Filter_array_2'))` **is equal to** `0` → *If yes*:
   - **Add a row into a table** → `BehaviouralFeedback`:
     Response ID = `triggerBody()?['feedback']?['responseId']`,
     Reflection Response = `…['reflection']`, Intention to Change = `…['intention']`,
     Behaviour Change Plan = `…['plan']`, Feedback Submission Date = `…['feedbackDate']`,
     Personality Result = `…['personalityResult']`
   - **Update a row** → table `QuizResponses`, Key Column `Response ID`,
     Key Value `responseId`, **Feedback Submitted** = `Yes`

### 2.6 Reply (last step, inside the security *If yes*, after everything else)
**Response** → Status `200`, Body `{"status":"stored"}`.

The website shows the thank-you screen only after this 200 arrives. If any Excel action fails, the flow
fails, our server gets an error and the student sees an honest "not saved yet, try again" message.

**Save** the flow, reopen the trigger and copy the **HTTP URL**. It contains `sig=...`, so treat it like a password.

## 3. Give the URL to the server (never to the browser)

In **Vercel → Project → Settings → Environment Variables**:

| Name | Production | Preview |
|---|---|---|
| `DATA_MODE` | `live` | `test` |
| `POWER_AUTOMATE_URL` | URL of the **LIVE** flow | *(leave empty)* |
| `POWER_AUTOMATE_TEST_URL` | *(optional)* | URL of the **TEST** flow |
| `FLOW_SHARED_SECRET` | a long random string | same or another |
| `ALLOWED_ORIGIN` | `https://<your-domain>` | *(leave empty)* |
| `VITE_PUBLIC_URL` | `https://<your-domain>` | *(optional)* |

Make the TEST flow by **Save As** on the LIVE flow, then point every Excel action at the TEST workbook and
change the dataset check to `TEST`.

Redeploy after changing variables.

## 4. Prove it works (don't skip)

1. Open a **Preview** deployment (DATA_MODE=`test`) → take the quiz → submit feedback.
   You should see the black **"Test mode"** badge, and rows in the **TEST** workbook (8 answer rows + 1 quiz row + 1 feedback row).
2. Press *Submit* twice quickly / refresh and resubmit → still only **one** set of rows (duplicate check).
3. Temporarily turn the flow **off** → submit → the site must show *"NOT saved yet"* (and no thank-you screen).
   Turn it back on.
4. On **Production**, do one real run, check it lands in the **LIVE** workbook, then delete that one test row
   from all three sheets before you start the campaign.

## Limits worth knowing
- Excel connector throttling is roughly 100 calls/minute per connection. Each completed quiz uses ~12 calls,
  so a burst of ~8+ students in the same minute gets queued. Power Automate retries automatically;
  the student may wait longer. For a campus poster campaign this is normally fine.
- Dashboard formulas cover 5,000 quiz rows. Regenerate with a larger `WORKBOOK_MAX_ROWS` if you expect more.
- Times are Indian Standard Time (set by the server).
