# Same as last year's, but rev C

A one-screen, unofficial prototype inspired by the Summit Castings quote on [plyxl.com](https://plyxl.com) (YC W27).

On Plyxl's homepage, Tom Kessler asks Summit for prices at 100, 250 and 500: "Same as last year's, but rev C."
This sketch plays with that one sentence. What changed between the two drawings, and what does each change cost?

> Unofficial prototype on sample data. Not made by or affiliated with Plyxl.

## What to try

1. Drag the divider across the drawing, or use the arrow keys or the slider. Four numbered changes appear as it passes them.
2. Point at a change, a number on the drawing, or a cost line. The other two light up with it.
3. Switch off the flange. Tooling stays at $8,400, because the moved boss still needs a new pattern. Switch off the boss too, and it drops to $0.
4. Press **Offer the groove only**: a first order of 100 goes from $13,600.00 to $5,081.25.
5. Edit the reply to Tom, then change something. Your words stay until you ask for the new version.

## The math

```
price each = (unit cost + $300 setup / quantity) / (1 - 28% margin)
```

| | Unit cost | 100 | 250 | 500 | Tooling |
| --- | --- | --- | --- | --- | --- |
| Rev C | 34.44 | $52.00 | $49.50 | $48.67 | $8,400 |
| Rev B | 32.385 | $49.15 | $46.65 | $45.81 | $0 |
| Groove only | 33.585 | $50.81 | $48.31 | $47.48 | $0 |

Everything is computed unrounded in `src/pricing.ts` and rounded only for display, which is why 500 pieces of rev C
total $24,333.33 and not 500 × $48.67.

## What comes from plyxl.com, and what doesn't

- **From Plyxl's example** (read 25 Dec 2026): quote 5182, Summit Castings, Kestrel Marine, Tom's message, the part
  number, the rev C cost lines, the 28% margin, all three rev C prices and the $8,400 pattern and core box. The type and
  the oxblood accent follow the same screen.
- **Made up for this sketch**: rev B, the drawing and its dimensions, the four changes and the reply.

No Plyxl logo, artwork or code is used.

## Run it

```
npm install
npm run dev
npm test
npm run build
```

`dist/` uses relative paths, so it works from any folder on a static host, GitHub Pages included.

Built by Wali Ahed Hussain · [wali.codes](https://wali.codes)
