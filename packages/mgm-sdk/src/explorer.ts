const explorerBase = "https://explorer.solana.com";
const devnetQuery = "cluster=devnet";

export function explorerTransactionUrl(signature: string): string {
  return `${explorerBase}/tx/${encodeURIComponent(signature)}?${devnetQuery}`;
}

export function explorerAddressUrl(address: string): string {
  return `${explorerBase}/address/${encodeURIComponent(address)}?${devnetQuery}`;
}

export function shortenAddress(address: string, visibleCharacters = 4): string {
  const minimumLength = visibleCharacters * 2 + 1;
  if (address.length < minimumLength) return address;
  return `${address.slice(0, visibleCharacters)}...${address.slice(-visibleCharacters)}`;
}
