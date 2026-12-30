const fs = require("fs");
const abi = fs.readFileSync("build/CacaoTrace.abi", "utf8").trim();
const adresse = fs.existsSync("adresse.json")
  ? JSON.parse(fs.readFileSync("adresse.json", "utf8")).adresse
  : "0xREMPLACER_PAR_ADRESSE_DEPLOYEE";

const code = `const ADRESSE = "${adresse}";
const ABI = ${abi};
const STATUTS = ["Récolte", "Fermenté", "Séché", "En transit", "Livré", "Exporté"];

let web3, ct, compte;
const $ = (id) => document.getElementById(id);
const log = (m) => ($("journal").textContent = m + "\\n" + $("journal").textContent);

async function verifierRole() {
  const reg = await ct.methods.regulateur().call();
  const estReg = reg.toLowerCase() === compte.toLowerCase();
  $("zoneRegulateur").style.display = estReg ? "block" : "none";
  $("role").textContent = estReg ? "Régulateur" : "Acteur / Visiteur";
}

$("connecter").onclick = async () => {
  if (!window.ethereum) return alert("Installez MetaMask");
  web3 = new Web3(window.ethereum);
  [compte] = await window.ethereum.request({ method: "eth_requestAccounts" });
  $("compte").textContent = compte;
  ct = new web3.eth.Contract(ABI, ADRESSE);
  await verifierRole();
  window.ethereum.on("accountsChanged", async (c) => {
    compte = c[0];
    $("compte").textContent = compte;
    await verifierRole();
  });
  log("Connecté au réseau (chainId : " + (await web3.eth.getChainId()) + ")");
};

$("btnAgreer").onclick = async () => {
  try {
    const addr = $("acteurAddr").value.trim();
    const ok = $("acteurStatut").value === "true";
    await ct.methods.agreer(addr, ok).send({ from: compte });
    log("Acteur " + addr + " -> agréé = " + ok);
  } catch (e) { log("Erreur : " + (e.innerError?.errorName ?? e.message)); }
};

$("creer").onclick = async () => {
  try {
    const recu = await ct.methods.creerLot($("origine").value, $("poids").value).send({ from: compte });
    log("Lot créé, id " + recu.events.LotCree.returnValues.id + " (tx " + recu.transactionHash + ")");
  } catch (e) { log("Erreur : " + (e.innerError?.errorName ?? e.message)); }
};

$("btnStatut").onclick = async () => {
  try {
    const id = $("idStatut").value;
    const st = $("nouveauStatut").value;
    await ct.methods.avancerStatut(id, st).send({ from: compte });
    log("Lot " + id + " passé au statut : " + STATUTS[Number(st)]);
  } catch (e) { log("Erreur : " + (e.innerError?.errorName ?? e.message)); }
};

$("btnTransferer").onclick = async () => {
  try {
    const id = $("idTransfert").value;
    const vers = $("destinataire").value.trim();
    await ct.methods.transferer(id, vers).send({ from: compte });
    log("Lot " + id + " transféré à " + vers);
  } catch (e) { log("Erreur : " + (e.innerError?.errorName ?? e.message)); }
};

$("voir").onclick = async () => {
  try {
    const l = await ct.methods.lot($("idLot").value).call();
    log(\`Lot \${l.id} | \${l.origine} | \${l.poidsKg} kg | \${STATUTS[Number(l.statut)]} | détenteur \${l.detenteur}\`);
  } catch (e) { log("Lot introuvable"); }
};

$("btnHistorique").onclick = async () => {
  try {
    const id = $("idLot").value;
    const [crees, statuts, transferts] = await Promise.all([
      ct.getPastEvents("LotCree", { filter: { id }, fromBlock: 0, toBlock: "latest" }),
      ct.getPastEvents("StatutChange", { filter: { id }, fromBlock: 0, toBlock: "latest" }),
      ct.getPastEvents("LotTransfere", { filter: { id }, fromBlock: 0, toBlock: "latest" })
    ]);
    const tous = [...crees, ...statuts, ...transferts].sort((a, b) => Number(a.blockNumber) - Number(b.blockNumber));
    if (tous.length === 0) return log("Aucun événement trouvé pour le lot " + id);
    log("--- Chronologie du lot " + id + " ---");
    tous.forEach((ev) => {
      if (ev.event === "LotCree") log(\`[Bloc \${ev.blockNumber}] Création par \${ev.returnValues.par} (\${ev.returnValues.origine}, \${ev.returnValues.poidsKg} kg)\`);
      if (ev.event === "StatutChange") log(\`[Bloc \${ev.blockNumber}] Statut : \${STATUTS[Number(ev.returnValues.ancien)]} -> \${STATUTS[Number(ev.returnValues.nouveau)]}\`);
      if (ev.event === "LotTransfere") log(\`[Bloc \${ev.blockNumber}] Transfert : \${ev.returnValues.de} -> \${ev.returnValues.vers}\`);
    });
  } catch (e) { log("Erreur historique : " + e.message); }
};
`;

fs.writeFileSync("frontend/app.js", code);
console.log("frontend/app.js généré avec succès !");
