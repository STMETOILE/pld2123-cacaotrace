"use strict";

const { expect } = require("chai");
const sinon = require("sinon");
const CacaoContract = require("../lib/cacaoContract");

describe("CacaoContract — Tests unitaires", () => {
  let contrat, ctx, stub, clientIdentity, etat;

  beforeEach(() => {
    contrat = new CacaoContract();
    etat = new Map();
    stub = {
      getState: sinon.stub().callsFake(async (k) => etat.get(k) || Buffer.alloc(0)),
      putState: sinon.stub().callsFake(async (k, v) => { etat.set(k, v); }),
      getTxTimestamp: sinon.stub().returns({ seconds: 1735560000, nanos: 0 }),
      setEvent: sinon.stub(),
    };
    clientIdentity = {
      assertAttributeValue: sinon.stub(),
      getMSPID: sinon.stub().returns("Org1MSP"),
    };
    ctx = { stub, clientIdentity };
  });

  it("1. Crée un lot valide si l'appelant a le rôle cooperative", async () => {
    const res = JSON.parse(await contrat.CreerLot(ctx, "LOT-01", "Soubré", "1200"));
    expect(res.origine).to.equal("Soubré");
    expect(res.statut).to.equal("RECOLTE");
    expect(res.detenteur).to.equal("Org1MSP");
  });

  it("2. Refuse la création si l'appelant n'a pas le rôle cooperative", async () => {
    clientIdentity.assertAttributeValue.throws(new Error("Attribut manquant"));
    let erreur;
    try {
      await contrat.CreerLot(ctx, "LOT-02", "Daloa", "500");
    } catch (e) { erreur = e; }
    expect(erreur).to.exist;
  });

  it("3. Transfère le lot à Org2MSP et interdit ensuite à Org1MSP de le modifier", async () => {
    await contrat.CreerLot(ctx, "LOT-03", "San-Pédro", "900");
    await contrat.Transferer(ctx, "LOT-03", "Org2MSP");
    let erreur;
    try {
      await contrat.AvancerStatut(ctx, "LOT-03");
    } catch (e) { erreur = e; }
    expect(erreur.message).to.equal("Non détenteur");
  });
});
