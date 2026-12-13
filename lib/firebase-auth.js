import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const DEFAULT_PROJECT_ID = 'silver-booking-rsjh2';
const DEFAULT_ADMIN_EMAILS = 'mchethiyabandara@gmail.com,merlinfiverr0@gmail.com';

function getAdminAuth() {
  const projectId = (process.env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID).trim();
  const app = getApps().length ? getApp() : initializeApp({ projectId });
  return getAuth(app);
}

export function getAllowedAdminEmails() {
  const raw = process.env.ADMIN_EMAILS || DEFAULT_ADMIN_EMAILS;
  return raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export async function requireFirebaseAdmin(req, res, next) {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required. Please sign in to the admin panel.' });
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    return res.status(401).json({ error: 'Missing Firebase authentication token.' });
  }

  try {
    const decoded = await getAdminAuth().verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    const allowedEmails = getAllowedAdminEmails();

    if (!decoded.email_verified) {
      return res.status(403).json({
        error: 'Your Firebase account email must be verified before accessing admin actions.',
      });
    }

    if (allowedEmails.length > 0 && !allowedEmails.includes(email)) {
      return res.status(403).json({
        error: `Account ${decoded.email || 'unknown'} is not authorized as a Green Pearl administrator.`,
      });
    }

    req.adminUser = {
      uid: decoded.uid,
      email: decoded.email || '',
      name: decoded.name || '',
    };
    return next();
  } catch (err) {
    return res.status(401).json({
      error: 'Invalid or expired Firebase session. Please sign in again.',
    });
  }
}
