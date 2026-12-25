/* Ultra Bleu : effets de son (Premiere). Les effets sont ajoutes au clip audio selectionne ; reglages fins dans Controles d'effets. */
window.PLUGIN = {
  id: "ultrableu", nom: "Ultra Bleu", couleur: "#29e3db", encre: "#052523", logo: "img/logo.png", sprite: "wave", audio: true,
  aide: "Sélectionne le clip audio dans la timeline, puis clique un effet. Vitesse : place I et O sur le passage.",
  groupes: [
    { t: "Voix", fx: [
      { id: "aigue", n: "Voix aiguë", wave: "pitch", info: "+4 demi-tons" },
      { id: "grave", n: "Voix grave", wave: "pitch", info: "−4 demi-tons" },
      { id: "meme", n: "Voix mème (wobble)", wave: "wobble" },
      { id: "voixoff", n: "Voix off pro", wave: "warm", info: "compression + égaliseur" },
      { id: "chipmunk", n: "Voix chipmunk", wave: "pitch", info: "+7 demi-tons" },
      { id: "grosse", n: "Grosse voix", wave: "pitch", info: "−7 demi-tons + basses" },
      { id: "robot", n: "Voix robot", wave: "wobble", info: "flanger + chorus" }
    ]},
    { t: "Espace", fx: [
      { id: "reverbS", n: "Réverbe petite pièce", wave: "reverb" },
      { id: "reverbM", n: "Réverbe salle", wave: "reverb" },
      { id: "reverbL", n: "Réverbe cathédrale", wave: "reverb" },
      { id: "etouffe", n: "Son étouffé", wave: "muffle", info: "derrière une porte" },
      { id: "telephone", n: "Téléphone", wave: "phone", info: "garde 400 à 3 200 Hz" },
      { id: "radio", n: "Radio / talkie", wave: "phone", info: "voix étroite + saturation" },
      { id: "echo", n: "Écho", wave: "echo", info: "delay" },
      { id: "reverb_fin", n: "Réverbe de fin (dernière note)", wave: "reverb", call: "VCP_reverbEnd", info: "tête de lecture sur la note" },
      { id: "musiquevoix", n: "Musique sous la voix", wave: "muffle", info: "creuse 200 / 800 / 3000 Hz" }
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
    ]},
    { t: "Vitesse progressive (entre I et O)", fx: [
      { id: "r_slow", n: "Ralentit progressivement", wave: "ramp", ramp: [100, 30, 6], info: "100 → 30 %" },
      { id: "r_slowdrama", n: "Ralenti dramatique", wave: "ramp", ramp: [70, 20, 6], info: "70 → 20 %" },
      { id: "r_fast", n: "Accélère progressivement", wave: "ramp", ramp: [100, 200, 6], info: "100 → 200 %" },
      { id: "r_brake", n: "Freinage sec", wave: "ramp", ramp: [200, 60, 4], info: "200 → 60 %" }
    ]}
  ]
};
