/*
 * Ultra Link — couche CEP minimale.
 * Encapsule window.__adobe_cep__ (évalScript, événements, chemins) et l'accès à Node.
 */
(function (global) {
  'use strict';

  const UL = (global.UL = global.UL || {});
  const native = global.__adobe_cep__ || null;
  const isWin = /^Win/i.test(global.navigator.platform);

  const nodeRequire = (global.cep_node && global.cep_node.require) || global.require || null;

  class ULError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code || 'E_UNKNOWN';
    }
  }

  const CEP = {
    available: !!native,
    isWin,

    hostEnv() {
      if (!native) return null;
      try {
        return JSON.parse(native.getHostEnvironment());
      } catch (e) {
        return null;
      }
    },

    /** Identifiant normalisé de l'application hôte : PHXS, PPRO, AEFT. */
    hostId() {
      const env = this.hostEnv();
      const id = env ? env.appName : 'DEV';
      return id === 'PHSP' ? 'PHXS' : id;
    },

    extensionId() {
      return native ? native.getExtensionId() : 'dev';
    },

    extensionPath() {
      if (!native) throw new ULError('E_NO_CEP', 'Environnement CEP indisponible.');
      let p = decodeURI(native.getSystemPath('extension'));
      p = isWin ? p.replace(/^file:\/\/\//, '') : p.replace(/^file:\/\//, '');
      return p.replace(/\\/g, '/');
    },

    evalScript(script) {
      return new Promise((resolve, reject) => {
        if (!native) {
          reject(new ULError('E_NO_CEP', 'Environnement CEP indisponible.'));
          return;
        }
        native.evalScript(script, resolve);
      });
    },

    on(type, listener) {
      if (native) native.addEventListener(type, listener, null);
    },

    dispatch(event) {
      if (!native) return;
      const e = Object.assign({ scope: 'APPLICATION', appId: '', extensionId: this.extensionId(), data: '' }, event);
      if (typeof e.data === 'object') e.data = JSON.stringify(e.data);
      native.dispatchEvent(e);
    },
  };

  UL.CEP = CEP;
  UL.ULError = ULError;
  UL.node = function (name) {
    if (!nodeRequire) throw new ULError('E_NO_NODE', 'Node.js n\'est pas activé dans ce panneau.');
    return nodeRequire(name);
  };
  UL.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
})(window);
