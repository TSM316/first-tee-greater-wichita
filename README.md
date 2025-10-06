# First Tee – Greater Wichita • Goals & Practice App (Vercel-ready)

This is a ready-to-deploy Vite + React app with Tailwind CSS and Recharts.

## Quick Start (Local)

```bash
npm install
npm run dev
```

Open the printed URL.

## Google Sheets Setup

1. Create a Google Sheet with columns: **A: Timestamp, B: Student, C: Dates, D: JSON**.
2. Add the Apps Script:

```javascript
function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    const ss = SpreadsheetApp.getActive();
    const sh = ss.getSheetByName('Sheet1') || ss.getSheets()[0];
    sh.appendRow([
      new Date(),
      body.studentName || '',
      body.sessionDates || '',
      JSON.stringify(body)
    ]);
    return ContentService.createTextOutput(JSON.stringify({ ok: true }))
      .setMimeType(ContentService.MimeType.JSON);
  } catch (err) {
    return ContentService.createTextOutput(JSON.stringify({ ok:false, error: String(err) }))
      .setMimeType(ContentService.MimeType.JSON);
  }
}
```

Deploy as **Web app**, Execute as **Me**, Who has access **Anyone**. Copy the Web App URL.

3. Publish the Sheet to CSV (File → Share → Publish to the web → Sheet1 → CSV). Copy the CSV URL.

## Coach Dashboard Setup

In the app, open the **Coach Dashboard** tab and paste:
- Apps Script Web App URL
- Published CSV URL
- Leave **JSON Column** = `4`

## Deploy to Vercel

- Create a GitHub repo with this folder.  
- On vercel.com → **New Project** → Import repo → Framework: *Vite* → Build command: `npm run build` → Output dir: `dist`.  
- After deploy, open the URL and paste your URLs in the Coach Dashboard tab.


---

## Branding Notes

- Title set to **First Tee – Greater Wichita**.
- Primary buttons use Tailwind **emerald-600** / hover **emerald-700**.
- Placeholder logo at `public/logo.svg`. Replace with your official logo (same filename) to update instantly.

## Suggested Vercel Project Name
`first-tee-greater-wichita`

