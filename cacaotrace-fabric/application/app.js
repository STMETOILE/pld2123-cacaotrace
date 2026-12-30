"use strict";

const grpc = require("@grpc/grpc-js");
const { connect, signers } = require("@hyperledger/fabric-gateway");
const crypto = require("crypto");
const fs = require("fs");
const path = require("path");

const DOM = ["example", "com"].join(".");
const NET = path.resolve(__dirname, "../../fabric-samples/test-network");
const ORG1 = path.join(NET, "organizations", "peerOrganizations", "org1." + DOM);

async function main() {
  const tlsRootCert = fs.readFileSync(path.join(ORG1, "peers", "peer0.org1." + DOM, "tls", "ca.crt"));
  const client = new grpc.Client("localhost:7051", grpc.credentials.createSsl(tlsRootCert), {
    "grpc.ssl_target_name_override": "peer0.org1." + DOM,
  });

  const certDir = path.join(ORG1, "users", "coop1@org1." + DOM, "msp", "signcerts");
  const cert = fs.readFileSync(path.join(certDir, fs.readdirSync(certDir)[0]));
  const keyDir = path.join(ORG1, "users", "coop1@org1." + DOM, "msp", "keystore");
  const keyPem = fs.readFileSync(path.join(keyDir, fs.readdirSync(keyDir)[0]));
  const signer = signers.newPrivateKeySigner(crypto.createPrivateKey(keyPem));

  const gateway = connect({
    client,
    identity: { mspId: "Org1MSP", credentials: cert },
    signer,
  });

  try {
    const network = gateway.getNetwork("mychannel");
    const contract = network.getContract("cacaotrace");

    console.log("1. Création de LOT-GW-01 via Fabric Gateway...");
    const cree = await contract.submitTransaction("CreerLot", "LOT-GW-01", "Soubre", "850");
    console.log("   Résultat :", JSON.parse(Buffer.from(cree).toString()));

    console.log("2. Avancement du statut...");
    await contract.submitTransaction("AvancerStatut", "LOT-GW-01");

    console.log("3. Requête riche CouchDB LotsParOrigine('Soubre')...");
    const parOrigine = await contract.evaluateTransaction("LotsParOrigine", "Soubre");
    console.log("   Lots de Soubré :", JSON.parse(Buffer.from(parOrigine).toString()));

    console.log("4. Historique complet de LOT-GW-01...");
    const hist = await contract.evaluateTransaction("Historique", "LOT-GW-01");
    console.log("   Historique :", JSON.parse(Buffer.from(hist).toString()));
  } finally {
    gateway.close();
    client.close();
  }
}

main().catch(console.error);
