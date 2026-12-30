#!/bin/bash
pkill -f "geth.*node" 2>/dev/null
rm -rf node1/geth node2/geth
$HOME/geth-1.13/geth --datadir node1 init genesis.json
$HOME/geth-1.13/geth --datadir node2 init genesis.json
echo "Reinitialisation terminee."
EOFchmod +x start.sh reset.sh
