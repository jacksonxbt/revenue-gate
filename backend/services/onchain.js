import { ethers } from "ethers";

function env(key, fallback) { return process.env[key] || fallback; }

const ABI = [
  "function recordPayment(bytes32 paymentId, address payer, uint256 confidence, uint256 amount) external",
  "function getGraduationProgress() external view returns (uint256, uint256, uint256, uint256, uint256, bool, uint256)",
  "function isDemoMode() view returns (bool)",
  "function receivingWallet() view returns (address)",
  "function tokenCreator() view returns (address)",
];

let _contract;

function getContract() {
  if (!_contract) {
    const rpc = env("BSC_TESTNET_RPC", "https://data-seed-prebsc-1-s1.bnbchain.org:8545");
    const provider = new ethers.JsonRpcProvider(rpc, 97);
    const wallet = new ethers.Wallet(env("DEPLOYER_PRIVATE_KEY"), provider);
    _contract = new ethers.Contract(env("CONTRACT_ADDRESS"), ABI, wallet);
  }
  return _contract;
}

function getReadContract() {
  const rpc = env("BSC_TESTNET_RPC", "https://data-seed-prebsc-1-s1.bnbchain.org:8545");
  const provider = new ethers.JsonRpcProvider(rpc, 97);
  return new ethers.Contract(env("CONTRACT_ADDRESS"), ABI, provider);
}

// Contracts deployed before the demo update do not expose these selectors.
function isMissingGetter(error) {
  return (ethers.isError(error, "CALL_EXCEPTION") && error.data === "0x")
    || (ethers.isError(error, "BAD_DATA") && error.value === "0x");
}

export async function getPaymentParties(legacyRecipient) {
  if (env("CONTRACT_ADDRESS")) {
    const contract = getReadContract();
    try {
      const receivingWallet = await contract.receivingWallet();
      return { receivingWallet, tokenCreator: await contract.tokenCreator() };
    } catch (error) {
      if (!isMissingGetter(error)) throw error;
    }
  }

  const tokenCreator = env("TOKEN_CREATOR_ADDRESS");
  if (!ethers.isAddress(tokenCreator ?? "") || tokenCreator === ethers.ZeroAddress) {
    throw new Error("Set TOKEN_CREATOR_ADDRESS for a legacy or unconfigured gate");
  }
  return { receivingWallet: legacyRecipient, tokenCreator };
}

export async function recordPaymentOnChain(paymentIdStr, payerAddress, confidence, amountWei) {
  if (!env("CONTRACT_ADDRESS") || !env("DEPLOYER_PRIVATE_KEY")) {
    console.log("On-chain recording skipped: missing CONTRACT_ADDRESS or DEPLOYER_PRIVATE_KEY");
    return null;
  }

  try {
    const contract = getContract();
    const paymentIdHash = ethers.id(paymentIdStr);
    const tx = await contract.recordPayment(paymentIdHash, payerAddress, confidence, amountWei);
    console.log(`Payment recorded on-chain: ${tx.hash}`);
    return tx.hash;
  } catch (err) {
    console.error("On-chain recording failed:", err.message);
    return null;
  }
}

export async function getGraduationProgress() {
  if (!env("CONTRACT_ADDRESS")) return null;

  try {
    const contract = getReadContract();
    const result = await contract.getGraduationProgress();
    let isDemoMode = false;
    try {
      isDemoMode = await contract.isDemoMode();
    } catch (error) {
      if (!isMissingGetter(error)) throw error;
    }
    return {
      isDemoMode,
      totalWeightedScore: Number(result[0]),
      graduationThreshold: Number(result[1]),
      totalPayments: Number(result[2]),
      eligiblePayments: Number(result[3]),
      flaggedPayments: Number(result[4]),
      graduated: result[5],
      progressPercent: Number(result[6]),
    };
  } catch (err) {
    console.error("Failed to read graduation progress:", err.message);
    return null;
  }
}
