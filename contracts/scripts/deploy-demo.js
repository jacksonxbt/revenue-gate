const { deployGate } = require("./deploy");

deployGate(200).catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
