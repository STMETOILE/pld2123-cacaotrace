#!/usr/bin/env bash
set -euo pipefail
VERSION=${1:-1.1}
SEQ=${2:-2}
DOM="example"".""com"
NET_DIR="$(cd "$(dirname "$0")/../../fabric-samples/test-network" && pwd)"
CC_DIR="$(cd "$(dirname "$0")/../chaincode-js" && pwd)"

cd "$NET_DIR"
source env-org1.sh
peer lifecycle chaincode package "cacaotrace_${VERSION}.tar.gz" --path "$CC_DIR" --lang node --label "cacaotrace_${VERSION}"
peer lifecycle chaincode install "cacaotrace_${VERSION}.tar.gz"
PKG_ID=$(peer lifecycle chaincode queryinstalled --output json | jq -r ".installed_chaincodes[] | select(.label==\"cacaotrace_${VERSION}\") | .package_id")

source env-org2.sh
peer lifecycle chaincode install "cacaotrace_${VERSION}.tar.gz"

for ORG in 1 2; do
  source "env-org${ORG}.sh"
  peer lifecycle chaincode approveformyorg -o localhost:7050 --ordererTLSHostnameOverride "orderer.${DOM}" --tls --cafile "$ORDERER_CA" \
    --channelID mychannel --name cacaotrace --version "$VERSION" --package-id "$PKG_ID" --sequence "$SEQ" \
    --signature-policy "AND('Org1MSP.peer','Org2MSP.peer')"
done

peer lifecycle chaincode commit -o localhost:7050 --ordererTLSHostnameOverride "orderer.${DOM}" --tls --cafile "$ORDERER_CA" \
  --channelID mychannel --name cacaotrace --version "$VERSION" --sequence "$SEQ" \
  --signature-policy "AND('Org1MSP.peer','Org2MSP.peer')" \
  --peerAddresses localhost:7051 --tlsRootCertFiles "$ORG1_TLS" \
  --peerAddresses localhost:9051 --tlsRootCertFiles "$ORG2_TLS"

echo "Chaincode cacaotrace v${VERSION} (seq ${SEQ}) déployé avec succès !"
