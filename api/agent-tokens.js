import { kvConfigured, readAgentLaunches } from './_montra.js';

// Tokens launched through Montra Agent (Market > Agent tab), enriched with
// live Montra stats/logo when available.
const SEED = [{
  agentName: 'bunga', name: 'KellyClaude', symbol: 'KELLYCLAUD', pair: 'HYPE', taxPercent: 2,
  tokenAddress: '0x5afac41fc21e3eb3bb54a2a66cacb6f260b3db55',
  txHash: '0x0291fec0b6423a79dfe03880e49ef148de3d4fab76be557694e8e959b70b716d',
  tradeUrl: 'https://montramarkets.xyz/token/0x5afac41fc21e3eb3bb54a2a66cacb6f260b3db55',
}];

async function enrich(e) {
  const base = { ...e, address: e.tokenAddress, quoteSymbol: e.pair || 'HYPE' };
  if (!e.tokenAddress) return base;
  try {
    const r = await fetch('https://api.montramarkets.xyz/api/tokens?limit=5&search=' + encodeURIComponent(e.tokenAddress));
    const d = await r.json();
    const t = (d.tokens || []).find(x => String(x.address).toLowerCase() === e.tokenAddress.toLowerCase());
    if (t) return { ...base, name: t.name || base.name, symbol: t.symbol || base.symbol,
      logo: t.logo || t.imageUrl || '', marketCapUsd: t.marketCapUsd, volume24hUsd: t.volume24hUsd,
      change24hPct: t.change24hPct, quoteSymbol: (t.quote && t.quote.symbol) || base.quoteSymbol, montra: t.montra };
  } catch {}
  return base;
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  let list = [];
  if (kvConfigured()) { try { list = await readAgentLaunches(); } catch {} }
  for (const seed of SEED)
    if (!list.some(e => e.txHash === seed.txHash || e.tokenAddress === seed.tokenAddress)) list.push(seed);
  const tokens = await Promise.all(list.filter(e => e && e.tokenAddress).slice(0, 50).map(enrich));
  return res.status(200).json({ ok: true, tokens });
}
