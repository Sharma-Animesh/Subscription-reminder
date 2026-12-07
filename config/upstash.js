import { Receiver } from '@upstash/qstash';
import { SERVER_URL } from './env.js';

export async function verifySchedule(req, res, next) {
  const currentSigningKey = process.env.QSTASH_CURRENT_SIGNING_KEY;
  const nextSigningKey = process.env.QSTASH_NEXT_SIGNING_KEY;
  if (!SERVER_URL || !currentSigningKey || !nextSigningKey) {
    return res.status(503).json({ error: 'Schedule verification is not configured' });
  }
  const signature = req.get('upstash-signature');
  if (!signature) return res.sendStatus(401);
  try {
    const receiver = new Receiver({ currentSigningKey, nextSigningKey });
    await receiver.verify({
      signature,
      body: typeof req.body === 'string' ? req.body : '',
      url: new URL(req.originalUrl, SERVER_URL).href,
    });
  } catch {
    return res.sendStatus(401);
  }
  next();
}
