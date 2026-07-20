# Deployment runbook

Targets: Vercel-compatible Next.js hosting, Supabase PostgreSQL, and Solana Devnet. Never deploy this MVP to mainnet.

## 1. Verify source

```bash
npm clean-install --ignore-scripts
npm run check
npm run program:fmt
npm run program:lint
npm run program:check
npm run program:test
npm run program:build
npm run program:test:integration
```

Review `git diff`, the staged file list, and `docs/FINAL_AUDIT.md`. Do not deploy from an unreviewed working tree.

## 2. Apply Supabase

Apply migrations `0001` through `0005` in order, then `supabase/seed.sql`. Confirm RLS is enabled, public roles have `SELECT` only, the three audited transit fixtures exist, and all Native Route fixtures are visibly marked demo. Run the seed twice. Store the service-role key only in trusted indexer/Next.js server environments.

## 3. Deploy and initialize Devnet

Use a dedicated external authority/deploy wallet and program keypair. Do not copy either keypair into this repository. The ignored keypair that Anchor may generate under `target/deploy/` is disposable local build output, not the production deployment identity.

Before building, obtain the public address of the externally secured program keypair:

```bash
solana config set --url devnet
solana balance
solana address -k /secure/path/mgm_protocol-keypair.json
```

Replace the committed local placeholder with that public address in all three public references: `[programs.localnet]` and `[programs.devnet]` in `Anchor.toml`, `declare_id!` in `programs/mgm_protocol/src/lib.rs`, and `MGM_LOCAL_PROGRAM_ID` in `packages/mgm-sdk/src/constants.ts`. This public address is not a secret. Confirm that the three values match, then build and deploy with the external keypair explicitly:

```bash
anchor build
anchor deploy -p mgm_protocol \
  --program-keypair /secure/path/mgm_protocol-keypair.json \
  --provider.cluster devnet
```

Record the program ID and verify it before configuring the website:

```bash
MGM_PROGRAM_ID=<deployed-address> \
SOLANA_DEVNET_RPC_URL=https://api.devnet.solana.com \
npm run verify:devnet
```

Initialize the protocol at 3 verifiers, weight 30, and the chosen lifetime; register the three canonical route hashes from the seed. Initialization is a one-time authority transaction. Verify each resulting PDA on Devnet before enabling the UI. The repository intentionally does not contain an authority keypair.

## 4. Configure the website

Public variables:

```text
NEXT_PUBLIC_SITE_URL=https://<public-hostname>
NEXT_PUBLIC_SOLANA_RPC_URL=https://api.devnet.solana.com
NEXT_PUBLIC_MGM_PROGRAM_ID=<verified Devnet program>
NEXT_PUBLIC_SUPABASE_URL=<project URL>
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
NEXT_PUBLIC_GOOGLE_MAPS_ENABLED=false
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=<restricted browser key when enabled>
NEXT_PUBLIC_GOOGLE_MAPS_MAP_ID=<map ID when enabled>
```

`NEXT_PUBLIC_SITE_URL` is required for a public release and must be the site's HTTPS origin. A missing or invalid value builds safely with a reserved `.invalid` metadata origin and `noindex`; it must not be used for the public deployment.

Leave the program ID blank to use labeled local demo mode. A non-empty invalid ID is shown as a configuration error.

Google is optional. Before setting `NEXT_PUBLIC_GOOGLE_MAPS_ENABLED=true`, enable Maps JavaScript API and Places API (New), attach billing/budget alerts, restrict the browser key to the exact HTTPS deployment origins and only required APIs, and create a map ID. Never use a server key or unrestricted credential in the browser. Test the disabled, missing-key, rejected-key, and configured states.

Build and start with `npm run build` and `npm run start`. Set the hosting health check to `/explore`; no wallet is required.

## 5. Configure indexing

Trusted variables:

```text
SUPABASE_URL=<project URL>
SUPABASE_SERVICE_ROLE_KEY=<secret service key>
MGM_PROGRAM_ID=<verified Devnet program>
SOLANA_DEVNET_RPC_URL=https://api.devnet.solana.com
```

The Next.js server requires the same service-role variables for signed comments/reactions and confirmed Native Route publication indexing. Run `npm run index:devnet` after deployment and schedule it in trusted infrastructure. Run it twice to verify idempotency. Account scans do not recover historical transaction signatures.

## 6. Smoke test and rollback

Follow the manual Devnet test in [TESTING.md](TESTING.md). If website actions fail, remove `NEXT_PUBLIC_MGM_PROGRAM_ID` and redeploy to return to labeled demo mode. If protocol activity must stop, the authority pauses new claims/verifications; already eligible claims can still finalize. Roll back the website to the last known-good immutable deployment and rotate any exposed secret. Do not force-push or delete the audit record.
