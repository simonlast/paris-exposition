# Upper-bank paving and the colour of daylight

Four registered views show an unusually brown forecourt. Compare its hue with plaster in the same picture. This retains the impression of the warm British façade, with no attempt to white-balance a 1925 autochrome to a modern display. It also avoids using global sky brightness, the black film edge or people in judging the ground.

## Materials

Three multiplies instance colours from `kit.flush` by `mineral(..., 'bank')` in linear RGB. A terrain multiplier 0xd8c6a8 tints a finish which is already warm at 0xdad2c0. The first value in the table is the terrain multiplier. Listed RGB is the actual combined albedo encoded for display, before aggregate variation, incident light and exposure. Y uses linear luminance coefficients 0.2126, 0.7152 and 0.0722.

| Study | Multiplier | Combined sRGB | Y | Question |
|---|---|---|---:|---|
| Baseline | d8c6a8 | 184 163 125 | .378 | Does the display preserve the relative warmth in the plates? |
| N1 | c8c8c8 | 171 164 150 | .374 | What happens without the additional colour bias at almost unchanged luminance? |
| N2 | cccfda | 174 170 164 | .404 | Is a lighter, nearly neutral material warranted? |

N1 is the more conservative experiment. N2 alters two variables, so any success would need checking against a constant-luminance version. The slight blue component in its instance offset cancels some of the finish's yellow. The product remains warm. Both use one value for all five stretches of upper bank. The little diagonal joining the southeast apron uses regular masonry. Its linear base multiplier is .73, so its corresponding tints c4bdad or c8c4bd maintain approximately the same product on this joint. The existing texture response differs here, so inspect the joint at ground level.

These are colour constants only. No new draw, texture sample, extra pass or geometry. Physical bridge approaches, water, shadow algorithm, porous tree light, lower apron and gallery street are unchanged. Check for indirect effects on the reflected river image. At the bridge the separate end plate still has its own warm colour. Check both joints at walking height before deciding.

## Paired diagnostic

Use Pillow and Python 3.9+ on ordinary full pairs from `tools/compare.mjs`.

```sh
python3 bank.py path/to/baseline path/to/trial
```

Supply one folder or several. Each needs A45534, A45536, A47102S and A47152S as full side-by-side JPG files with the original title strip. A47154 is an optional control on the unrelated street finish. Keep camera, weather, EV, viewport and rendering options fixed.

Resize each pair to 900 × 344 for common plate coordinates. The same saved half-open rectangles in `bank.py` sample both panels. The first patch is open apron's surface and the second avoids major window openings on nearby diffuse walls. The table uses per-channel medians so dust and grain have little influence. In each half subtract the wall reading from the pavement reading.

- ΔRB compares R−B in displayed codes. A positive value means red relative to blue is stronger on the ground.
- Δrel uses 255(R−B)/G before subtraction to check whether the result is an artefact of the brighter material.
- ΔY′ uses coefficients 0.2126, 0.7152 and 0.0722 on the displayed codes. This is a visual brightness proxy, not scene radiance.
- Jitter is the range of ΔRB for a common shift of 0 or ±2 px in each dimension. This probes crop sensitivity, not statistical confidence.
- Report absolute differences between model and photograph with equal weight for the three sites. Average the British pair before averaging with the other two.

These tests can reject a systematic shared bias. They cannot identify a historic pigment, grain size or paving technique. The same British façade is seen from two angles on one day. Primavera and Pomone were photographed under other conditions. The surfaces may have been cleaned, wet or dusty, or made of different materials. Plate dyes, ageing, scanning, white balance, contrast curves and sky illumination remain uncontrolled. The very washed-out garden and the monochrome Rol plate are unsuitable for deciding this colour. Keep them as visual regression checks.

## Baseline

M32 and M33 produce the same readings at this resolution. A positive ΔRB surplus of 21–32 levels persists in all four candidate views. The separate road control remains within 2 levels. Changing the sample registration by two thumbnail pixels in both axes changes ΔRB by at most two codes, far less than the discrepancy. The RGB values below are patch medians in ground / wall order.

| View | Archive RGB | Reconstruction RGB | ΔRB archive → reconstruction | ΔY′ archive → reconstruction |
|---|---|---|---:|---:|
| Britain front | 230 217 200 / 223 208 188 | 203 187 152 / 240 227 208 | −5 → +19 | +8.8 → −40.5 |
| Britain side | 205 196 187 / 224 211 195 | 205 189 153 / 240 227 209 | −11 → +21 | −15.3 → −38.7 |
| Primavera | 190 199 199 / 171 176 167 | 206 191 158 / 185 172 155 | −13 → +18 | +22.8 → +18.3 |
| Pomone | 144 146 144 / 110 112 109 | 164 157 133 / 139 134 128 | −1 → +20 | +34.1 → +22.1 |
| Lina, control | 172 184 190 / 163 171 171 | 183 181 177 / 166 161 152 | −10 → −8 | +12.6 → +19.7 |

Prior to viewing trials, I would require both warmth errors to decrease by at least half across sites, all four individual ΔRB residuals to decrease, and no rise above 20 in the equal-site brightness error. Baseline mean absolute differences are 26.7, 37.6 and 17.6 respectively. Keep the control within two levels of its present result. These are diagnostic decision criteria rather than new runtime or release gates. Check for an implausibly cool shaded area, increased visibility of tiling or new colour jumps at joins. If the relative difference is unstable in the second clips, the correction fails on the walk or all that improves is global brightness, keep the existing material.

## Trial outcomes

N3 mixes 25% of the original instance albedo with 75% of N1 in linear light, then restores baseline luminance before rounding. N4 has the same proportions and the lighter target used in N2. N3 uses cdc8c1, giving 175/164/145 at Y .37752 against .37755 initially. N4 uses d3cec7, giving 180/169/149 at .40332.

| Version | ΔRB error | Δrel error | ΔY′ error |
|---|---:|---:|---:|
| Existing | 26.7 | 37.6 | 17.6 |
| N1 | 10.5 | 16.0 | 17.1 |
| N2 | 21.8 | 31.9 | 12.7 |
| N3 | 4.5 | 6.6 | 16.5 |
| N4 | 4.8 | 7.1 | 12.8 |

**Prefer N3.** N1 overcorrected the Pomone foreground and N2 turned it notably blue. N3 leaves the walls and contact work intact, and retains the intrinsic luminance of the coating. The relative warmth residuals on the original rectangles are −4, +3, +3 and −7. The Lina street control is unchanged. In the separate garden pair, the bottom sliver of mottled ground at x116–200, y340–344 on the right thumbnail changed from 248/246/215 to 248/246/232, while the adjacent terrace remains 243/235/222. The lower film frame limits direct comparison there.

N4 improves the original brightness aggregate. This did not survive changing the sample locations. A second pass using `--alternate` at other parts of the same façades put N3 closer on three of four brightness comparisons. Alternate brightness errors are 18.0 baseline, 18.6 N3 and 21.4 N4. Plausible differences in materials, lighting and historical exposure exceed the small brightness gain. Neither trial resolves Britain front, where the ground remains 39 displayed luma levels darker than the wall instead of 9 levels lighter. No camera-dependent brightening is justified. The area where the bank meets the bridge still merits inspection while walking.
