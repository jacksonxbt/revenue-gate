# Revenue Gate demo runbook

This runbook is for a future authorized deployment, using fresh infrastructure and tBNB on BSC Testnet (chain 97). The original gate, token, fork, and historical evidence are separate. The scripts have not been run for this change.

## Local verification

Requires Node 20+. From the repository root:

```sh
npm ci --prefix contracts
npm test --prefix contracts
npm test --prefix frontend
```

The local migration hook deliberately skips Pancake liquidity on non-BSC chains. The passing test does not establish liquidity or a token phase change on BSC Testnet.

## Prepare the fresh deployment

1. Supply a funded, dedicated testnet deployer through the local process environment as `DEPLOYER_PRIVATE_KEY`. Set `ORACLE_ADDRESS`, `RECIPIENT_ADDRESS`, and `TOKEN_CREATOR_ADDRESS` to the intended public addresses. The token creator must be the actual sender/creator used by the OpenFour launch. The signer on the demo backend must match the oracle. Do not paste credentials into the repo, terminal history, or demo recording.
2. From `contracts/`, run the following only when authorized to deploy. It creates a new gate, prints the deployment hash and address, and confirms threshold 200 and demo mode. The existing `deploy.js` entry point uses 5,000 on testnet.

   ```sh
   npx hardhat run scripts/deploy-demo.js --network bscTestnet
   ```

3. Create a **new** developer-owned fork using OpenFour's [fork-deploy guide](https://github.com/four-meme-community/openfour-docs/tree/main/developer/fork-deploy). The gate script does not deploy the fork. In OpenFour's `developer/startup` tooling, use the documented custom-preset flow (`register.js`, then `create-and-trade.js`). Use this repo's [Revenue Gate preset](../contracts/contracts/openfour/presets/revenue-gate.json), [migration module and validator](../contracts/contracts/openfour/README.md) as the inputs. Work on a local copy of the preset and replace its historical `create.migrate.revenueGate` with the newly deployed gate. Register against the **new** Registry, then create one token as the configured creator. Keep the create and trade stages separately observable. Verify the fresh token, vault, Core, and migrate module addresses and confirm the module is bound to the new gate.
4. Start an isolated backend with the new `CONTRACT_ADDRESS` and matching `RECIPIENT_ADDRESS`. Use a separate ledger such as `USE_DYNAMO=false` on a dedicated demo process. Supply `OPENFOUR_CONFIG_PATH` pointing to a separate copy of [the configuration schema](../backend/openfour.json) populated with the fresh deployment's addresses, preset and transaction references. Use HTTPS for a hosted frontend and same-origin API. A legacy gate without address getters needs explicit `TOKEN_CREATOR_ADDRESS` for the backend payment flow.

## Record both outcomes with the same token

1. With the gate below 200, make the testnet sale reach its soft cap without exhausting the sale inventory. Record the buy hash, Trading phase and migration refusal. Open the Gate screen and check for **Demo threshold: 200 (real rule: 5,000)**.
2. Show a blocked payment using a controlled testnet example from the receiving wallet or the creator. Submitting the transfer hash to the backend should return **Payer cannot be the receiving wallet** before scoring. The rejected verification does not reverse a transfer already broadcast. A separate score-59 example from an allowed payer can be recorded as flagged and must add zero points.
3. Verify distinct testnet payments from wallets other than the recipient and creator. Only scores of at least 60 contribute. Continue until the actual counted sum reaches 200 and confirm the gate opens. For a deterministic rehearsal using direct oracle records, label the scores as fixtures and keep their evidence separate from backend-assessed payments.
4. Opening the gate does not itself migrate the token. Trigger the normal OpenFour migration check with a qualifying buy on the same token. If the fork exposes a permissioned explicit migration action, follow its documented Core flow. Record the successful migration event, token phase and destination pool. If a transaction fails, report the actual failure rather than marking the token graduated.
5. Fill in the README evidence only after observing each outcome. Record network, addresses, blocked evidence and successful hash, and keep testnet payments separate from evidence of customer demand.
