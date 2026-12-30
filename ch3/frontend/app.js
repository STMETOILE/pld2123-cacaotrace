const ADRESSE = "0xe78A0F7E598Cc8b0Bb87894B0F60dD2a88d6a8Ab";
const ABI = [{"inputs":[],"stateMutability":"nonpayable","type":"constructor"},{"inputs":[],"name":"EnforcedPause","type":"error"},{"inputs":[],"name":"ExpectedPause","type":"error"},{"inputs":[{"internalType":"uint256","name":"id","type":"uint256"}],"name":"LotInconnu","type":"error"},{"inputs":[{"internalType":"address","name":"qui","type":"address"}],"name":"NonAgree","type":"error"},{"inputs":[{"internalType":"uint256","name":"id","type":"uint256"},{"internalType":"address","name":"qui","type":"address"}],"name":"NonDetenteur","type":"error"},{"inputs":[{"internalType":"enum CacaoTrace.Statut","name":"de","type":"uint8"},{"internalType":"enum CacaoTrace.Statut","name":"vers","type":"uint8"}],"name":"TransitionInvalide","type":"error"},{"anonymous":false,"inputs":[{"indexed":true,"internalType":"address","name":"acteur","type":"address"},{"indexed":false,"internalType":"bool","name":"agree","type":"bool"}],"name":"ActeurAgree","type":"event"},{"anonymous":false,"inputs":[{"indexed":true,"internalType":"uint256","name":"id","type":"uint256"},{"indexed":false,"internalType":"bytes32","name":"empreinte","type":"bytes32"}],"name":"LotCertifie","type":"event"},{"anonymous":false,"inputs":[{"indexed":true,"internalType":"uint256","name":"id","type":"uint256"},{"indexed":true,"internalType":"address","name":"par","type":"address"},{"indexed":false,"internalType":"string","name":"origine","type":"string"},{"indexed":false,"internalType":"uint256","name":"poidsKg","type":"uint256"}],"name":"LotCree","type":"event"},{"anonymous":false,"inputs":[{"indexed":true,"internalType":"uint256","name":"id","type":"uint256"},{"indexed":true,"internalType":"address","name":"de","type":"address"},{"indexed":true,"internalType":"address","name":"vers","type":"address"}],"name":"LotTransfere","type":"event"},{"anonymous":false,"inputs":[{"indexed":false,"internalType":"address","name":"account","type":"address"}],"name":"Paused","type":"event"},{"anonymous":false,"inputs":[{"indexed":true,"internalType":"uint256","name":"id","type":"uint256"},{"indexed":false,"internalType":"enum CacaoTrace.Statut","name":"ancien","type":"uint8"},{"indexed":false,"internalType":"enum CacaoTrace.Statut","name":"nouveau","type":"uint8"}],"name":"StatutChange","type":"event"},{"anonymous":false,"inputs":[{"indexed":false,"internalType":"address","name":"account","type":"address"}],"name":"Unpaused","type":"event"},{"inputs":[{"internalType":"address","name":"","type":"address"}],"name":"acteursAgrees","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"address","name":"acteur","type":"address"},{"internalType":"bool","name":"agree","type":"bool"}],"name":"agreer","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"id","type":"uint256"},{"internalType":"enum CacaoTrace.Statut","name":"nouveau","type":"uint8"}],"name":"avancerStatut","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"id","type":"uint256"},{"internalType":"bytes32","name":"empreinte","type":"bytes32"}],"name":"certifier","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"string","name":"origine","type":"string"},{"internalType":"uint256","name":"poidsKg","type":"uint256"}],"name":"creerLot","outputs":[{"internalType":"uint256","name":"id","type":"uint256"}],"stateMutability":"nonpayable","type":"function"},{"inputs":[{"internalType":"uint256","name":"id","type":"uint256"}],"name":"lot","outputs":[{"components":[{"internalType":"uint256","name":"id","type":"uint256"},{"internalType":"string","name":"origine","type":"string"},{"internalType":"uint256","name":"poidsKg","type":"uint256"},{"internalType":"enum CacaoTrace.Statut","name":"statut","type":"uint8"},{"internalType":"address","name":"detenteur","type":"address"},{"internalType":"uint256","name":"majLe","type":"uint256"},{"internalType":"bytes32","name":"certificat","type":"bytes32"}],"internalType":"struct CacaoTrace.Lot","name":"","type":"tuple"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"address","name":"detenteur","type":"address"}],"name":"lotsDe","outputs":[{"internalType":"uint256[]","name":"","type":"uint256[]"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"pause","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[],"name":"paused","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"regulateur","outputs":[{"internalType":"address","name":"","type":"address"}],"stateMutability":"view","type":"function"},{"inputs":[],"name":"totalLots","outputs":[{"internalType":"uint256","name":"","type":"uint256"}],"stateMutability":"view","type":"function"},{"inputs":[{"internalType":"uint256","name":"id","type":"uint256"},{"internalType":"address","name":"vers","type":"address"}],"name":"transferer","outputs":[],"stateMutability":"nonpayable","type":"function"},{"inputs":[],"name":"unpause","outputs":[],"stateMutability":"nonpayable","type":"function"}];
const STATUTS = ["Récolte", "Fermenté", "Séché", "En transit", "Livré", "Exporté"];

let web3, ct, compte;
const $ = (id) => document.getElementById(id);
const log = (m) => ($("journal").textContent = m + "\n" + $("journal").textContent);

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
    await ct.methods.avancerStatut(Number(id), Number(st)).send({ from: compte });
    log("Lot " + id + " passé au statut : " + STATUTS[Number(st)]);
  } catch (e) { log("Erreur : " + (e.innerError?.errorName ?? e.message)); }
};

$("btnTransferer").onclick = async () => {
  try {
    const id = $("idTransfert").value;
    const vers = $("destinataire").value.trim();
    await ct.methods.transferer(Number(id), vers).send({ from: compte });
    log("Lot " + id + " transféré à " + vers);
  } catch (e) { log("Erreur : " + (e.innerError?.errorName ?? e.message)); }
};

$("voir").onclick = async () => {
  try {
    const l = await ct.methods.lot($("idLot").value).call();
    log(`Lot ${l.id} | ${l.origine} | ${l.poidsKg} kg | ${STATUTS[Number(l.statut)]} | détenteur ${l.detenteur}`);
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
      if (ev.event === "LotCree") log(`[Bloc ${ev.blockNumber}] Création par ${ev.returnValues.par} (${ev.returnValues.origine}, ${ev.returnValues.poidsKg} kg)`);
      if (ev.event === "StatutChange") log(`[Bloc ${ev.blockNumber}] Statut : ${STATUTS[Number(ev.returnValues.ancien)]} -> ${STATUTS[Number(ev.returnValues.nouveau)]}`);
      if (ev.event === "LotTransfere") log(`[Bloc ${ev.blockNumber}] Transfert : ${ev.returnValues.de} -> ${ev.returnValues.vers}`);
    });
  } catch (e) { log("Erreur historique : " + e.message); }
};
