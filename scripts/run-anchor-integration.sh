#!/bin/sh

set -eu

wallet="$(mktemp -t mgm-anchor-wallet).json"
cleanup() {
  rm -f "$wallet"
}
trap cleanup EXIT INT TERM

solana-keygen new --no-bip39-passphrase --silent --force --outfile "$wallet"
anchor test --provider.cluster localnet --provider.wallet "$wallet"
