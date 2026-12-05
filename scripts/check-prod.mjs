// Production checks for AC-18 (App Check) — run by the "verify-prod" workflow (or locally: node scripts/check-prod.mjs).
// 1. The hosted page answers and carries noindex.
// 2. A script WITHOUT an App Check token signs in anonymously and tries to read Firestore.
//    Before enforcement this succeeds; once App Check is enforced it must be rejected.
const PROJECT = "cafe-007-46b30";
const API_KEY = "AIzaSyDU-u5QLsgnMry1D2uQvBeX_RGc3q0_vuo"; // public web key
const SITE = `https://${PROJECT}.web.app`;
const expectEnforced = process.argv.includes("--expect-enforced");
let failed = false;
const ok = (cond, msg) => {
  console.log(`${cond ? "PASS" : "FAIL"}  ${msg}`);
  if (!cond) failed = true;
};

const page = await fetch(SITE);
ok(page.ok, `${SITE} → HTTP ${page.status}`);
ok((page.headers.get("x-robots-tag") ?? "").includes("noindex"), "X-Robots-Tag: noindex");

const signUp = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ returnSecureToken: true }),
});
const { idToken } = await signUp.json();
ok(!!idToken, "anonymous sign-in from a script (Auth is not App Check–enforced)");

const read = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/items?pageSize=1`, {
  headers: { Authorization: `Bearer ${idToken}` },
});
console.log(`      Firestore read without App Check token → HTTP ${read.status}`);
if (expectEnforced) ok(read.status === 401 || read.status === 403, "AC-18: request without App Check token is rejected");
else console.log("      (App Check not enforced yet: run again with --expect-enforced after enforcing)");

const unauth = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents/items?pageSize=1`);
ok(unauth.status === 403 || unauth.status === 401, `AC-18: unauthenticated read rejected (HTTP ${unauth.status})`);
process.exit(failed ? 1 : 0);
