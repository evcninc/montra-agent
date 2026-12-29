// Montra Agent backend helpers. Platform fee config lives ONLY in server env.
import { createPublicClient, createWalletClient, defineChain, encodeFunctionData, formatEther, http } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { randomBytes, createHash } from 'node:crypto';

export const FACTORY = '0x38d3ef3a06d18fa3286fb5deafe611be725fcd15';
export function platformConfig() {
  const wallet = String(process.env.PLATFORM_WALLET || '').trim().toLowerCase();
  const share = Number(process.env.PLATFORM_SHARE_BPS || 0);
  if (!/^0x[0-9a-f]{40}$/.test(wallet) || !Number.isInteger(share) || share <= 0 || share >= 10000) return null;
  return { wallet, share };
}
export const platformConfigured = () => !!platformConfig();
export const TAX_CONFIG = { 1: 0, 2: 1, 3: 2, 5: 3, 10: 4 }; // Montra /api/config configs id -> totalFeePips
// Tiny backend-only first buy (0.0000001 HYPE) inside the launch tx so a
// fresh token starts with a trade. Never shown in the web UI. Native HYPE
// pair only: for other quotes firstBuyAmount is denominated in that quote
// token and would revert without a permit/balance (simulated 2026-12-29:
// HYPE pair OK, KNTQ/USDC revert; with 0 all pairs OK).
export const FIRST_BUY_WEI = 100000000000n; // 0.0000001 HYPE
export const QUOTES = {
  'HYPE': '0x0000000000000000000000000000000000000000',
  'KNTQ': '0xe45a355d9e9cad2ad85f2d03e3ee3102a036acf0',
  'MONTRA': '0x063f7cc5339f92a5fd7baf3d22233044fda1f327',
  'wNVDAx': '0x11265018bf2d5a99fb71efae73ad670203c1df44',
  'wSPYx': '0x437c847644ff22cbcf0ea56896aa25504aad93b4',
  'EQTSLA': '0x7559191f12413d122493fe43de6d0b4544c6579f',
  'EQSPCX': '0x8264c91cedfe6cc078116083d5a3e198c16b1898',
  'wQQQx': '0x9039ebd84ee2a0e198eb265e692390762995872c',
  'xyz:NVDA3L': '0xc4be5f25dfaa81ed188db01fee37e2ed4163c8d5',
  'xyz:ANT3L': '0xc03449cd7633b2fbe33c3b9ab49e7420f32b0b83',
  'EQANT': '0x529f5b123d6782f0a09f59587bc87d86adc65652',
  'kHYPE': '0x248888d396a546a69a188f3deb476964e581e9d0',
  'ELON': '0x6b248cc3b33f9ca98bfe64fa2f46e18379c0caa4',
  'BEDROCK': '0x78688be7f30a2c57614ea3ac62ad48bcc8c69806',
  'COMPUTE': '0x78dcc3cd151357faf207bdc126bef46ef5d01df1',
  'USDC': '0xb47c4c8f73f009cc0c0d3f92b388d13e293f0b65',
  'MEGACAP': '0xc76051ec06d24f434d8cca2929c90af32fee3a66',
  'UBTC': '0xe9c29585eae4b9a55b02a9605aea892b40d972e8',
  'UNSEEN': '0x6d1523348ad84210ee51d08676618ff5dd2b2819',
  'LiquidV': '0xd12609ddb1cd18280c7c14fb2cb5091cfea37f2d',
  'BLOB': '0x547a2a9c5af6e4372ead794e80eaf3f42dbbaaac',
  'EACCAT': '0x32193afd14c53f12c45a4c04eca9f7ba98e3ec71',
  'YTR': '0x5ebd8efb0ff0387702365ec0baccda20621f54eb',
  'EQMU': '0x85854e22a602fff395240d0739d42e51f542018a',
  'NUM': '0xe9c952cd198ff412113a465d34ff2c233f6f4ca1',
  'CHAMELEON': '0xd662d66ec991a3eae4ecbda34327264c53d4cf38',
  'SOLVE': '0x649607c1d577d9c963e978cbcc7734c16b2320e7',
  'EQNVDA': '0x5ceff5c7316067b81b537a9ae011d6882f0a558a',
  'PORTED': '0x21436b58f67724025a53c396f796dcd50c6d4f44',
  'AGI': '0x74f811f35134d73221e5491135e4c8f963316953',
  'EQSPY': '0xacc8303c19a7d686339304405e0519fc14f90b87',
  'EQMETA': '0x6a62e27ea23a933990e3b444cc23809314e9991b',
  'EQQQQ': '0x6c4a8a4712c8deb7d14b97a35c6e96d2e83ae1b7',
  'EQAMZN': '0xa98485140bc6d87c74b5fd59d11f086221cef0bc',
  'EQGOOG': '0x3adb8e7a4eda0a1581b59aa168aa5dbcb2880f51',
  'EQAAPL': '0x60f8bf68d4b85cb9079fe68742edad328d35f004',
  'EQMSFT': '0x05a297057bc92cea0259d87901a65284e2e32026',
  'VOLTA': '0x0f79931689af199e7cf868ed1107bba2c83c68f7',
  'NEST': '0xc967a6f64684f663e2df6a43b5a1746b2b582f8e',
  'wMUx': '0xd4012d8b8095345cf3a83a7c118bbcf58f617079',
  'KALOS': '0xe792555c82f3992d33311c6f81ac27d6f0b44384',
  'PURR': '0x46b131573ca7c2674b652bbeb7fc16d530396aec',
  'UETH': '0x7a66a75fe41bc26867c17fe1bc7d1c076ebd4ecd',
  'USOL': '0xd78ec40ac7412069ca0f223413c7e5e1d18f4315',
  'CATBAL': '0x24753e9e8e4448a84985f2400e55dd0d64153b86',
  'JEFF': '0x814ac1e6364692dcdc703e7b99e3dfa75d925d13',
  'INT': '0xadc16e7276f7592f9d5d8c1f932727883ce42676',
}; // Montra /api/quotes active quotes: 3 featured + 44 other (Stocks 18, Composites 4, Crypto 12, Launch tokens 10)
// ERC-8021 builder-code suffix, ready via env BUILDER_CODE (register at montramarkets.xyz/builders).
function builderSuffix() {
  const code = String(process.env.BUILDER_CODE || 'montra').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{2,31}$/.test(code)) return '';
  const hex = [...code].map(c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  return hex + code.length.toString(16).padStart(2, '0') + '00' + '8021'.repeat(8);
}

