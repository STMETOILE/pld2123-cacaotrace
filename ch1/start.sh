#!/bin/bash
GETH="$HOME/geth-1.13/geth"

$GETH --datadir node1 --networkid 2123 --port 30303 \
  --http --http.port 8545 --http.api eth,net,web3,admin,txpool,clique \
  --http.corsdomain "*" --authrpc.port 8551 \
  --unlock 0xcb9F08Dde607eE1cc22DA29eEaA1Ded35a8aB1Ae --password pwd.txt --allow-insecure-unlock \
  --mine --miner.etherbase 0xcb9F08Dde607eE1cc22DA29eEaA1Ded35a8aB1Ae --nodiscover > node1.log 2>&1 &

$GETH --datadir node2 --networkid 2123 --port 30304 \
  --http --http.port 8546 --http.api eth,net,web3,admin \
  --authrpc.port 8552 --nodiscover > node2.log 2>&1 &

echo "Noeud 1 et Noeud 2 demarres en arriere-plan."
