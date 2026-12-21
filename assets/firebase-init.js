/* Lazy Firebase loader (classic script — works from file:// and http://).
   Firebase is only downloaded when needed (form submit / login / dashboard). */
(function () {
  var C = window.SS_CONFIG, V = "10.12.2", CDN = "https://www.gstatic.com/firebasejs/" + V;
  var _app, _db, _auth;
  var imp = function (n) { return import(CDN + "/" + n + ".js"); };

  async function getFirebaseApp() {
    if (!C.isConfigured()) throw new Error("FIREBASE_NOT_CONFIGURED");
    if (_app) return _app;
    var m = await imp("firebase-app");
    _app = m.getApps().length ? m.getApp() : m.initializeApp(C.firebaseConfig);
    return _app;
  }
  window.SSFirebase = {
    getDb: async function () { if (!_db) { var a = await getFirebaseApp(); _db = (await imp("firebase-firestore")).getFirestore(a); } return _db; },
    getAuthInstance: async function () { if (!_auth) { var a = await getFirebaseApp(); _auth = (await imp("firebase-auth")).getAuth(a); } return _auth; },
    firestoreModule: function () { return imp("firebase-firestore"); },
    authModule: function () { return imp("firebase-auth"); }
  };
})();
