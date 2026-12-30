module.exports = {
  networks: {
    development: {
      host: "127.0.0.1",
      port: 8545,
      network_id: "*",
    },
    gethprive: {
      host: "127.0.0.1",
      port: 8545,
      network_id: 2123,
      from: "0xcb9F08Dde607eE1cc22DA29eEaA1Ded35a8aB1Ae",
      gas: 6000000,
    },
  },
  compilers: {
    solc: {
      version: "0.8.24",
      settings: {
        optimizer: { enabled: true, runs: 200 },
        evmVersion: "paris",
      },
    },
  },
};
