import { emailDatabase, emailReady } from '../server/email/privateEmail.mjs';

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  let available = false;
  if (emailReady()) {
    try {
      const { data, error } = await emailDatabase().rpc('email_digest_ready')
        .abortSignal(AbortSignal.timeout(4500));
      available = !error && data === true;
    } catch {
      available = false;
    }
  }
  return res.status(200).json({ available });
}
