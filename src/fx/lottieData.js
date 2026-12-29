/**
 * Self-contained Lottie v5.7 JSON animation:
 * "Warm Cyber Star-Bloom" — concentric soft peach/mint/lilac rotating orbital rings,
 * pulsing warm cream-gold core star, and orbiting sparkle satellites.
 * Works 100% offline with lottie-web without relying on external CDN JSON URLs.
 */
export const WARM_CYBER_LOTTIE_DATA = {
  v: '5.7.14',
  fr: 60,
  ip: 0,
  op: 180,
  w: 240,
  h: 240,
  nm: 'WarmCyberStarBloom',
  ddd: 0,
  assets: [],
  layers: [
    // Layer 1: Center Glowing Star Core (breathes & rotates gently)
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'StarCore',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: {
          a: 1,
          k: [
            { t: 0, s: [0], e: [360], i: { x: [0.66], y: [1] }, o: { x: [0.33], y: [0] } },
            { t: 180, s: [360] },
          ],
        },
        p: { a: 0, k: [120, 120, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [92, 92, 100], e: [112, 112, 100], i: { x: [0.5, 0.5, 0.5], y: [1, 1, 1] }, o: { x: [0.5, 0.5, 0.5], y: [0, 0, 0] } },
            { t: 90, s: [112, 112, 100], e: [92, 92, 100], i: { x: [0.5, 0.5, 0.5], y: [1, 1, 1] }, o: { x: [0.5, 0.5, 0.5], y: [0, 0, 0] } },
            { t: 180, s: [92, 92, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'StarGroup',
          it: [
            {
              ty: 'sr',
              sy: 1,
              d: 1,
              pt: { a: 0, k: 4 },
              p: { a: 0, k: [0, 0] },
              r: { a: 0, k: 0 },
              ir: { a: 0, k: 16 },
              is: { a: 0, k: 45 },
              or: { a: 0, k: 40 },
              os: { a: 0, k: 15 },
              nm: 'SparkStar',
            },
            {
              ty: 'fl',
              c: { a: 0, k: [1, 0.54, 0.48, 1] },
              o: { a: 0, k: 92 },
              r: 1,
              nm: 'PeachFill',
            },
            {
              ty: 'st',
              c: { a: 0, k: [1, 0.99, 0.96, 1] },
              o: { a: 0, k: 100 },
              w: { a: 0, k: 3 },
              lc: 2,
              lj: 2,
              nm: 'CreamStroke',
            },
            {
              ty: 'tr',
              p: { a: 0, k: [0, 0] },
              a: { a: 0, k: [0, 0] },
              s: { a: 0, k: [100, 100] },
              r: { a: 0, k: 0 },
              o: { a: 0, k: 100 },
            },
          ],
        },
      ],
      ip: 0,
      op: 180,
      st: 0,
    },

    // Layer 2: Inner Mint Halo Ring with Trim Path
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'MintOrbitRing',
      sr: 1,
      ks: {
        o: { a: 0, k: 90 },
        r: {
          a: 1,
          k: [
            { t: 0, s: [0], e: [-360], i: { x: [0.8], y: [1] }, o: { x: [0.2], y: [0] } },
            { t: 180, s: [-360] },
          ],
        },
        p: { a: 0, k: [120, 120, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'RingGroup',
          it: [
            { ty: 'el', d: 1, s: { a: 0, k: [118, 118] }, p: { a: 0, k: [0, 0] }, nm: 'MintCircle' },
            {
              ty: 'st',
              c: { a: 0, k: [0.31, 0.82, 0.75, 1] },
              o: { a: 0, k: 85 },
              w: { a: 0, k: 4.5 },
              lc: 2,
              lj: 2,
              d: [
                { n: 'd', nm: 'dash', v: { a: 0, k: 22 } },
                { n: 'g', nm: 'gap', v: { a: 0, k: 14 } },
              ],
              nm: 'MintDashStroke',
            },
            {
              ty: 'tr',
              p: { a: 0, k: [0, 0] },
              a: { a: 0, k: [0, 0] },
              s: { a: 0, k: [100, 100] },
              r: { a: 0, k: 0 },
              o: { a: 0, k: 100 },
            },
          ],
        },
      ],
      ip: 0,
      op: 180,
      st: 0,
    },

    // Layer 3: Outer Lavender Ring + Orbiting Satellite Beads
    {
      ddd: 0,
      ind: 3,
      ty: 4,
      nm: 'OuterOrbit',
      sr: 1,
      ks: {
        o: { a: 0, k: 95 },
        r: {
          a: 1,
          k: [
            { t: 0, s: [0], e: [360], i: { x: [1], y: [1] }, o: { x: [0], y: [0] } },
            { t: 180, s: [360] },
          ],
        },
        p: { a: 0, k: [120, 120, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'OuterTrack',
          it: [
            { ty: 'el', d: 1, s: { a: 0, k: [176, 176] }, p: { a: 0, k: [0, 0] }, nm: 'TrackCircle' },
            {
              ty: 'st',
              c: { a: 0, k: [0.71, 0.61, 1, 1] },
              o: { a: 0, k: 55 },
              w: { a: 0, k: 2.5 },
              lc: 2,
              lj: 2,
              nm: 'LilacStroke',
            },
            {
              ty: 'tr',
              p: { a: 0, k: [0, 0] },
              a: { a: 0, k: [0, 0] },
              s: { a: 0, k: [100, 100] },
              r: { a: 0, k: 0 },
              o: { a: 0, k: 100 },
            },
          ],
        },
        {
          ty: 'gr',
          nm: 'Sat1',
          it: [
            { ty: 'el', d: 1, s: { a: 0, k: [18, 18] }, p: { a: 0, k: [0, -88] }, nm: 'Bead1' },
            { ty: 'fl', c: { a: 0, k: [1, 0.71, 0.41, 1] }, o: { a: 0, k: 100 }, r: 1, nm: 'ApricotFill' },
            { ty: 'st', c: { a: 0, k: [1, 1, 1, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 3 }, lc: 2, lj: 2, nm: 'WhiteRim1' },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
        {
          ty: 'gr',
          nm: 'Sat2',
          it: [
            { ty: 'el', d: 1, s: { a: 0, k: [14, 14] }, p: { a: 0, k: [76, 44] }, nm: 'Bead2' },
            { ty: 'fl', c: { a: 0, k: [0.31, 0.82, 0.75, 1] }, o: { a: 0, k: 100 }, r: 1, nm: 'MintFill' },
            { ty: 'st', c: { a: 0, k: [1, 1, 1, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 2.5 }, lc: 2, lj: 2, nm: 'WhiteRim2' },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
        {
          ty: 'gr',
          nm: 'Sat3',
          it: [
            { ty: 'el', d: 1, s: { a: 0, k: [15, 15] }, p: { a: 0, k: [-76, 44] }, nm: 'Bead3' },
            { ty: 'fl', c: { a: 0, k: [1, 0.6, 0.72, 1] }, o: { a: 0, k: 100 }, r: 1, nm: 'RoseFill' },
            { ty: 'st', c: { a: 0, k: [1, 1, 1, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 2.5 }, lc: 2, lj: 2, nm: 'WhiteRim3' },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 180,
      st: 0,
    },

    // Layer 4: Soft Pulsing Ambient Backplate Disc
    {
      ddd: 0,
      ind: 4,
      ty: 4,
      nm: 'SoftAura',
      sr: 1,
      ks: {
        o: {
          a: 1,
          k: [
            { t: 0, s: [24], e: [48], i: { x: [0.5], y: [1] }, o: { x: [0.5], y: [0] } },
            { t: 90, s: [48], e: [24], i: { x: [0.5], y: [1] }, o: { x: [0.5], y: [0] } },
            { t: 180, s: [24] },
          ],
        },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [120, 120, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [85, 85, 100], e: [108, 108, 100], i: { x: [0.5, 0.5, 0.5], y: [1, 1, 1] }, o: { x: [0.5, 0.5, 0.5], y: [0, 0, 0] } },
            { t: 90, s: [108, 108, 100], e: [85, 85, 100], i: { x: [0.5, 0.5, 0.5], y: [1, 1, 1] }, o: { x: [0.5, 0.5, 0.5], y: [0, 0, 0] } },
            { t: 180, s: [85, 85, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'gr',
          nm: 'AuraDisc',
          it: [
            { ty: 'el', d: 1, s: { a: 0, k: [148, 148] }, p: { a: 0, k: [0, 0] }, nm: 'Disc' },
            { ty: 'fl', c: { a: 0, k: [1, 0.85, 0.78, 1] }, o: { a: 0, k: 100 }, r: 1, nm: 'WarmGlowFill' },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 180,
      st: 0,
    },
  ],
};
