# A mass of loose parts keeps what makes it look like itself, 30 December

`src/renderer/looks.ts` held a list of names: grass, garden plants close by, garden plants further off, leaves. Each had a number picked by hand. A plant with another name got nothing.

- **Now one rule for whatever is a mass of loose parts**, as its maker says already (`massed`): it keeps all steps without which it is off by more than a twentieth of its size. If its shader picks the parts that stand, as with blades of grass, a hundredth. Finishes laid on loose leaves say so (`loose` in `src/places/cours/materials.ts`).
- **Measured on 398 of the 600 plant shapes, freshly cut:** none keeps less than before, grass keeps exactly the same. Together they keep 9.8 MB for 6.5, as plants further off now follow the rule of those close by. All 600 come to about 5 MB more, behind the outlines of everything.
- **The surface doesn't tell it.** `tools/filled.mjs` finds roofs without tiles and fences without bars by the surface they lost. A mass loses none: 26 blades of a lawn grow until they cover as much as its 3,400. So that measure and this rule stand beside each other.
