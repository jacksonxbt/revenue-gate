# Revenue Gate

## Demo and submission links

| Artifact | Link |
|---|---|
| Live HTTPS demo | TODO — fresh demo URL |
| Demo video | TODO — recorded walkthrough |
| Pitch video | TODO — founder pitch |
| HackQuest submission | TODO — project submission permalink |

Use [the demo runbook](docs/DEMO_RUNBOOK.md) for the fresh BSC Testnet setup and recording checklist. The historical `frontend/revenue-gate-ui` branch is superseded by the integrated frontend on `main`.

A launch mechanism for OpenFour on BNB Chain: a token graduates only when people have paid for the product behind it.

Today a token graduates on trading volume, which a few wallets can manufacture by trading with each other. Revenue Gate replaces that condition. Product payments are checked on-chain, the paying wallet is scored by an AI model, and OpenFour is allowed to graduate the token only once counted payments reach a threshold.

Everything here runs on BNB Smart Chain testnet (chain 97) with test funds only.

## How it works

1. A user pays 0.01 tBNB for the product, an AI-written research report.
2. The server reads the transfer from the chain and checks that it succeeded, went to the quoted address, sent the full amount and has not been used before. A payment by the receiving wallet or token creator is rejected before scoring and again by the new gate contract.
3. The paying wallet is scored from 0 to 100. Fixed rules give points for transactions sent (BNB testnet plus BNB mainnet, up to 50), balance held (up to 25) and being a personal wallet rather than a contract (15). An AI model explains the result and can move it by up to 5 points. The Gate page shows the full table.
4. The server, acting as oracle, records the payment and score in the `RevenueGate` contract. A score of 60 or more counts and is added to the total; anything lower is recorded but not counted.
5. When counted scores reach the immutable constructor threshold (5,000 for the real rule, 200 for a labeled demo), `RevenueGate.graduated()` becomes true.
6. OpenFour asks our migrate module before graduating a token. The module answers yes only if the sale conditions are met and the gate is open.

## OpenFour integration

OpenFour builds each token from five modules: token, vault, pricing curve, trade rules and migrate. We reuse the first four unchanged and replace the migrate module, which is the one that decides graduation.

- `contracts/contracts/openfour/modules/RevenueGateMigrateModule.sol` is adapted from OpenFour's `FairLaunchMigrateModule`. It adds one condition to `evaluate()` and re-checks it in `executeMigration()`.
- A "Revenue Gate" preset combines OpenFour's standard token and vault, the FairLaunch curve, trade and custom-data modules, and our migrate module.
- The preset is registered on a developer-owned OpenFour fork on BNB testnet, created with OpenFour's `developer/fork-deploy` tool. It is not on the official OpenFour registry, which requires their review and audit.

More detail: [`contracts/contracts/openfour/README.md`](contracts/contracts/openfour/README.md).

## Testnet evidence

