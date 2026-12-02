# Event Attendance Tracker (HTML + CSS + JS + Firebase Firestore)

A responsive, single-page Admin web application for managing multiple events, registering students, and checking attendance (**Here** / **Not Here**) in real time with Firebase Firestore.

## Features
- **Consistent Responsive Layout:** Fixed typography scale and clean card stacking across desktop, tablet, and mobile—no dynamic zooming or horizontal overflow.
- **Multiple Events:** Create, switch between, rename, and delete events freely.
- **Student Registration:** Add students with Name, Date of Birth, Phone Number, Email, and LINE ID (optional).
- **One-Click Attendance:** Toggle students between **Here** and **Not Here** with live Firestore sync.
- **Search, Filter & Proper CSV Export:** Search by name/phone/email/LINE ID, filter by attendance status, and export clean multi-row CSV files (with UTF-8 BOM support for Excel).

## Quick Setup
1. Open `firebase-config.js` and paste your Firebase Web App credentials (`firebaseConfig`).
2. Change `passcode: "admin123"` in `firebase-config.js` to your own admin passcode.
3. Push all files to the root of your GitHub repository and deploy via Vercel.
