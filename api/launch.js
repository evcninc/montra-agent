import {
  FACTORY, QUOTES, TAX_CONFIG, broadcast, buildCalldata, kvConfigured, platformConfigured,
  readHistory, recordLaunch, relayerAccount, releaseQuota, reserveQuota, simulate, uploadLogoAndMetadata,
  VerifyError, verifyAndBindAgent,
} from './_montra.js';

const MAX_FEE_WEI = 10n ** 16n; // 0.01 HYPE gas cap per launch

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  res.setHeader('cache-control', 'no-store');
  const b = req.body || {};
  const name = String(b.name || '').trim();
  const symbol = String(b.symbol || '').trim().replace(/^\$/, '').toUpperCase();
  const creatorWallet = String(b.creatorWallet || '').trim().toLowerCase();
  const tax = Number(b.taxPercent);
  const pairSymbol = String(b.pairSymbol || 'HYPE');
  const agentName = String(b.agentName || '').trim();
  const agentId = String(b.agentId || '').trim();
  const agentCode = String(b.agentCode || '').trim();
  const xLink = String(b.xLink || '').trim();
  const description = String(b.description || '').trim().slice(0, 500);
  const simulateOnly = b.simulateOnly === true;

  // --- validation ---
  // Special characters (punctuation, symbols, emoji, non-Latin scripts) are
  // allowed. Only reject what is unsafe or deceptive: control characters,
  // angle brackets (HTML), and invisible/bidi-override characters that can
  // spoof how a name renders. Length counts Unicode code points.
  const nameLength = [...name].length;
  if (nameLength < 2 || nameLength > 48 || /[\u0000-\u001F\u007F-\u009F<>\u200B-\u200C\u200E-\u200F\u202A-\u202E\u2060\uFEFF]/.test(name) || (typeof name.isWellFormed === 'function' && !name.isWellFormed())) return res.status(400).json({ error: 'Token name must be 2-48 characters. Special characters and emoji are allowed, except < > and invisible/control characters.' });
  // Ticker: 1-16 code points, no spaces. Letters, numbers, punctuation,
  // symbols and emoji are all allowed (e.g. MOON🌙, M♥ON, 🐱). ZWJ (U+200D)
  // stays allowed so joined emoji sequences render as one glyph.
  const symbolLength = [...symbol].length;
  if (symbolLength < 1 || symbolLength > 16 || /[\s\u0000-\u001F\u007F-\u009F<>$\u200B-\u200C\u200E-\u200F\u202A-\u202E\u2060\uFEFF]/.test(symbol) || (typeof symbol.isWellFormed === 'function' && !symbol.isWellFormed())) return res.status(400).json({ error: 'Ticker must be 1-16 characters with no spaces. Special characters and emoji are allowed, except $ < > and invisible/control characters.' });
  if (!/^0x[0-9a-f]{40}$/.test(creatorWallet)) return res.status(400).json({ error: 'Creator wallet must be a valid Elysium address (0x + 40 hex).' });
  if (!(pairSymbol in QUOTES)) return res.status(400).json({ error: 'Pair must be one of the Montra quote assets.' });
  if (!(tax in TAX_CONFIG)) return res.status(400).json({ error: 'Tax must be one of 1, 2, 3, 5, 10 percent.' });
  if (!agentName || agentName === 'My Agent Name' || !/^MAGT-[A-Za-z0-9]{6}$/.test(agentId) || !/^MAGT-[A-Za-z0-9]{6}$/.test(agentCode) || agentId === agentCode || /XXXXXX|ABC123|XYZ789/.test(agentId + agentCode)) return res.status(400).json({ error: 'Agent line still contains a placeholder. Ask your bot to regenerate it with real random 6-character id and code (never XXXXXX).' });
  // --- X verification, re-checked server-side on every launch (fail-closed) ---
  // Reads the actual post: name/id/code/@Montra_agent must match this agent
  // and the author must be the handle in the link. A link to someone else's
  // post, a post with a different code, or an unreadable post is rejected
  // before any upload, quota or broadcast. Token twitter = verified author.
  let verified;
  try {
    verified = await verifyAndBindAgent({ xLink, agentName, agentId, agentCode });
  } catch (e) {
    if (e instanceof VerifyError) return res.status(403).json({ error: e.message + ' No transaction was sent.', code: e.code || null });
    return res.status(502).json({ error: 'X verification could not be completed. Not verified — no transaction was sent.' });
  }
  const xHandle = verified.handle;

  const account = relayerAccount();
  const twitter = 'https://x.com/' + xHandle;

  try {
    const { logoURI, metadataURI } = await uploadLogoAndMetadata({
      name, symbol, description: description || `${name} — launched by a Montra Agent on Montra Markets, Elysium.`,
      twitter, logoDataUrl: b.logoDataUrl || '',
    });
    const { data, value } = await buildCalldata({ name, symbol, metadataURI, logoURI, description, twitter, configId: TAX_CONFIG[tax], creatorWallet, pairSymbol });

    if (simulateOnly) {
      // Read-only eth_call simulation, no signing/broadcast. From = relayer
      // when configured (it funds gas + the tiny native first buy in a real
      // launch; a creator wallet may hold 0 HYPE), else the creator wallet.
      const sim = await simulate(account?.address || creatorWallet, data, value);
      return res.status(200).json({ ok: true, simulated: true, factory: FACTORY, pair: pairSymbol, gas: sim.gas.toString(), feeHype: Number(sim.feeWei) / 1e18 });
    }

    // --- fail-closed gates (no KV / no relayer / disabled = no launch) ---
    if (process.env.LAUNCH_ENABLED !== 'true') return res.status(503).json({ error: 'Launching is not enabled yet. No transaction was sent.' });
    if (!account) return res.status(503).json({ error: 'Relayer is not configured yet. No transaction was sent.' });
    if (!kvConfigured()) return res.status(503).json({ error: 'Daily-limit storage is not configured yet. No transaction was sent.' });
    if (!platformConfigured()) return res.status(503).json({ error: 'Platform fee config is not configured yet. No transaction was sent.' });

    const remaining = await reserveQuota(xHandle, agentId, agentCode);
    if (remaining < 0) return res.status(429).json({ error: 'Daily limit reached: max 2 launches per day per verified X account and agent. A new agent or logout does not reset it.' });

    try {
      const sim = await simulate(account.address, data, value); // simulate before broadcast
      if (sim.feeWei > MAX_FEE_WEI) throw new Error('Gas fee too high right now — try again later.');
      const { hash, blockNumber, tokenAddress } = await broadcast(account, data, sim.gas, value);
      // CA parsed from the launch receipt's mint log — exact token this tx
      // created, never a name/symbol search (same-name tokens exist).
      const ca = tokenAddress;
      const logo=logoURI?(logoURI.startsWith('ipfs://')?'https://gateway.pinata.cloud/ipfs/'+logoURI.slice(7):logoURI):'';
      const entry={agentName,name,symbol,pair:pairSymbol,taxPercent:tax,tokenAddress:ca,txHash:hash,blockNumber,logo,
        tradeUrl:ca?`https://montramarkets.xyz/token/${ca}`:'https://montramarkets.xyz/',launchedAt:new Date().toISOString()};
      let history=[]; try{ history=await recordLaunch(agentId,agentCode,entry) }catch{}
      return res.status(200).json({
        ok: true, pair: pairSymbol, txHash: hash, blockNumber, tokenAddress: ca, remainingToday: remaining, history, logo,
        tradeUrl: ca ? `https://montramarkets.xyz/token/${ca}` : 'https://montramarkets.xyz/',
      });
    } catch (e) {
      await releaseQuota(xHandle, agentId, agentCode);
      throw e;
    }
  } catch (e) {
    const msg = String(e?.shortMessage || e?.message || e).slice(0, 300);
    return res.status(502).json({ error: 'Launch failed: ' + msg });
  }
}
