# Montra Agent

Agent launch layer for Montra Markets (https://montramarkets.xyz/) on Elysium (chain 99901), modeled on OpenLaunch Bot.

- Free agent via prompt -> MONTRA-AGENT line -> X verification -> launch token on Montra.
- Trading stays on Montra Markets; the agent only launches.
- Platform token $MAGENT is live: `0xa45a9b787373bc73cf2edbb744a92ef561171411` (HYPE pair, 2% fee).
- Market: top Montra tokens by volume (live API + snapshot fallback), OFFICIAL label for Montra official tokens.
- Open `preview.html` in a browser.

## Backend relayer (api/)
- `GET /api/status` — relayer/KV/enabled state, no secrets.
- `POST /api/launch` — validates agent + X post link + creator wallet + tax 1/2/3/5/10%, quota 2/day/agent (Upstash KV, fail-closed without KV), simulates `launchWith` on Montra factory `0x38d3ef3a06d18fa3286fb5deafe611be725fcd15` before broadcast, gas cap 0.01 HYPE.
- Env (EL fills in Vercel, never in chat): `RELAYER_PRIVATE_KEY` (secret, wallet funded with HYPE on Elysium), `LAUNCH_ENABLED=true`, Upstash KV (`KV_REST_API_URL`/`KV_REST_API_TOKEN` or `UPSTASH_REDIS_REST_URL`/`UPSTASH_REDIS_REST_TOKEN`), optional `PINATA_JWT` (logo upload; otherwise Montra metadata API), optional `ELYSIUM_RPC_URL`, `PLATFORM_WALLET` + `PLATFORM_SHARE_BPS` (platform fee config, server env only), optional `BUILDER_CODE` (Montra Builders code).