export const elysium = defineChain({
  id: 99901, name: 'Elysium', nativeCurrency: { name: 'HYPE', symbol: 'HYPE', decimals: 18 },
  rpcUrls: { default: { http: [process.env.ELYSIUM_RPC_URL || 'https://rpc.elysium.kinetiq.xyz'] } },
});
export const pub = () => createPublicClient({ chain: elysium, transport: http(elysium.rpcUrls.default.http[0], { timeout: 20000 }) });

export function relayerAccount() {
  const key = String(process.env.RELAYER_PRIVATE_KEY || '').trim();
  if (!key) return null;
  try { return privateKeyToAccount(key.startsWith('0x') ? key : '0x' + key); } catch { return null; }
}
export const kvConfigured = () => !!((process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL) &&
  (process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN));

async function kv(cmd) {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
  const tok = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
  const r = await fetch(url, { method: 'POST', headers: { authorization: `Bearer ${tok}`, 'content-type': 'application/json' }, body: JSON.stringify(cmd) });
  if (!r.ok) throw new Error('KV error ' + r.status);
  return (await r.json()).result;
}
// Anti-spam quota: max 2 launches/day per verified X account AND per agent id.
// Both counters live in KV, so deleting the verification post, creating a new
// agent, or logging out/in with the same X account never resets the quota.
// Agent identity is id+code: the same id regenerated with a new code is a
// new agent and must not inherit another agent's bind or quota. The X
// counter still stops quota resets by creating new agents on the same X.
const agentIdentityKey=(agentId,agentCode)=>agentId+':'+createHash('sha256').update(String(agentCode||'')).digest('hex');
const quotaKeys=(xHandle,agentId,agentCode)=>{const day=new Date().toISOString().slice(0,10);return[`montra-agent:quota:${day}:x:${xHandle.toLowerCase()}`,`montra-agent:quota:${day}:agent:${agentIdentityKey(agentId,agentCode)}`]};
export async function reserveQuota(xHandle, agentId, agentCode) {
  const keys=quotaKeys(xHandle,agentId,agentCode); const counts=[];
  for(const key of keys){const n=await kv(['INCR',key]); if(n===1)await kv(['EXPIRE',key,172800]); counts.push(n)}
  if(counts.some(n=>n>2)){for(const key of keys)await kv(['DECR',key]); return -1}
  return 2-Math.max(...counts);
}
// Launches recorded before the receipt-parsing fix resolved their CA by
// searching Montra by name+symbol, which can return an older token with the
// same name/symbol (VexaGrid $VEXA pointed at a pre-existing VexaGrid).
// Correct those entries by txHash wherever history/registry is read; the CA
// below is the token minted in that launch transaction's receipt.
const LAUNCH_CA_CORRECTIONS = {
  '0xdc338a4908feb92c188033a4d14e186f448e8ff5dbc9a2a4b2808381814aa44d': '0xc96a32d14b576b2a16dc05ecc00e8be2850542ae',
};
export function correctLaunchEntry(e) {
  const ca = e && LAUNCH_CA_CORRECTIONS[String(e.txHash || '').toLowerCase()];
  if (!ca || String(e.tokenAddress || '').toLowerCase() === ca) return e;
  return { ...e, tokenAddress: ca, address: ca, tradeUrl: `https://montramarkets.xyz/token/${ca}` };
}
// Per-agent launch history, stored in KV under a hash of id+code so only the
// agent line holder can read it back (profile page).
const historyKey=(agentId,agentCode)=>'montra-agent:history:'+createHash('sha256').update(agentId+':'+agentCode).digest('hex');
export async function recordLaunch(agentId, agentCode, entry) {
  const key=historyKey(agentId,agentCode);
  let list=[]; try{ list=JSON.parse(await kv(['GET',key])||'[]') }catch{}
  if(!Array.isArray(list)) list=[];
  list=list.filter(e=>e && e.txHash!==entry.txHash);
  list.unshift(entry);
  await kv(['SET',key,JSON.stringify(list.slice(0,100))]);
  try{
    const gkey='montra-agent:launches';
    let all=[]; try{ all=JSON.parse(await kv(['GET',gkey])||'[]') }catch{}
    if(!Array.isArray(all)) all=[];
    all=all.filter(e=>e && e.txHash!==entry.txHash);
    all.unshift(entry);
    await kv(['SET',gkey,JSON.stringify(all.slice(0,200))]);
  }catch{}
  return list;
}
export async function readHistory(agentId, agentCode) {
  const raw=await kv(['GET',historyKey(agentId,agentCode)]);
  const list=raw?JSON.parse(raw):[];
  return Array.isArray(list)?list.map(correctLaunchEntry):[];
}
export async function releaseQuota(xHandle, agentId, agentCode) {
  for(const key of quotaKeys(xHandle,agentId,agentCode)){try{await kv(['DECR',key])}catch{}}
}

