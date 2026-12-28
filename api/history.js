import { kvConfigured, readHistory } from './_montra.js';

// POST {agentId, agentCode} -> that agent's launch history (profile page).
export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  res.setHeader('cache-control', 'no-store');
  const b = req.body || {};
  const agentId = String(b.agentId || '').trim();
  const agentCode = String(b.agentCode || '').trim();
  if (!/^MAGT-[A-Za-z0-9]{6}$/.test(agentId) || !/^MAGT-[A-Za-z0-9]{6}$/.test(agentCode) || agentId === agentCode)
    return res.status(400).json({ error: 'Invalid agent line.' });
  if (!kvConfigured()) return res.status(200).json({ ok: true, history: [] });
  try {
    const history = await readHistory(agentId, agentCode);
    await Promise.all((history || []).map(async (e) => {
      if (!e || e.logo || e.imageUrl || !e.tokenAddress) return;
      try {
        const r = await fetch('https://api.montramarkets.xyz/api/tokens?limit=5&search=' + encodeURIComponent(e.tokenAddress));
        const d = await r.json();
        const t = (d.tokens || []).find(x => String(x.address).toLowerCase() === String(e.tokenAddress).toLowerCase());
        if (t && (t.logo || t.imageUrl)) e.logo = t.logo || t.imageUrl;
      } catch {}
    }));
    return res.status(200).json({ ok: true, history });
  } catch (e) {
    return res.status(502).json({ error: 'History unavailable.' });
  }
}
