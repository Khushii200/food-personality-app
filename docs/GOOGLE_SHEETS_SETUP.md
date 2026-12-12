# Collecting responses in Google Sheets (free)

The live site (GitHub Pages) sends each response straight to a small Google Apps
Script attached to your Google Sheet. It costs nothing and needs no paid licence.
At the end you can download the sheet as an Excel file (**File → Download → Microsoft Excel**).

Time needed: about 10 minutes.

## 1. Make the sheet and paste the script

1. Go to <https://sheets.new> (signed in with the Google account that should own the data).
2. Name it, for example **Mess Personality Research LIVE**.
3. Click **Extensions → Apps Script**. A code editor opens in a new tab.
4. Delete everything in `Code.gs` and paste the whole of
   [`google-apps-script/Code.gs`](../google-apps-script/Code.gs) from this repository.
5. Click the 💾 **Save** icon.

## 2. Create the sheets (run `setup` once)

1. In the toolbar function menu, choose **setup**, then click **▶ Run**.
2. Google asks for permission: **Review permissions → choose your account →
   Advanced → Go to (project name) (unsafe) → Allow**.
   ("Unsafe" only means Google hasn't reviewed your own script. It only gets
   access to this one spreadsheet.)
3. Back in the sheet you now have: **Dashboard**, **Quiz Responses**,
   **Individual Answers** and **Behavioural Feedback**.

## 3. Publish it as a web app

1. In Apps Script: **Deploy → New deployment**.
2. Click the ⚙️ next to "Select type" → **Web app**.
3. Set these:
   - **Execute as:** *Me*
   - **Who has access:** *Anyone* (students aren't signed in, so this is required. They can only *add* a
     response through the script; they can't open or read the sheet.)
4. **Deploy**, then copy the **Web app URL**. It looks like
   `https://script.google.com/macros/s/AKfy…/exec`.
5. Optional check: open that URL in a browser. You should see
   `{"ok":true,"status":"Mess Personality collector is running","dataset":"LIVE"}`.

## 4. Connect the website

1. On GitHub open the repository → **Settings → Secrets and variables → Actions → Variables tab**.
2. **New repository variable**: Name `SUBMIT_URL`, Value = the Web app URL. Save.
3. Go to **Actions → Deploy to GitHub Pages → Run workflow** (or push any change).
4. About a minute later, do one full test on the live site, including feedback, and check rows appear in the sheet.

## 5. Keep test data separate

Your own test runs will land in the sheet. Before sharing the QR code, either:
- delete the test rows (from all three response sheets, matching Response ID), or
- note their Response IDs and exclude them in your analysis.

For lots of testing, make a second copy with `var DATASET = 'TEST';` at the top of the
script (its tabs turn red) and point `SUBMIT_URL` at it while you test, then switch back.

## If you edit the script later

Use **Deploy → Manage deployments → ✏️ Edit → Version: New version → Deploy**.
This keeps the same URL. A *New deployment* creates a different URL, which you would
have to paste into `SUBMIT_URL` again.

## What the script guarantees

- **Honest success:** the site only shows "thank you" after the script confirms the rows were written.
- **No duplicates:** a Response ID already in the sheet is not written twice, even if a phone retries.
- **Validation:** wrong shapes, unknown answers, impossible scores and non-JSON input are rejected.
- **Safety:** text that starts with `=`, `+`, `-` or `@` is stored as plain text, never run as a formula.
  Emails, phone numbers and links in the free-text plan are replaced with `[removed]`.
- **Anonymous:** no names, emails, IPs or device details are collected.

## Limits worth knowing

- The web-app URL is visible in the site's code (unavoidable for a static site). Someone determined could
  send fake but well-formed responses. Watch for odd bursts (many rows within seconds) and exclude them.
- Google allows roughly 20,000 script runs a day on a free account, far beyond a mess-hall survey.
