const hre = require("hardhat");

async function deployGate(threshold) {
  const { ethers } = hre;
  const network = await ethers.provider.getNetwork();
  if (hre.network.name !== "bscTestnet" || network.chainId !== 97n) {
    throw new Error("Use the bscTestnet network (chain 97)");
  }

  const addresses = ["ORACLE_ADDRESS", "RECIPIENT_ADDRESS", "TOKEN_CREATOR_ADDRESS"].map((name) => {
    const value = process.env[name];
    if (!ethers.isAddress(value ?? "") || ethers.getAddress(value) === ethers.ZeroAddress) {
      throw new Error(`Set ${name} to a nonzero testnet address`);
    }
    return ethers.getAddress(value);
  });
  const [oracle, receivingWallet, tokenCreator] = addresses;
  const gate = await ethers.deployContract("RevenueGate", [oracle, threshold, receivingWallet, tokenCreator]);
  await gate.waitForDeployment();
  console.log("Deployment transaction:", gate.deploymentTransaction().hash);
  console.log("CONTRACT_ADDRESS=" + await gate.getAddress());
  console.log("Threshold:", (await gate.graduationThreshold()).toString());
  console.log("Demo mode:", await gate.isDemoMode());
}

if (require.main === module) {
  deployGate(5000).catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
}

module.exports = { deployGate };
