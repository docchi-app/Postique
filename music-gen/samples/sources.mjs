// CC0 sample sources (Freesound previews; a preview carries its sound's licence) and the slices we cut from them.
// fetch.mjs re-checks that every page links creativecommons.org/publicdomain/zero/1.0 before downloading.
export const SOUNDS = {
  130421: 'tabla na (mmiron, pack "tabla bols")', 130422: 'tabla na-open', 130428: 'tabla na_sharp', 130426: 'tabla tas', 130416: 'tabla tun',
  130429: 'tabla te', 130418: 'tabla te_2', 130427: 'tabla re', 130423: 'tabla ke_3', 130404: 'tabla ghe_3', 130411: 'tabla ghe_4',
  130409: 'tabla ghe_6', 130414: 'tabla ghe_8', 130407: 'tabla dhec',
  479246: 'dholak loop 85 bpm (iyankc)', 536872: 'dholak bass skin (curesforbrokenhearts)',
  274316: 'ghanta, leather mallet (the_very_Real_Horst)', 668647: 'temple bell 002 (tec_studio)', 390202: 'bell 01 (ganapataye)',
  330410: 'harmonium, all keys + drones (donyaquick)',
};
// name: [soundId, start s, length s, extra]
export const SLICES = {
  tabla_na: [130421, 0, 0.72], tabla_na_open: [130422, 0, 1.4], tabla_na_sharp: [130428, 0, 0.24], tabla_tas: [130426, 0, 1.1],
  tabla_tun: [130416, 0, 1.6], tabla_te: [130429, 0, 0.18], tabla_te2: [130418, 0, 0.33], tabla_re: [130427, 0, 0.28],
  tabla_ke: [130423, 0, 0.08], tabla_ghe: [130404, 0, 1.6], tabla_ghe_short: [130411, 0, 0.8], tabla_ghe_low: [130409, 0, 2.0],
  tabla_ghe_high: [130414, 0, 0.58], tabla_dhec: [130407, 0, 0.33],
  dholak_bass: [479246, 2.456, 0.21], dholak_bass2: [479246, 4.232, 0.34], dholak_tak: [479246, 0.557, 0.35],
  dholak_tak2: [479246, 1.98, 0.34], dholak_tak3: [479246, 3.39, 0.35], dholak_tak4: [479246, 4.807, 0.34],
  dholak_skin: [536872, 0, 1.3],
  ghanta: [274316, 24.909, 4.0], ghanta2: [274316, 33.326, 4.0], temple_bell: [668647, 0, 8.0], bell01: [390202, 0, 8.0],
  // harmonium multi-samples, every 3 semitones; sustain portion (soft attack is added by the sampler)
  harm_48: [330410, 118.0, 6, { midi: 48 }], harm_51: [330410, 145.5, 6, { midi: 51 }], harm_54: [330410, 170.5, 6, { midi: 54 }],
  harm_57: [330410, 201.5, 6, { midi: 57 }], harm_60: [330410, 229.5, 6, { midi: 60 }], harm_63: [330410, 261.0, 6, { midi: 63 }],
  harm_66: [330410, 292.5, 6, { midi: 66 }], harm_69: [330410, 320.0, 6, { midi: 69 }], harm_72: [330410, 348.0, 6, { midi: 72 }],
};
