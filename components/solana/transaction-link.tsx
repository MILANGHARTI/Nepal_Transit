import { explorerAddressUrl, explorerTransactionUrl } from "@mgm/sdk";

interface ExplorerLinkProps {
  value: string;
  children?: React.ReactNode;
  className?: string;
}

const linkClass =
  "font-bold text-[var(--navy)] underline decoration-[var(--navy)]/30 underline-offset-4 hover:decoration-current";

export function TransactionLink({
  value,
  children = "View transaction on Solana Explorer",
  className = linkClass,
}: ExplorerLinkProps) {
  return (
    <a
      href={explorerTransactionUrl(value)}
      target="_blank"
      rel="noreferrer"
      className={className}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}

export function SolanaAddressLink({
  value,
  children = "View account on Solana Explorer",
  className = linkClass,
}: ExplorerLinkProps) {
  return (
    <a
      href={explorerAddressUrl(value)}
      target="_blank"
      rel="noreferrer"
      className={className}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
