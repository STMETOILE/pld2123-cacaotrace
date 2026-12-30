const { Web3 } = require("web3");
const fs = require("fs");

const web3 = new Web3("http://127.0.0.1:8545");
const abi = JSON.parse(fs.readFileSync("build/CacaoTrace.abi", "utf8"));
const bytecode = "0x" + fs.readFileSync("build/CacaoTrace.bin", "utf8").trim();

(async () => {
  const [deployeur] = await web3.eth.getAccounts();
  const contrat = new web3.eth.Contract(abi);

  const deploiement = contrat.deploy({ data: bytecode, arguments: [] });
  const gas = await deploiement.estimateGas({ from: deployeur });
  console.log("Gas estimé :", gas.toString());

  const instance = await deploiement.send({ from: deployeur, gas: (gas * 12n) / 10n });
  console.log("Contrat déployé à :", instance.options.address);

  fs.writeFileSync("adresse.json", JSON.stringify({ adresse: instance.options.address }, null, 2));
})();