const TERMS = '0xc2085dbdff6b356ed3acde98348cf76b5f7a4cc3';
const PARAMS = { name: 'p', type: 'tuple', components: [
  { name: 'name', type: 'string' }, { name: 'symbol', type: 'string' }, { name: 'metadataURI', type: 'string' },
  { name: 'profile', type: 'tuple', components: [
    { name: 'logo', type: 'string' }, { name: 'description', type: 'string' },
    { name: 'socials', type: 'tuple', components: [
      { name: 'telegram', type: 'string' }, { name: 'twitter', type: 'string' }, { name: 'discord', type: 'string' },
      { name: 'website', type: 'string' }, { name: 'extra', type: 'string' }] }] },
  { name: 'configId', type: 'uint256' }, { name: 'supply', type: 'uint256' }, { name: 'salt', type: 'bytes32' },
  { name: 'feeRecipients', type: 'address[]' }, { name: 'feeShares', type: 'uint16[]' },
  { name: 'firstBuyAmount', type: 'uint256' }, { name: 'firstBuyMinOut', type: 'uint256' },
  { name: 'permit', type: 'tuple', components: [
    { name: 'deadline', type: 'uint256' }, { name: 'v', type: 'uint8' },
    { name: 'r', type: 'bytes32' }, { name: 's', type: 'bytes32' }] },
]};
const LAUNCH_ABI = [{ type: 'function', name: 'launchWith', stateMutability: 'payable',
  inputs: [PARAMS, { name: 'c', type: 'tuple', components: [
    { name: 'quote', type: 'address' }, { name: 'epoch', type: 'uint8' }, { name: 'shape', type: 'uint8' },
    { name: 'tier', type: 'uint8' }, { name: 'window', type: 'uint8' }, { name: 'openTick', type: 'int24' },
    { name: 'slackTicks', type: 'uint24' }, { name: 'ext', type: 'bytes32' }] }],
  outputs: [{ name: 'token', type: 'address' }] }];
