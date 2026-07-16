import type {
  Commitment,
  Connection,
  SendOptions,
  Transaction,
  TransactionSignature,
} from "@solana/web3.js";
import type { PublicKey } from "@solana/web3.js";

import { MGM_DEVNET_GENESIS_HASH } from "./constants";
import { MGMClientError, normalizeSolanaError } from "./errors";

export interface WalletTransactionSender {
  publicKey: PublicKey | null;
  sendTransaction(
    transaction: Transaction,
    connection: Connection,
    options?: SendOptions,
  ): Promise<TransactionSignature>;
}

export async function assertDevnetConnection(
  connection: Connection,
): Promise<void> {
  let genesisHash: string;
  try {
    genesisHash = await connection.getGenesisHash();
  } catch (error) {
    throw new MGMClientError("rpc-failure", { cause: error });
  }
  if (genesisHash !== MGM_DEVNET_GENESIS_HASH) {
    throw new MGMClientError("wrong-network");
  }
}

export async function sendAndConfirmDevnetTransaction({
  connection,
  wallet,
  transaction,
  commitment = "confirmed",
}: {
  connection: Connection;
  wallet: WalletTransactionSender;
  transaction: Transaction;
  commitment?: Commitment;
}): Promise<TransactionSignature> {
  if (!wallet.publicKey) throw new MGMClientError("wallet-not-connected");
  await assertDevnetConnection(connection);

  try {
    const balance = await connection.getBalance(wallet.publicKey, commitment);
    if (balance <= 0) throw new MGMClientError("insufficient-devnet-sol");

    const latestBlockhash = await connection.getLatestBlockhash(commitment);
    transaction.feePayer = wallet.publicKey;
    transaction.recentBlockhash = latestBlockhash.blockhash;

    const signature = await wallet.sendTransaction(transaction, connection, {
      preflightCommitment: commitment,
      skipPreflight: false,
      maxRetries: 3,
    });
    const confirmation = await connection.confirmTransaction(
      { signature, ...latestBlockhash },
      commitment,
    );
    if (confirmation.value.err) {
      throw new MGMClientError("transaction-failed");
    }
    return signature;
  } catch (error) {
    throw normalizeSolanaError(error);
  }
}
