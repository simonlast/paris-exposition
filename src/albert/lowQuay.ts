import { levels } from './quayLevels.ts'
import { bush } from '../gardens.ts'
import { flagstone, box, group, groundSheet, quayBox, stone } from '../kit.ts'
import { bank, deck, flights, joint, landings, lineAt, lipWidth, notch, reach } from './quayPlan.ts'
import { frames, toPlate, type Plate } from './plan.ts'
import { footing, souks } from './souksPlan.ts'

// The low quay of the Cours Albert Ier, cut out of the bank. The lines come from
// plates IX and XI, the heights from an air photograph; see quayPlan.ts. The
// parapet is in quayParapet.ts. What grows on the strip is inferred except for
// the hedge that plate IX draws.
const gravel = 0xcdc8c1
const pale = 0xb9a482
const coping = 0xb9af9a
const inFrame = (plate: Plate, fn: () => void) =>
  group(frames[plate].x, 0, frames[plate].z, frames[plate].bearing, fn)

export function albertQuay() {
  for (const { plate, parapet, strip, lip } of bank) {
    const [west, east] =
      plate === 'XI'
        ? [toPlate(plate, reach.west, 0)[0], toPlate(plate, joint, -10)[0]]
        : [toPlate(plate, joint, -10)[0], toPlate(plate, reach.east, -40)[0]]
    // Stretches between all bends, so that every piece is a straight box.
    const cuts = [
      ...new Set([
        west,
        east,
        ...[...parapet, ...strip, ...lip].map(([x]) => x),
        ...(plate === 'XI' ? [...deck, souks.stairs.x0, souks.stairs.x1] : notch),
      ]),
    ]
      .filter((x) => x >= west && x <= east)
      .sort((a, b) => a - b)
    const run = (line: typeof parapet, a: number, b: number, fn: (long: number) => void) => {
      const [p, q] = [lineAt(line, a + 1e-4), lineAt(line, b - 1e-4)]
      group((a + b) / 2, 0, (p + q) / 2, (Math.atan2(q - p, b - a) * 180) / Math.PI, () =>
        fn(Math.hypot(b - a, q - p)),
      )
    }
    inFrame(plate, () => {
      for (let i = 1; i < cuts.length; i++) {
        const [a, b] = [cuts[i - 1], cuts[i]]
        const court = plate === 'XI' && a >= deck[0] - 0.01 && b <= deck[1] + 0.01
        const open = plate === 'IX' && a >= notch[0] - 0.01 && b <= notch[1] + 0.01
        const jump = Math.abs(lineAt(strip, a + 1e-4) - lineAt(strip, b - 1e-4)) > 3
        // The avenue ends at the parapet.
        const sunk = court && a >= souks.stairs.x0 - 0.01 && b <= souks.stairs.x1 + 0.01
        if (sunk) groundSheet((a + b) / 2, 0, souks.stairs.z - 21, b - a, 42, gravel)
        else {
          // Where the parapet bends, the ground behind it turns away from its
          // neighbours. A straight piece closes the gap.
          const [p, q] = [lineAt(parapet, a + 1e-4), lineAt(parapet, b - 1e-4)]
          if (Math.abs(q - p) > 0.05 * (b - a))
            groundSheet((a + b) / 2, 0, Math.min(p, q) - 21, b - a + 4, 42, gravel)
          run(parapet, a, b, (long) => {
            groundSheet(0, 0, -21, long + (court ? 0 : 0.3), 42, gravel)
            // The two plates are not quite parallel.
            if (a === (plate === 'XI' ? cuts.at(-2) : west))
              groundSheet(0, 0, -22.5, long + 3, 39, gravel)
            // The bank beyond is square to the river, not to the plate. This closes the
            // thin wedge between them, which lies in the road at the Pont des Invalides.
            if (plate === 'IX' && b === east) groundSheet(long / 2, -0.008, -21, 2, 42, gravel)
            if (!court) quayBox(0, -9, 0.06, long + 0.02, 8.98, 0.2, pale)
          })
        }
        // Planted strip, held by its own wall.
        if (!court && !jump && !open) {
          const [p, q] = [lineAt(parapet, (a + b) / 2), lineAt(strip, (a + b) / 2)]
          run(strip, a, b, (long) => {
            groundSheet(0, levels.strip, (p - q) / 2 - 0.2, long + 0.02, q - p, gravel)
            quayBox(0, -9, -0.2, long + 0.02, 9.02 + levels.strip, 0.42, pale)
            flagstone(0, levels.strip + 0.02, -0.2, long + 0.02, 0.14, 0.5, coping)
          })
        }
        run(lip, a, b, (long) => {
          const back = lineAt(parapet, (a + b) / 2) - lineAt(lip, (a + b) / 2)
          groundSheet(0, levels.quay, back / 2, long + 0.3, -back, gravel)
          quayBox(0, -9, lipWidth / 2, long + 0.06, 8.7 + levels.edge, lipWidth, pale)
          // Edge stones, no two courses the same length.
          const n = Math.max(1, Math.round(long / 1.7))
          const joints = Array.from(
            { length: n + 1 },
            (_, k) => ((k + (k % n ? 0.32 * Math.sin(k * 12.9 + a) : 0)) * long) / n - long / 2,
          )
          for (let k = 0; k < n; k++) {
            const tone = [0xc9bda6, 0xc2b69f, 0xcfc4ae][
              Math.floor(Math.abs(Math.sin(k * 7.7 + a)) * 2.99)
            ]
            flagstone(
              (joints[k] + joints[k + 1]) / 2,
              levels.edge - 0.32,
              lipWidth / 2 + 0.02,
              joints[k + 1] - joints[k] - 0.006,
              0.32,
              lipWidth,
              tone,
            )
          }
        })
      }
      for (const l of landings) {
        if (l.plate !== plate) continue
        const [a, b, c, d] = l.box
        quayBox((a + b) / 2, -9, (c + d) / 2, b - a, 8.89 + l.y, d - c, pale)
        flagstone((a + b) / 2, l.y - 0.11, (c + d) / 2, b - a + 0.06, 0.14, d - c + 0.06, coping)
      }
      for (const f of flights) {
        if (f.plate !== plate || f.cased) continue
        const n = Math.round((f.top - f.foot) / 0.16),
          tread = (f.to - f.from) / n,
          rise = (f.top - f.foot) / n
        for (let k = 0; k < n; k++) {
          const s = f.from + tread * (k + 0.5),
            y = f.top - rise * k
          if (k === n) continue
          if (f.along === 'x')
            box(s, -9, f.at, Math.abs(tread) + 0.01, 9 + y - rise * 0.5, f.wide, stone)
          else box(f.at, -9, s, f.wide, 9 + y - rise * 0.5, Math.abs(tread) + 0.01, stone)
        }
        // A sloping cheek would hide the treads; the plan draws a thin line.
        const long = Math.abs(f.to - f.from)
        for (const side of f.along === 'x' ? [1] : [-1, 1]) {
          const m = 4
          for (let k = 0; k < m; k++) {
            const s = f.from + ((f.to - f.from) * (k + 0.5)) / m,
              y = f.top + ((f.foot - f.top) * k) / m,
              t = f.at + side * (f.wide / 2 + 0.12)
            // Its side is the same wall as the bank, under a coping.
            if (f.along === 'x') {
              quayBox(s, -9, t, long / m, 8.96 + y, 0.24, pale)
              flagstone(s, y - 0.04, t, long / m, 0.14, 0.3, coping)
            } else {
              quayBox(t, -9, s, 0.24, 8.96 + y, long / m, pale)
              flagstone(t, y - 0.04, s, 0.3, 0.14, long / m, coping)
            }
          }
        }
      }
      // Nobody photographed what carries the deck of the souks. The wall of the bank goes on
      // round it, with the same coping. The coping lies 5 cm below the floor of the deck.
      if (plate === 'XI')
        for (const [x0, x1, z1] of footing) {
          const [x, z0] = [(x0 + x1) / 2, souks.north]
          quayBox(x, -9, (z0 + z1) / 2, x1 - x0 + 0.1, 9 + souks.coping - 0.13, z1 - z0 + 0.1, pale)
          flagstone(x, souks.coping - 0.14, (z0 + z1) / 2, x1 - x0 + 0.24, 0.14, z1 - z0 + 0.24, coping)
        }
      // The hedge that plate IX draws along the strip below Horticulture.
      if (plate === 'IX')
        for (let x = -134; x < -60; x += 0.62) {
          if (x > -69 && x < -64) continue
          const r = (x * 7.31) % 1
          bush(x, 27.55 + 0.35 * r, 0.75 + 0.2 * Math.abs(r), 1.25 + 0.4 * Math.abs(r), levels.strip)
        }
    })
  }
  // The bank closes against both bridges.
  for (const x of [reach.west, reach.east]) {
    const plate = x === reach.west ? 'XI' : 'IX'
    const u = toPlate(plate, x, x === reach.west ? 5 : -45)[0]
    const part = bank.find((b) => b.plate === plate)!
    const [p, q] = [lineAt(part.parapet, u), lineAt(part.lip, u) + (x === reach.west ? 12 : lipWidth)]
    inFrame(plate, () => {
      quayBox(u, -9, (p + q) / 2, q - p, 8.99, 0.8, pale, 90)
      box(u, 0, (p + q) / 2, 0.47, 0.66, q - p, stone)
    })
  }
}
