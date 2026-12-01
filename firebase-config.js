// =========================================================================
// FIREBASE CONFIGURATION & ADMIN SETTINGS
// Replace the placeholder values below with your own Firebase Web App config
// from Firebase Console -> Project Settings -> Your apps -> SDK setup and configuration
// =========================================================================

export const firebaseConfig = {
  apiKey: "AIzaSyALP5r9OkUDaaYrYBdM35uHWWN72SG238k",
  authDomain: "tdpk-attendance.firebaseapp.com",
  projectId: "tdpk-attendance",
  storageBucket: "tdpk-attendance.firebasestorage.app",
  messagingSenderId: "234777534278",
  appId: "1:234777534278:web:ded79b431e211b2c658f47"
};

// Simple Admin Passcode Gate for beginning stage
// Set enablePasscodeGate to false if you don't want a lock screen
export const adminSettings = {
  enablePasscodeGate: true,
  passcode: "admin123"
};
