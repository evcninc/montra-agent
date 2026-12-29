// Server-side X verification. Reads the actual post behind the link and
// requires name + id + code + @Montra_agent in its text, authored by the
// handle in the link; binds the agent identity (id+code) to that X account.
// Fail-closed: unreadable or mismatched post = not verified.
import { VerifyError, verifyAndBindAgent } from './_montra.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  res.setHeader('cache-control', 'no-store');
  const b = req.body || {};
  const agentName = String(b.agentName || '').trim();
  const agentId = String(b.agentId || '').trim();
  const agentCode = String(b.agentCode || '').trim();
  const xLink = String(b.xLink || '').trim();
  if (!agentName || agentName === 'My Agent Name' || !/^MAGT-[A-Za-z0-9]{6}$/.test(agentId) || !/^MAGT-[A-Za-z0-9]{6}$/.test(agentCode) || agentId === agentCode || /XXXXXX|ABC123|XYZ789/.test(agentId + agentCode))
    return res.status(400).json({ ok: false, verified: false, error: 'Agent line still contains a placeholder. Ask your bot to regenerate it with real random 6-character id and code (never XXXXXX).' });
  try {
    const v = await verifyAndBindAgent({ xLink, agentName, agentId, agentCode });
    return res.status(200).json({ ok: true, verified: true, xHandle: v.handle, twitter: 'https://x.com/' + v.handle });
  } catch (e) {
    if (e instanceof VerifyError) return res.status(403).json({ ok: false, verified: false, error: e.message, code: e.code || null });
    return res.status(502).json({ ok: false, verified: false, error: 'Verification could not be completed. Not verified — try again.' });
  }
}
