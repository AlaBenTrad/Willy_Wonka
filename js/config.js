// Configuration : toutes les constantes au même endroit
window.CFG = {
  WEIGHTS: [100, 250, 500, 1000],          // grammes (entiers)
  TILT_PER_KG: 12,                          // degrés par kg d'écart
  MAX_TILT: 15,                             // degrés max
  COLORS: { 100: '#c96a00', 250: '#d62d4f', 500: '#0b8f63', 1000: '#7b2cbf' },
  SIZE: { 100: [0.055, 0.055], 250: [0.07, 0.07], 500: [0.085, 0.085], 1000: [0.105, 0.11] }, // [rayon, hauteur]
  SNAP_RADIUS: 0.3
};