const TERMS_ABI = [{"type": "function", "name": "EPOCH", "inputs": [], "outputs": [{"name": "", "type": "uint8"}], "stateMutability": "view"}, {"type": "function", "name": "menuOf", "inputs": [{"name": "asset", "type": "address"}], "outputs": [{"name": "q", "type": "tuple", "internalType": "struct LaunchTerms.Quote", "components": [{"name": "menuId", "type": "uint16"}, {"name": "openTick", "type": "int24"}, {"name": "centreTick", "type": "int24"}, {"name": "movedAt", "type": "uint40"}, {"name": "status", "type": "uint8", "internalType": "enum LaunchTerms.Status"}, {"name": "railId", "type": "uint8"}, {"name": "pushFloor", "type": "uint128"}]}, {"name": "m", "type": "tuple", "internalType": "struct LaunchTerms.Menu", "components": [{"name": "shapeId", "type": "uint8"}, {"name": "supplyMinCoins", "type": "uint64"}, {"name": "supplyMaxCoins", "type": "uint64"}, {"name": "tierMask", "type": "uint32"}, {"name": "windowMask", "type": "uint32"}, {"name": "exists", "type": "bool"}]}, {"name": "s", "type": "tuple", "internalType": "struct LaunchTerms.Shape", "components": [{"name": "liquidityPolicy", "type": "address"}, {"name": "liquiditySealed", "type": "bool"}, {"name": "streamDuration", "type": "uint32"}, {"name": "pushBountyBps", "type": "uint16"}, {"name": "tickSpacing", "type": "int24"}, {"name": "moduleSetId", "type": "uint32"}, {"name": "graduationTicks", "type": "uint24"}, {"name": "lpLineTicks", "type": "uint24"}, {"name": "exists", "type": "bool"}]}, {"name": "offeredTiers", "type": "tuple[]", "internalType": "struct LaunchTerms.Tier[]", "components": [{"name": "totalFeePips", "type": "uint24"}, {"name": "totalFeeMinPips", "type": "uint24"}, {"name": "protocolFeePips", "type": "uint24"}, {"name": "lpFeePips", "type": "uint24"}, {"name": "exists", "type": "bool"}]}, {"name": "tierIds", "type": "uint8[]"}, {"name": "offeredWindows", "type": "tuple[]", "internalType": "struct LaunchTerms.Window[]", "components": [{"name": "startPips", "type": "uint24"}, {"name": "length", "type": "uint32"}, {"name": "exists", "type": "bool"}]}, {"name": "windowIds", "type": "uint8[]"}, {"name": "plain", "type": "bool"}], "stateMutability": "view"}];

