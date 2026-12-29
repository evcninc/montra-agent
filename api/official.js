// Tells the market UI whether a Montra Agent / $MAGENT look-alike token is ours.
// The platform wallet itself never leaves the server: only a boolean per
// token address is returned. A token counts as official only when it was
// launched by the platform wallet itself (creator), or its sole fee
// recipient is the platform wallet. Tokens launched through the public web
// by other people merely share fees with the platform, so a copycat launched
// through this site is NOT official.
import { platformConfig } from './_montra.js';

const MONTRA_API = 'https://api.montramarkets.xyz/api';

async function isOfficial(address, wallet) {
  try {
    const r = await fetch(`${MONTRA_API}/tokens/${address}`, { headers: { accept: 'application/json' } });
    if (!r.ok) return false;
    const t = await r.json();
    const lc = (v) => String(v || '').toLowerCase();
    if (lc(t.creator) === wallet) return true;
    const splitter = t.splitter;
    if (splitter && Array.isArray(splitter.recipients)) {
      const recips = splitter.recipients.map(lc);
      const shares = Array.isArray(splitter.shares) ? splitter.shares.map(Number) : [];
      // Sole fee recipient is the platform wallet (merged 100% share).
      if (recips.length === 1 && recips[0] === wallet) return true;
      const idx = recips.indexOf(wallet);
      if (idx >= 0 && shares[idx] >= 10000) return true;
      return false;
    }
    return lc(t.recipient) === wallet;
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  res.setHeader('cache-control', 'no-store');
  const platform = platformConfig();
  const raw = Array.isArray(req.body?.addresses) ? req.body.addresses : [];
  const addresses = [...new Set(raw
    .map((a) => String(a || '').trim().toLowerCase())
    .filter((a) => /^0x[0-9a-f]{40}$/.test(a)))].slice(0, 20);
  const official = {};
  if (!platform) {
    for (const a of addresses) official[a] = false;
    return res.status(200).json({ ok: true, official });
  }
  await Promise.all(addresses.map(async (a) => { official[a] = await isOfficial(a, platform.wallet); }));
  return res.status(200).json({ ok: true, official });
}
