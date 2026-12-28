import { FACTORY, formatEther, kvConfigured, platformConfigured, pub, relayerAccount } from './_montra.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  res.setHeader('cache-control', 'no-store');
  const account = relayerAccount();
  const launchEnabled = process.env.LAUNCH_ENABLED === 'true';
  let balanceHype = null, blockNumber = null, rpcOk = false;
  try {
    const client = pub();
    blockNumber = Number(await client.getBlockNumber());
    rpcOk = true;
    if (account) balanceHype = formatEther(await client.getBalance({ address: account.address }));
  } catch { rpcOk = false; }
  const kv = kvConfigured();
  const platform = platformConfigured();
  const ready = launchEnabled && !!account && kv && platform;
  return res.status(200).json({
    ok: true, chain: 'elysium', factory: FACTORY,
    dailyLimitPerAgent: 2, quotaFailClosedWithoutKv: true,
    taxOptionsPercent: [1, 2, 3, 5, 10],
    relayerConfigured: !!account, relayer: account?.address || null, relayerBalanceHype: balanceHype,
    launchEnabled, kvConfigured: kv, pinataConfigured: !!String(process.env.PINATA_JWT || '').trim(),
    rpcOk, blockNumber,
    mode: ready ? 'live' : 'not-configured',
    missing: [!launchEnabled && 'LAUNCH_ENABLED=true', !account && 'RELAYER_PRIVATE_KEY', !kv && 'KV (Upstash)', !platform && 'PLATFORM_WALLET/PLATFORM_SHARE_BPS'].filter(Boolean),
  });
}
