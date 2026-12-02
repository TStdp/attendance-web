// =========================================================================
// FIREBASE CONFIGURATION & ADMIN SETTINGS
// Replace the placeholder values below with your own Firebase Web App config
// from Firebase Console -> Project Settings -> Your apps -> SDK setup and configuration
// =========================================================================

export const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};

// Simple Admin Passcode Gate for beginning stage
// Set enablePasscodeGate to false if you don't want a lock screen
export const adminSettings = {
  enablePasscodeGate: true,
  passcode: "admin123"
};
