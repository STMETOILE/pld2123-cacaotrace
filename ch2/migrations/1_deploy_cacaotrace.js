const CacaoTrace = artifacts.require("CacaoTrace");

module.exports = async function (deployer, network, accounts) {
  await deployer.deploy(CacaoTrace);
  const ct = await CacaoTrace.deployed();
  if (accounts.length >= 3) {
    await ct.agreer(accounts[1], true);
    await ct.agreer(accounts[2], true);
  }
};