export async function buildCalldata({ name, symbol, metadataURI, logoURI, description, twitter, configId, creatorWallet, pairSymbol = 'HYPE' }) {
  const platform = platformConfig();
  if (!platform) throw new Error('Platform fee config is not configured yet. No transaction was sent.');
  const client = pub();
  const zero = QUOTES[pairSymbol] || QUOTES.HYPE;
  const [epoch, menu] = await Promise.all([
    client.readContract({ address: TERMS, abi: TERMS_ABI, functionName: 'EPOCH' }),
    client.readContract({ address: TERMS, abi: TERMS_ABI, functionName: 'menuOf', args: [zero] }),
  ]);
  const choice = { quote: zero, epoch: Number(epoch), shape: Number(menu[1].shapeId), tier: configId,
    window: 0, openTick: Number(menu[0].openTick), slackTicks: 200, ext: '0x' + '00'.repeat(32) };
  // First buy only when the quote is native HYPE (zero address); the same
  // amount is the tx value the relayer sends. Other pairs launch with 0.
  const firstBuyWei = zero === QUOTES.HYPE ? FIRST_BUY_WEI : 0n;
  const data = encodeFunctionData({ abi: LAUNCH_ABI, functionName: 'launchWith', args: [{
    name, symbol, metadataURI,
    profile: { logo: logoURI || '', description: description || '', socials: { telegram: '', twitter: twitter || '', discord: '', website: '', extra: '' } },
    configId: 0n, supply: 0n, salt: '0x' + randomBytes(32).toString('hex'),
    // Duplicate recipients revert on-chain: if creator IS the platform wallet, merge into one 100% share.
    feeRecipients: creatorWallet.toLowerCase() === platform.wallet ? [platform.wallet] : [creatorWallet, platform.wallet],
    feeShares: creatorWallet.toLowerCase() === platform.wallet ? [10000] : [10000 - platform.share, platform.share],
    firstBuyAmount: firstBuyWei, firstBuyMinOut: 0n,
    permit: { deadline: 0n, v: 0, r: '0x' + '00'.repeat(32), s: '0x' + '00'.repeat(32) },
  }, choice] });
  return { data: data + builderSuffix(), value: firstBuyWei };
}

const MONTRA_API = 'https://api.montramarkets.xyz/api';
export async function uploadLogoAndMetadata({ name, symbol, description, twitter, logoDataUrl }) {
  let logoURI = '';
  if (logoDataUrl) {
    const m = /^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/=]+)$/.exec(logoDataUrl);
    if (!m) throw new Error('Logo must be a PNG/JPG/WebP/GIF image.');
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 2_000_000) throw new Error('Logo too large (max 2 MB).');
    if (process.env.PINATA_JWT) {
      const fd = new FormData();
      fd.append('file', new Blob([buf], { type: m[1] }), 'logo');
      fd.append('network', 'public');
      const r = await fetch('https://uploads.pinata.cloud/v3/files', { method: 'POST', headers: { authorization: `Bearer ${process.env.PINATA_JWT}` }, body: fd });
      const j = await r.json().catch(() => ({}));
      const cid = j?.data?.cid;
      if (!r.ok || !cid) throw new Error('Logo upload failed (Pinata ' + r.status + ').');
      logoURI = 'ipfs://' + cid;
    } else {
      const r = await fetch(`${MONTRA_API}/metadata/image`, { method: 'POST', headers: { 'content-type': m[1] }, body: buf });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.uri) throw new Error('Logo upload failed (Montra ' + r.status + ').');
      logoURI = j.uri;
    }
  }
  const r = await fetch(`${MONTRA_API}/metadata`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ name, symbol, description: description || '', image: logoURI, twitter: twitter || '' }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.uri) throw new Error('Metadata upload failed (Montra ' + r.status + ').');
  return { logoURI, metadataURI: j.uri };
}

export async function simulate(from, data, value = 0n) {
  const client = pub();
  await client.call({ account: from, to: FACTORY, data, value });
  const gas = await client.estimateGas({ account: from, to: FACTORY, data, value });
  const gasPrice = await client.getGasPrice();
  return { gas, gasPrice, feeWei: gas * gasPrice };
}