The addresses and transactions below are historical evidence from the original BSC Testnet deployment and can be opened on [BscScan Testnet](https://testnet.bscscan.com/). The new contract has not been deployed.

| Deployment or test | Evidence |
|---|---|
| Original 5,000-point gate | 78 qualifying points; sale soft cap met, migration blocked. |
| Local 200-point demo gate | Hardhat transaction exercised the successful migration hook, using a stand-in Core and no router. The unchanged hook explicitly skips liquidity on this chain. |
| Fresh BSC Testnet demo gate and token | Pending deployment; no address or transaction hash yet. |
| Fresh blocked and successful migration transactions | Pending testnet walkthrough; see the runbook. |

| What | Address or transaction |
|---|---|
| RevenueGate contract (source verified) | `0x0423Ecb894B4C133EcAB0B540cf1dD8e46af263E` |
| OpenFour Core (our fork) | `0x47bbd1Fef75cD12EE89d66375652DFDaC3D34f15` |
| OpenFour Registry (our fork) | `0x60fC4573E855352aac3b4DB1Ee32a78558902313` |
| Revenue Gate preset id | `1795681909735` |
| RevenueGateMigrateModule implementation | `0xC681E759cE87681C7E4Df7b7e4d6c47FFABDDaf3` |
| RevenueGatePresetValidator | `0xA823a15742867A101Bd2B029ED907493535D69B2` |
| Token: Revenue Gate Demo (RGATE) | `0xBb9C33F7c3A0813ed8b7DC767ce577DF305816aE` |
| RGATE vault | `0x81C57D30548de9c89399480766Dd340A427838E4` |
| RGATE migrate module instance | `0xf62f8f7451ae6dad3aa1380844719bc908AD8872` |
| RGATE create transaction | `0xef7abaacc087fee08fd6b0c336cfb67e420c745c9dbcafea5e32049cc69c304c` |
| RGATE buy that passed the soft cap | `0xa051b3f4dc4e70b3782c218e252943bb8740f8aca02a83e0168d795b83ddc36d` |

Product payments made through the app on 26 Nov 2026:

| Payment transaction | Wallet score | Verdict | Recorded in the gate by |
|---|---|---|---|
| `0x70627e88fae51d7b145c6b6cebd27145c41d260875ec559abc84a466d605dada` | 55 | Not counted | `0x244d8b8ca5ad11c7f05bd87df7bffd4f310b6737bd429596bc43dcbb9ebaddec` |
| `0x0e3f36a37b8e7c0857cb5e93b91647e4b218609c67d56ec8a522ac4a6d19060a` | 55 | Not counted | `0x38b8e275702cb07832ad1d738b6d70d9e7cec5dd860c09df47b47ff0655316ec` |
| `0xe686cce522e44e7ea292bb5a67dcf39e9edd390c6b7fa3230144ac5387df8b46` | 78 | Counted | `0xd37bfaa33e1c95a2ca055fc19b4fbeb76c18adfab3ee37ebe444e0d4e85be336` |

What was observed on-chain:

- RGATE raised 0.002 tBNB against a 0.001 soft cap, so its sale condition is met.
- After that buy the token stayed in the Trading phase and no `MigrateExecuted` event was emitted.
- Read as OpenFour Core, the module's `evaluate()` returned `canMigrate = false` with the reason "Revenue gate closed: verified product payments are below the threshold".
- The gate holds 6 recorded payments: the three above, two others that scored 25, and one earlier test record. One is counted, so the total score is 78 of 5,000.

Tests:

- `contracts`: 21 passing (11 for `RevenueGate`, 10 for `RevenueGateMigrateModule`).
- `frontend`: 5 passing.

## What is not proven

- **Successful graduation remains unproven on BSC Testnet.** The blocked outcome was observed on the original deployment. The local success test does not prove pool creation or a token phase change on BSC Testnet.
- **Historical self-payments remain in the original deployment.** The two 55-point transfers came from the receiving wallet. The new contract and backend reject direct self-payments from the configured recipient or creator. Independent customer demand remains unproven.
- **The oracle is trusted.** Only the server's wallet can write scores to the contract.
- **Wallet scoring is shallow.** It uses balance, transaction count and whether the address is a contract. A wallet with 3 sent transactions and 0.02 BNB already counts, so an attacker could prepare wallets to pass.
- **The two payments that scored 55 were scored under the earlier, stricter rules** (AI-only scoring, testnet history only). The rules changed on 26 Nov 2026. The payment that scored 78 was made under the new rules, from wallet `0xb2b077da332ad4b36fe3956c1b185a8f1da2106d`, which is not the receiving wallet.
- **Reports are not fact-checked.** They come from the model's own knowledge, without live market data.
- **Not on the official OpenFour registry.** Listing requires OpenFour's review and audit.
- The original hosted app used plain HTTP. The fresh HTTPS demo is pending.

## Repository layout

| Path | Contents |
|---|---|
| `contracts/` | `RevenueGate.sol`, the OpenFour migrate module, vendored OpenFour interfaces, Hardhat tests, deployment records |
| `backend/` | Node.js API: quotes, on-chain payment checks, AI scoring and reports, oracle writes, OpenFour status reads |
| `frontend/` | Dependency-free web app, served by the backend |
| `docs/` | Product spec, decisions, tasks and demo outline |

## Run it locally

Requires Node 20 or newer.

```bash
cp .env.example .env        # fill in GROQ_API_KEY, DEPLOYER_PRIVATE_KEY (a testnet-only wallet)
cd backend && npm install && npm start
# open http://localhost:3001
```

Contract tests:

```bash
cd contracts && npm install && npx hardhat test
```

Frontend tests:

```bash
cd frontend && npm test
```

`USE_DYNAMO=true` switches storage from in-memory to DynamoDB and also saves reports to S3; it needs AWS credentials with access to the `RevenueGate*` tables.

## API

All routes are `POST` with a JSON body, under `/api`.

| Route | Purpose |
|---|---|
| `/api/quote` | Create a 15-minute quote for a report on an asset |
| `/api/payment` | Check a transfer on-chain, reject direct self-payments, score the sender, record it in the gate |
| `/api/report` | Return the report for a paid request |
| `/api/launch` | Gate progress read from the contract, payment list, OpenFour token status |

## Built with

Solidity 0.8.24 and Hardhat; Node.js with ethers v6; Groq API (`openai/gpt-oss-120b`) for scoring and reports; AWS EC2, DynamoDB, S3 and CloudWatch.

## Licences

This project is MIT licensed (see `LICENSE`). Files under `contracts/contracts/openfour/interfaces`, `libraries` and `helpers` are copied unchanged from [four-meme-community/openfour-docs](https://github.com/four-meme-community/openfour-docs) and keep their MIT SPDX headers.
