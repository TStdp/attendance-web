# Event Attendance Tracker (HTML + CSS + JS + Firebase Firestore)

A lightweight, single-page Admin web application for managing multiple events, registering students, and checking attendance (**Here** / **Not Here**) in real time with Firebase Firestore.

## Features
- **Multiple Events:** Create, switch between, rename, and delete events freely.
- **Student Registration:** Add students with Name, Date of Birth, Phone Number, Email, and LINE ID (optional).
- **One-Click Attendance:** Toggle students between **Here** and **Not Here** with live Firestore sync.
- **Search, Filter & CSV Export:** Search by name/phone/email/LINE ID, filter by attendance status, and download a CSV report.
- **Passcode Lock Screen:** Basic admin lock screen configurable in `firebase-config.js`.

## Quick Setup
1. Open `firebase-config.js` and paste your Firebase Web App credentials (`firebaseConfig`).
2. Change `passcode: "admin123"` in `firebase-config.js` to your own admin passcode.
3. Push this folder to a GitHub repository and import it into Vercel.