// The launched token's CA comes from the launch receipt itself: the mint
// Transfer (from = zero address) is emitted by the new token contract.
// Never resolve the CA by searching name/symbol — an older token can share
// both (that is how VexaGrid $VEXA linked to a different VexaGrid).
const TRANSFER_TOPIC = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const ZERO_TOPIC = '0x' + '0'.repeat(64);
export function parseTokenAddressFromLogs(logs) {
  const mint = (logs || []).find(l =>
    String(l.topics?.[0] || '').toLowerCase() === TRANSFER_TOPIC &&
    String(l.topics?.[1] || '').toLowerCase() === ZERO_TOPIC &&
    /^0x[0-9a-fA-F]{40}$/.test(l.address || ''));
  return mint ? mint.address.toLowerCase() : null;
}

export async function broadcast(account, data, gas, value = 0n) {
  const wallet = createWalletClient({ account, chain: elysium, transport: http(elysium.rpcUrls.default.http[0], { timeout: 30000 }) });
  const hash = await wallet.sendTransaction({ to: FACTORY, data, value, gas: gas * 120n / 100n });
  const receipt = await pub().waitForTransactionReceipt({ hash, timeout: 120000 });
  if (receipt.status !== 'success') throw new Error('Launch transaction reverted: ' + hash);
  return { hash, blockNumber: Number(receipt.blockNumber), tokenAddress: parseTokenAddressFromLogs(receipt.logs) };
}
export { formatEther };

export async function readAgentLaunches() {
  const raw=await kv(['GET','montra-agent:launches']);
  const list=raw?JSON.parse(raw):[];
  return Array.isArray(list)?list.map(correctLaunchEntry):[];
}

