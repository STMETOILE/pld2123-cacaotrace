const CacaoTrace = artifacts.require("CacaoTrace");

contract("CacaoTrace", (accounts) => {
  const [regulateur, cooperative, exportateur, intrus] = accounts;
  let ct;

  beforeEach(async () => {
    ct = await CacaoTrace.new({ from: regulateur });
    await ct.agreer(cooperative, true, { from: regulateur });
    await ct.agreer(exportateur, true, { from: regulateur });
  });

  // Test 1
  it("crée un lot et émet LotCree", async () => {
    const tx = await ct.creerLot("Soubré", 1200, { from: cooperative });
    assert.equal(tx.logs[0].event, "LotCree");
    const lot = await ct.lot(1);
    assert.equal(lot.poidsKg, "1200");
    assert.equal(lot.detenteur, cooperative);
  });

  // Test 2
  it("refuse la création par un acteur non agréé", async () => {
    try {
      await ct.creerLot("Inconnu", 10, { from: intrus });
      assert.fail("La transaction aurait dû échouer");
    } catch (e) {
      assert.include(e.message, "revert");
    }
  });

  // Test 3
  it("avance le statut d'une étape et émet StatutChange", async () => {
    await ct.creerLot("Daloa", 800, { from: cooperative });
    const tx = await ct.avancerStatut(1, 1, { from: cooperative }); // Recolte (0) -> Fermente (1)
    assert.equal(tx.logs[0].event, "StatutChange");
    assert.equal(tx.logs[0].args.ancien.toString(), "0");
    assert.equal(tx.logs[0].args.nouveau.toString(), "1");
  });

  // Test 4
  it("interdit de sauter une étape du cycle de vie", async () => {
    await ct.creerLot("Daloa", 800, { from: cooperative });
    try {
      await ct.avancerStatut(1, 2, { from: cooperative }); // Recolte -> Seche interdit
      assert.fail("Transition invalide acceptée");
    } catch (e) {
      assert.include(e.message, "revert");
    }
  });

  // Test 5
  it("transfère le lot à un acteur agréé", async () => {
    await ct.creerLot("Gagnoa", 500, { from: cooperative });
    await ct.transferer(1, exportateur, { from: cooperative });
    const lot = await ct.lot(1);
    assert.equal(lot.detenteur, exportateur);
  });

  // Test 6
  it("refuse le transfert vers un destinataire non agréé", async () => {
    await ct.creerLot("Gagnoa", 500, { from: cooperative });
    try {
      await ct.transferer(1, intrus, { from: cooperative });
      assert.fail("Le transfert aurait dû échouer");
    } catch (e) {
      assert.include(e.message, "revert");
    }
  });

  // Test 7 (TD 2 - Certification et liste lotsDe)
  it("permet au régulateur de certifier un lot et liste les lots d'un acteur", async () => {
    await ct.creerLot("San-Pédro", 1500, { from: cooperative });
    const empreinte = web3.utils.sha3("Certificat-Durabilite-2026");
    await ct.certifier(1, empreinte, { from: regulateur });
    const lot = await ct.lot(1);
    assert.equal(lot.certificat, empreinte);

    const liste = await ct.lotsDe(cooperative);
    assert.equal(liste.length, 1);
    assert.equal(liste[0].toString(), "1");
  });

  // Test 8 (TD 2 - Mise en pause Pausable)
  it("bloque les opérations lorsque le contrat est en pause", async () => {
    await ct.pause({ from: regulateur });
    try {
      await ct.creerLot("Man", 400, { from: cooperative });
      assert.fail("Le contrat en pause aurait dû bloquer l'appel");
    } catch (e) {
      assert.include(e.message, "revert");
    }
  });
});
