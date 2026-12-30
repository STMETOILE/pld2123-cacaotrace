const { Web3 } = require("web3");
const fs = require("fs");

const web3ws = new Web3("ws://127.0.0.1:8545");
const abi = JSON.parse(fs.readFileSync("build/CacaoTrace.abi", "utf8"));
const { adresse } = JSON.parse(fs.readFileSync("adresse.json", "utf8"));
const ctws = new web3ws.eth.Contract(abi, adresse);

const FICHIER_INDEX = "index_evenements.json";
if (!fs.existsSync(FICHIER_INDEX)) fs.writeFileSync(FICHIER_INDEX, "[]");

function enregistrerEvenement(type, ev) {
  const index = JSON.parse(fs.readFileSync(FICHIER_INDEX, "utf8"));
  const entree = {
    type,
    bloc: Number(ev.blockNumber),
    transaction: ev.transactionHash,
    donnees: JSON.parse(JSON.stringify(ev.returnValues, (_, v) => typeof v === "bigint" ? v.toString() : v))
  };
  index.push(entree);
  fs.writeFileSync(FICHIER_INDEX, JSON.stringify(index, null, 2));
  console.log(`[${type}] Enregistré dans ${FICHIER_INDEX} :`, entree.donnees);
}

const subCree = ctws.events.LotCree();
subCree.on("data", (ev) => enregistrerEvenement("LotCree", ev));
subCree.on("error", console.error);

const subTransfere = ctws.events.LotTransfere();
subTransfere.on("data", (ev) => enregistrerEvenement("LotTransfere", ev));
subTransfere.on("error", console.error);

console.log("Écoute temps réel active sur le contrat :", adresse);
