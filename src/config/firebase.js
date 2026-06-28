/**
 * Firebase Admin initialization for push notifications (FCM).
 *
 * Credentials are resolved in this order (first match wins):
 *   1. FIREBASE_SERVICE_ACCOUNT          -> raw JSON string of the service account
 *   2. FIREBASE_SERVICE_ACCOUNT_BASE64   -> base64-encoded JSON (handy for Vercel env vars)
 *   3. GOOGLE_APPLICATION_CREDENTIALS    -> path to a service-account JSON file
 *   4. ./<project>-firebase-adminsdk-*.json in the repo root (local dev fallback)
 *
 * For production (Vercel), prefer option 1 or 2 so the key is never committed.
 *
 * getMessaging() returns null when no credentials are configured, so push is a
 * no-op rather than a crash in environments without Firebase set up.
 */
const fs = require('fs');
const path = require('path');
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getMessaging: getAdminMessaging } = require('firebase-admin/messaging');

let initialized = false;
let messaging = null;

const loadServiceAccount = () => {
    if (process.env.FIREBASE_SERVICE_ACCOUNT) {
        try {
            return JSON.parse(process.env.FIREBASE_SERVICE_ACCOUNT);
        } catch (err) {
            console.error('FIREBASE_SERVICE_ACCOUNT is not valid JSON:', err.message);
            return null;
        }
    }

    if (process.env.FIREBASE_SERVICE_ACCOUNT_BASE64) {
        try {
            const json = Buffer.from(process.env.FIREBASE_SERVICE_ACCOUNT_BASE64, 'base64').toString('utf8');
            return JSON.parse(json);
        } catch (err) {
            console.error('FIREBASE_SERVICE_ACCOUNT_BASE64 could not be decoded:', err.message);
            return null;
        }
    }

    const explicitPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (explicitPath && fs.existsSync(explicitPath)) {
        try {
            return JSON.parse(fs.readFileSync(explicitPath, 'utf8'));
        } catch (err) {
            console.error(`Could not read service account at ${explicitPath}:`, err.message);
            return null;
        }
    }

    // Local dev fallback: pick up a *-firebase-adminsdk-*.json from the repo root.
    try {
        const root = path.resolve(__dirname, '..', '..');
        const file = fs.readdirSync(root).find((f) => /firebase-adminsdk.*\.json$/.test(f));
        if (file) {
            return JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
        }
    } catch (err) {
        console.error('Could not auto-load Firebase service account from repo root:', err.message);
    }

    return null;
};

const init = () => {
    if (initialized) return;
    initialized = true;

    const serviceAccount = loadServiceAccount();
    if (!serviceAccount) {
        console.warn('⚠️  No Firebase service account found — push notifications are disabled.');
        return;
    }

    try {
        const app = getApps().length ? getApps()[0] : initializeApp({ credential: cert(serviceAccount) });
        messaging = getAdminMessaging(app);
        console.log(`🔥 Firebase Admin initialized (project: ${serviceAccount.project_id})`);
    } catch (err) {
        console.error('Failed to initialize Firebase Admin:', err.message);
        messaging = null;
    }
};

const getMessaging = () => {
    if (!initialized) init();
    return messaging;
};

module.exports = { getMessaging };
