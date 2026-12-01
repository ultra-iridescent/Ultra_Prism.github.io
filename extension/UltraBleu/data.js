/* Ultra Bleu : effets de son (Premiere). Les effets sont ajoutes au clip audio selectionne ; reglages fins dans Controles d'effets. */
window.PLUGIN = {
  id: "ultrableu", nom: "Ultra Bleu", couleur: "#2f6fe0", sprite: "wave", audio: true,
  aide: "Sélectionne le clip audio dans la timeline, puis clique un effet. Vitesse : place I et O sur le passage.",
  groupes: [
    { t: "Voix", fx: [
      { id: "aigue", n: "Voix aiguë", wave: "pitch", info: "+4 demi-tons" },
      { id: "grave", n: "Voix grave", wave: "pitch", info: "−4 demi-tons" },
      { id: "meme", n: "Voix mème (wobble)", wave: "wobble" },
      { id: "voixoff", n: "Voix off pro", wave: "warm", info: "compression + égaliseur" }
    ]},
    { t: "Espace", fx: [
      { id: "reverbS", n: "Réverbe petite pièce", wave: "reverb" },
      { id: "reverbM", n: "Réverbe salle", wave: "reverb" },
      { id: "reverbL", n: "Réverbe cathédrale", wave: "reverb" },
      { id: "etouffe", n: "Son étouffé", wave: "muffle", info: "derrière une porte" }
    ]},
    { t: "Nettoyer", fx: [
      { id: "nettoyer", n: "Nettoyer la voix", wave: "clean", info: "débruitage + de-esser + limiteur" },
      { id: "deesser", n: "De-esser seul", wave: "clean" },
      { id: "limiteur", n: "Limiteur seul", wave: "clean" }
    ]},
    { t: "Vitesse d'un passage (entre I et O)", fx: [
      { id: "v150", n: "Accélérer ×1,5", wave: "speed", speed: 150 },
      { id: "v200", n: "Accélérer ×2", wave: "speed", speed: 200 },
      { id: "v75", n: "Ralentir ×0,75", wave: "speed", speed: 75 },
      { id: "v50", n: "Ralentir ×0,5", wave: "speed", speed: 50 }
    ]}
  ]
};
