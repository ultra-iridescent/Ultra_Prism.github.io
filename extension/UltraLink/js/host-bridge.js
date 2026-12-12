/*
 * Ultra Link — pont vers ExtendScript.
 * Charge les scripts hôte puis appelle les fonctions ul_* avec des arguments encodés
 * (encodeURIComponent) pour éviter tout problème d'échappement.
 */
(function (UL) {
  'use strict';

  const ADAPTERS = { PHXS: 'ps.jsx', PPRO: 'ppro.jsx', AEFT: 'ae.jsx' };

  function quoteEncoded(value) {
    return '"' + encodeURIComponent(value) + '"';
  }

  async function evalFile(file) {
    const script =
      'try { $.evalFile(new File(decodeURIComponent(' + quoteEncoded(file) + '))); "ok"; }' +
      ' catch (e) { "ERR:" + e.message + " (ligne " + e.line + ")"; }';
    const res = await UL.CEP.evalScript(script);
    if (res !== 'ok') {
      throw new UL.ULError('E_HOST_LOAD', 'Chargement de ' + file.split('/').pop() + ' impossible : ' + res);
    }
  }

  const HostBridge = {
    ready: false,

    async init(hostId) {
      const adapter = ADAPTERS[hostId];
      if (!adapter) throw new UL.ULError('E_UNSUPPORTED', 'Application hôte non prise en charge : ' + hostId);
      const base = UL.CEP.extensionPath() + '/host/';
      for (const f of ['json.jsx', 'core.jsx', 'adapters/' + adapter]) {
        await evalFile(base + f);
      }
      this.ready = true;
    },

    /**
     * Appelle une fonction ul_* de l'hôte.
     * @returns {Promise<any>} le champ `data` de la réponse ; lève ULError si `ok` est faux.
     */
    async call(fn, arg) {
      const script = arg === undefined ? fn + '()' : fn + '(' + quoteEncoded(JSON.stringify(arg)) + ')';
      const raw = await UL.CEP.evalScript(script);
      let res;
      try {
        res = JSON.parse(raw);
      } catch (e) {
        throw new UL.ULError('E_HOST', 'Réponse inattendue de l\'application : ' + String(raw).slice(0, 200));
      }
      if (!res.ok) throw new UL.ULError(res.error.code, res.error.message);
      return res.data;
    },
  };

  UL.HostBridge = HostBridge;
})(window.UL);
