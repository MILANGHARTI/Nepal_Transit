# MGM (Nepal Transit) — Plain Language Engineering Handbook

Welcome! This document explains the **MGM project** in accessible, plain language. Whether you're revisiting this codebase after a break or building the next iteration, this guide breaks down how everything fits together, why decisions were made, how we squashed real-world bugs, and how top engineers approach building decentralized public-good applications.

---

## 🚌 1. The Big Picture: What is MGM?

Imagine public transit in Kathmandu: buses, micro-buses, and tempos connect millions of commuters every day, but route details, fares, and stop locations often live as an oral tradition passed down at local tea shops and bus stops.

**MGM** bridges this gap. It provides **community-verified public transportation information for Nepal**, allowing commuters to browse routes freely without needing an account or wallet. When commuters want to contribute route updates or verify information, they use their **Solana browser wallet** (like Phantom) as a pseudonymous identity.

Finalized route verifications and contributor reputations live transparently on **Solana Devnet**, while heavy route geometries and searchable maps stay off-chain in Supabase.

---

## 🏗️ 2. Technical Architecture & Codebase Map

The MGM application follows a clean, layered architecture separating UI, Web3 connectivity, database queries, and Solana domain logic.

```
┌─────────────────────────────────────────────────────────┐
│                    Next.js App Router                   │
│          (app/page.tsx, app/layout.tsx, /explore)       │
└───────────────────────────┬─────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────┐
│                 Solana Wallet Provider                  │
│       (components/wallet/wallet-provider.web.tsx)       │
└───────────────────────────┬─────────────────────────────┘
                            │
┌───────────────────────────▼─────────────────────────────┐
│                 @solana/web3.js & SDK                   │
│          (Devnet Connection, RPC, Transactions)         │
└─────────────────────────────────────────────────────────┘
```

### Key Folders & Files

- **`components/wallet/wallet-provider.web.tsx`**: The Web3 heart of the web app. It initializes `@solana/wallet-adapter-react`, connects to Solana Devnet, configures wallet adapters (e.g. Phantom), and monitors genesis hashes to prevent accidental Mainnet transfers.
- **`app/page.tsx`**: The main entry page containing the interactive **Solana Wallet Card** (wallet connection button, shortened address display, SOL balance fetcher, and live Devnet SOL transfer form).
- **`app/layout.tsx`**: The root layout wrapping the application with `SolanaWalletProviderWeb`, global CSS, and wallet modal stylesheets.
- **`packages/mgm-sdk/`**: The core TypeScript SDK hosting domain helper functions, RPC endpoint constants, error normalization logic, and Anchor program helpers.

---

## 🛠️ 3. Technologies Used & Why We Chose Them

1. **Next.js (App Router) + React 19**
   - _Why_: Delivers high-performance server rendering for transit route pages while supporting interactive React client components for Web3 wallet interactions.
2. **Solana Devnet + `@solana/wallet-adapter`**
   - _Why_: Solana provides instant transaction finality (~400ms) with microscopic fees. Devnet allows risk-free testing of contributor reputation and verification logic.
3. **TypeScript (Strict Mode)**
   - _Why_: Guarantees zero type ambiguity across Web3 transactions, public key conversions, and lamport calculations.
4. **Vanilla CSS with Design Tokens**
   - _Why_: Eliminates heavy framework overhead while giving full artistic control over vibrant themes, custom cards, and accessibility contrast ratios.

---

## 🐛 4. Lessons Learned: Bugs Encountered & How We Fixed Them

During the step-by-step development of the wallet integration features, we encountered and solved three distinct technical challenges:

### Bug #1: Phantom Wallet Adapter Instantiation

- **The Issue**: In `wallet-provider.web.tsx`, the `wallets` array was initially empty (`useMemo(() => [], [])`), relying solely on auto-detection. On some browsers, Phantom was not immediately visible in the modal.
- **The Solution**: Explicitly imported `PhantomWalletAdapter` from `@solana/wallet-adapter-wallets` and passed `new PhantomWalletAdapter()` into the `wallets` array.
- **Takeaway**: Always provide explicit wallet adapters alongside Wallet Standard auto-discovery for reliable cross-browser support.

### Bug #2: React 19 Cascading Render Warning (`react-hooks/set-state-in-effect`)

- **The Issue**: When triggering `fetchBalance()` synchronously inside `useEffect`, ESLint raised an error: `Calling setState synchronously within an effect can trigger cascading renders`.
- **The Solution**: Wrapped the balance fetching trigger inside a `setTimeout(() => void fetchBalance(), 0)` schedule and added an unmount guard (`isMounted`).
- **Takeaway**: In modern React 19, side effects that mutate component state asynchronously should be cleanly isolated from the initial synchronous render pass.

### Bug #3: Strict Union Type Mismatch (`StatusBadge`)

- **The Issue**: Setting `<StatusBadge tone="neutral">` threw a TypeScript error because `StatusBadge` only accepts `"green" | "amber" | "navy"`.
- **The Solution**: Updated the tone fallback to `"navy"`.
- **Takeaway**: Strict TypeScript enums prevent unexpected UI styling glitches before code ever hits production.

### Bug #4: Turbopack PostCSS Worker Panic on `@import`

- **The Issue**: When running Next.js dev server with Turbopack, evaluating `@import "maplibre-gl/dist/maplibre-gl.css";` inside `globals.css` caused Turbopack's Node worker process to crash with `node process exited before we could connect with exit status: 0`.
- **The Solution**: Moved the `maplibre-gl.css` import directly into `app/layout.tsx` (`import "maplibre-gl/dist/maplibre-gl.css"`) and configured `next dev --webpack` in `package.json`.
- **Takeaway**: Prefer importing external package stylesheets in Next.js layout files rather than feeding third-party CSS files into Tailwind PostCSS preprocessors.

### Bug #5: React Hydration Mismatch on `WalletMultiButton`

- **The Issue**: Server-side rendered HTML differed from client-side initial render because Solana's `WalletMultiButton` inspects browser wallet availability during client mount.
- **The Solution**: Introduced a `mounted` state guard in `WalletButtonWeb` (`useEffect(() => setMounted(true), [])`) so SSR renders a stable placeholder button until hydration completes.
- **Takeaway**: Guard client-only browser wallet UI components with a mount check to ensure clean, error-free React hydration.

---

## 🚀 5. Best Practices & Future Roadmap

When extending MGM with payments or wallet authentication, structure the codebase with clean boundary separation:

### 💳 Payments Logic (`lib/solana/payments.ts`)

Keep all transaction construction, instruction assembly, fee calculation, and payment confirmation listeners in dedicated utility modules rather than directly inside UI components.

### 🔐 Authentication Logic (`lib/auth/wallet.ts`)

Implement **Sign-In With Solana (SIWS)** by generating cryptographic challenge messages, verifying `signMessage()` signatures on the server, and issuing secure session tokens.

---

_Keep this handbook handy as you continue building MGM! Pseudonymous, community-verified transit is making Nepal's daily commutes easier for everyone._ 🚀
