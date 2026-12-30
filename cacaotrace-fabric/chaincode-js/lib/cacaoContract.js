"use strict";

const { Contract } = require("fabric-contract-api");
const ETAPES = ["RECOLTE", "FERMENTE", "SECHE", "EN_TRANSIT", "LIVRE", "EXPORTE"];

class CacaoContract extends Contract {
  async _lire(ctx, id) {
    const data = await ctx.stub.getState(id);
    if (!data || data.length === 0) throw new Error(`Le lot ${id} n'existe pas`);
    return JSON.parse(data.toString());
  }

  async _ecrire(ctx, lot) {
    await ctx.stub.putState(lot.id, Buffer.from(JSON.stringify(lot)));
  }

  _horodatage(ctx) {
    const ts = ctx.stub.getTxTimestamp();
    return new Date(Number(ts.seconds) * 1000).toISOString();
  }

  async CreerLot(ctx, id, origine, poidsKg) {
    ctx.clientIdentity.assertAttributeValue("role", "cooperative");
    const existant = await ctx.stub.getState(id);
    if (existant && existant.length > 0) throw new Error(`Le lot ${id} existe déjà`);
    const poids = parseInt(poidsKg, 10);
    if (!(poids > 0)) throw new Error("Le poids doit être positif");

    const lot = {
      id,
      origine,
      poidsKg: poids,
      statut: ETAPES[0],
      detenteur: ctx.clientIdentity.getMSPID(),
      majLe: this._horodatage(ctx),
    };
    await this._ecrire(ctx, lot);
    ctx.stub.setEvent("LotCree", Buffer.from(JSON.stringify(lot)));
    return JSON.stringify(lot);
  }

  async AvancerStatut(ctx, id) {
    const lot = await this._lire(ctx, id);
    if (ctx.clientIdentity.getMSPID() !== lot.detenteur) throw new Error("Non détenteur");
    const i = ETAPES.indexOf(lot.statut);
    if (i === ETAPES.length - 1) throw new Error("Dernier statut atteint");
    lot.statut = ETAPES[i + 1];
    lot.majLe = this._horodatage(ctx);
    await this._ecrire(ctx, lot);
    return JSON.stringify(lot);
  }

  async Transferer(ctx, id, nouveauMSP) {
    const lot = await this._lire(ctx, id);
    if (ctx.clientIdentity.getMSPID() !== lot.detenteur) throw new Error("Non détenteur");
    lot.detenteur = nouveauMSP;
    lot.majLe = this._horodatage(ctx);
    await this._ecrire(ctx, lot);
    return JSON.stringify(lot);
  }

  async LireLot(ctx, id) {
    return JSON.stringify(await this._lire(ctx, id));
  }

  async LotsParOrigine(ctx, origine) {
    const query = JSON.stringify({ selector: { origine } });
    const iter = await ctx.stub.getQueryResult(query);
    const res = [];
    while (true) {
      const r = await iter.next();
      if (r.value) res.push(JSON.parse(r.value.value.toString("utf8")));
      if (r.done) {
        await iter.close();
        break;
      }
    }
    return JSON.stringify(res);
  }

  async Historique(ctx, id) {
    const iter = await ctx.stub.getHistoryForKey(id);
    const res = [];
    while (true) {
      const r = await iter.next();
      if (r.value) {
        res.push({
          txId: r.value.txId,
          isDelete: r.value.isDelete,
          valeur: JSON.parse(r.value.value.toString("utf8")),
        });
      }
      if (r.done) {
        await iter.close();
        break;
      }
    }
    return JSON.stringify(res);
  }
}

module.exports = CacaoContract;
