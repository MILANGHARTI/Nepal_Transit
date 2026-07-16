const rpcUrl =
  process.env.SOLANA_DEVNET_RPC_URL ||
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL ||
  "https://api.devnet.solana.com";
const programId =
  process.env.MGM_PROGRAM_ID || process.env.NEXT_PUBLIC_MGM_PROGRAM_ID;

if (!programId) {
  console.error(
    "Set MGM_PROGRAM_ID after deploying the Anchor program to Solana Devnet.",
  );
  process.exit(1);
}

const response = await fetch(rpcUrl, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({
    jsonrpc: "2.0",
    id: 1,
    method: "getAccountInfo",
    params: [programId, { encoding: "base64" }],
  }),
});
const payload = await response.json();
if (!payload.result?.value?.executable) {
  console.error(
    `No executable MGM program was found at ${programId} on ${rpcUrl}.`,
  );
  process.exit(1);
}
console.log(`Verified executable MGM program ${programId} on Solana Devnet.`);
