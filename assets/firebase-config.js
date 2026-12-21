/* =====================================================================
   Suketu Sarthi — Firebase configuration
   ---------------------------------------------------------------------
   1. Go to https://console.firebase.google.com  → Add project
   2. Build → Firestore Database → Create database (production mode)
   3. Build → Authentication → Get started → enable "Email/Password"
      then add your admin user under the "Users" tab
   4. Project settings (gear icon) → Your apps → Web app (</>) → copy the
      config values below
   5. Firestore → Rules → paste the contents of /firestore.rules and Publish
   ===================================================================== */

(function () {
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyB9-SFGzClqrqglbPN7UQjFyyb8Hyv-1eY",
  authDomain: "suketu-sarthi.firebaseapp.com",
  projectId: "suketu-sarthi",
  storageBucket: "suketu-sarthi.firebasestorage.app",
  messagingSenderId: "1016217916545",
  appId: "1:1016217916545:web:6a7c6aac6dd32fbeefe980",
  measurementId: "G-CK7HN6PMGM"
};
/* Firestore collection that stores consultation requests */
var COLLECTION = "enquiries";

/* WhatsApp number (country code + number, no + or spaces) — used as a
   fallback if the form cannot be saved and for the "Chat on WhatsApp" button */
var WHATSAPP_NUMBER = "918291155533";

var isConfigured = function () { return   !!firebaseConfig.apiKey && !String(firebaseConfig.apiKey).startsWith("YOUR_"); };

window.SS_CONFIG = { firebaseConfig: firebaseConfig, COLLECTION: COLLECTION, WHATSAPP_NUMBER: WHATSAPP_NUMBER, isConfigured: isConfigured };
})();