// --- X verification (fail-closed) ---
// The server reads the actual post behind the link and requires its text to
// contain this agent's name, id, code and the @Montra_agent tag, authored by
// the handle in the link. A link to any other post (different code/id/name,
// missing tag, wrong author) is rejected, and if the post cannot be read at
// all verification fails closed — never "verified" on a regex alone.
const X_LINK_RE = /^https:\/\/(?:x|twitter)\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d{1,25})(?:[/?#].*)?$/;
export function parseXLink(xLink) {
  const m = X_LINK_RE.exec(String(xLink || '').trim());
  return m ? { handle: m[1], postId: m[2] } : null;
}
const decodeEntities = s => String(s || '')
  .replace(/&quot;/g, '"').replace(/&#0?34;/g, '"').replace(/&apos;/g, "'").replace(/&#0?39;/g, "'")
  .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
const normText = s => decodeEntities(s).replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
const escRe = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Pure check, exported for tests. Returns list of problems (empty = match).
export function checkPostText(text, { agentName, agentId, agentCode }) {
  const t = normText(text);
  const problems = [];
  if (!new RegExp('(^|[^A-Za-z0-9-])' + escRe(agentId) + '([^A-Za-z0-9-]|$)').test(t)) problems.push('agent id not in post');
  if (!new RegExp('(^|[^A-Za-z0-9-])' + escRe(agentCode) + '([^A-Za-z0-9-]|$)').test(t)) problems.push('agent code not in post');
  if (!t.toLowerCase().includes(String(agentName).trim().toLowerCase())) problems.push('agent name not in post');
  if (!/@montra_agent(?![A-Za-z0-9_])/i.test(t)) problems.push('@Montra_agent tag not in post');
  return problems;
}
async function fetchJson(url, ms = 8000) {
  const ctrl = new AbortController();
  const to = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, redirect: 'follow', headers: { 'user-agent': 'MontraAgentVerify/1.0 (+https://montraagent.xyz)' } });
    if (!r.ok) return null;
    return await r.json().catch(() => null);
  } catch { return null; } finally { clearTimeout(to); }
}
// Three independent readers of the same post: X's own oEmbed, FxTwitter,
// VxTwitter. Every reader that succeeds must agree (author + full text
// match); if none can read the post, verification fails closed.
async function readXPost(handle, postId) {
  const readers = [
    (async () => { // official X oEmbed
      const j = await fetchJson('https://publish.twitter.com/oembed?omit_script=true&url=' + encodeURIComponent(`https://twitter.com/${handle}/status/${postId}`));
      if (!j || !j.html) return null;
      const author = /x\.com\/([A-Za-z0-9_]{1,15})/.exec(j.author_url || '');
      const text = normText(String(j.html).replace(/<[^>]*>/g, ' '));
      return author && text ? { source: 'x-oembed', handle: author[1], text } : null;
    })(),
    (async () => {
      const j = await fetchJson(`https://api.fxtwitter.com/status/${postId}`);
      const tw = j && j.tweet;
      return tw && tw.author && tw.text ? { source: 'fxtwitter', handle: tw.author.screen_name, text: normText(tw.text) } : null;
    })(),
    (async () => {
      const j = await fetchJson(`https://api.vxtwitter.com/${encodeURIComponent(handle)}/status/${postId}`);
      return j && j.user_screen_name && j.text ? { source: 'vxtwitter', handle: j.user_screen_name, text: normText(j.text) } : null;
    })(),
  ];
  const results = (await Promise.all(readers)).filter(Boolean);
  return results;
}
export class VerifyError extends Error { constructor(message, code) { super(message); this.code = code; } }
export async function verifyXPost({ xLink, agentName, agentId, agentCode }) {
  const parsed = parseXLink(xLink);
  if (!parsed) throw new VerifyError('Paste a valid X post link (https://x.com/yourhandle/status/...). Not verified.');
  const reads = await readXPost(parsed.handle, parsed.postId);
  if (!reads.length) throw new VerifyError('Could not read that X post, so it cannot be verified. Check the link is a public post and try again. Not verified.');
  for (const r of reads) {
    if (String(r.handle).toLowerCase() !== parsed.handle.toLowerCase())
      throw new VerifyError(`That post was written by @${r.handle}, not @${parsed.handle}. Not verified.`);
    const problems = checkPostText(r.text, { agentName, agentId, agentCode });
    if (problems.length)
      throw new VerifyError('That X post does not match this agent (' + problems.join(', ') + '). Post the exact verification text for this agent, then paste that post link. Not verified.');
  }
  return { handle: reads[0].handle, postId: parsed.postId, sources: reads.map(r => r.source) };
}
// Bind an agent identity (id+code) to the first verified X handle, in KV.
// The same id regenerated with a NEW code is a new agent: it binds fresh
// and is never locked out by an older agent that happened to reuse the id.
// The same id+code from a DIFFERENT X account is still rejected, because
// the code is public in the verification post — anyone could copy the line
// and try to take over that agent. That user is told to create a new agent
// line instead of being left stuck with a locked creator wallet.
// Fail-closed without KV.
const boundElsewhere = () => new VerifyError(
  'This agent line is already verified with a different X account. Create a new agent line (steps 1-2 above) and verify that one instead — your creator wallet unlocks as soon as the new agent verifies. Not verified.',
  'agent_bound_other_x');
export async function bindAgent(agentId, agentCode, xHandle) {
  if (!kvConfigured()) throw new VerifyError('Verification storage is not configured yet. Not verified.');
  const handle = String(xHandle).toLowerCase();
  const codeHash = createHash('sha256').update(agentCode).digest('hex');
  // Legacy id-only bind: honoured only for the exact same code (same agent
  // line). A legacy bind with a different code is a different agent and
  // must not lock this one out.
  let legacy = null;
  try { legacy = JSON.parse(await kv(['GET', 'montra-agent:bind:' + agentId]) || 'null'); } catch {}
  if (legacy && legacy.codeHash === codeHash && legacy.handle !== handle) throw boundElsewhere();
  const key = 'montra-agent:bind:v2:' + agentId + ':' + codeHash;
  await kv(['SET', key, JSON.stringify({ handle, codeHash }), 'NX']);
  let bound = null;
  try { bound = JSON.parse(await kv(['GET', key]) || 'null'); } catch {}
  if (!bound || bound.handle !== handle) throw boundElsewhere();
  return { ...bound, newBinding: !(legacy && legacy.codeHash === codeHash) };
}
export async function verifyAndBindAgent({ xLink, agentName, agentId, agentCode }) {
  const v = await verifyXPost({ xLink, agentName, agentId, agentCode });
  await bindAgent(agentId, agentCode, v.handle);
  return v;
}
