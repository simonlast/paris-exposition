# Redfern · southwest landing, plot 40

The southern end has a wider front than the walls on either side of the passage. [Plan V](https://cnum.cnam.fr/GIFS/GDFOLXAE11/0022.P.5.4640.2723.gif) shows two little squares **outside** the line of the shops. The June photographs put the falling shade between them. From the river, a low curved opening extends from the last tall pier to the terminal cheek. Extending the plain wall to the landing would close that opening.

## Register the plan

The [plan key and dates](../atlas/plan-v.md) identify 40 as Redfern, 38 as Manteaux Salf. Measure u rightward and v downward from the top left of the 4640 × 2723 original. South is up. Match centres of the square bodies of the two permanent pylons at approximately (1400,973) and (2028,973) to the southeast and southwest [survey axes](axes/README.md). Use the local similarity below, in metres. X increases east, Z south.

```text
a = 48.376 / 628       b = 5.162 / 628
X = 24.180 - a(u - 1400) - b(v - 973)
Z = 65.581 + b(u - 1400) - a(v - 973)
```

| Plan V mark | u,v | X,Z m |
| --- | --- | --- |
| Avenue outside | 1806,1026 | −7.53,64.84 |
| Avenue inside | 1827,1028 | −9.16,64.85 |
| River inside | 1898,1035 | −14.69,64.90 |
| River outside | 1918,1038 | −16.26,64.83 |
| River pier rear corner | 1916,1058 | −16.27,63.27 |
| Partition between 38 and 40, river end | 1887,1118 | −14.53,58.41 |
| North face of 38, limits of thin middle line | 1832,1161 and 1867,1165 | −10.64,54.65 and −13.37,54.63 |

The central span is about 5.53 m with two 1.6 m flanks. The opposite face at Salf shows a much narrower central break, about 2.73 m. The drawing is retrospective and schematic. Each pixel represents 77 mm. Wall strokes are several pixels thick, and the two controls give no independent check on longitudinal paper distortion. Treat 0.3–0.7 m shifts as plausible. The [two river photographs](leon/README.md) locate the southern spring near Z54.08, about 0.56 m short of the plan. Keep that passage and the photographed pier sequence fixed.

## Photographic checks

Roger Dumas, 22 June 1925, Musée départemental Albert-Kahn, [original credits and links](../atlas/redfern.md). Use [A45593S](../../public/photos/full/A45593S.jpg) at 2560 × 1900 and [A73232XS](../photographs/full/A73232XS.jpg) at 2560 × 1899. The second exposure confirms the slender post crossing the name, the two deep cheeks, scalloped cornice and outline of the letters. It adds little depth baseline.

Project the endpoints separately with the fixed [Lambert garden camera](../../src/archive/surveys/southSurvey.ts). In the old geometry the combined width of the roller and projecting hem was accidentally close even though each edge was too short. X and Z are coupled. Moving only the old 4.58 m roller west to X−12.80 at Z61.50 predicts x449–560. Moving the old wall south to Z67 at X−11.25 predicts x449–567. Both fit the horizontal centre, neither answers where the portal and wider piers should stand.

| Native A45593S | Observed | Old geometry | Revised geometry |
| --- | --- | --- | --- |
| Upper roller | x444–563 y1282 | x487–598 y1274 | x448–567 y1281–1282 |
| Hem | x437–556 y1313 | x478–591 y1307 | x439–559 y1312 |
| Whole frontage | about x390–628 | ordinary 5.50 m wall | x394–623 |

At Z64.684 the upper rays imply X−14.43…−9.69, Y3.43. Assuming a 1.32 m reach, the hem rays give X−14.34…−9.65, Y2.18. The [revised end](../../src/world/model.ts) is centred at X−11.90, Z64.55. The 5.50 m span and two 1.82 m piers include the projecting edges in the photographs. The 4.72 m [canvas](../../src/places/bridge/shops/redfern.ts) begins 134 mm in front of the wall at Y3.45 and ends at Y2.206. The dark upright in both photographs is separate from the print. Foot positions, light fittings, the shape of the relief on the pier faces, merchandise and reflection strength remain estimates.

**Independent side check.** In [Léon, 12 May, A73764X](../../public/photos/full/A73764X.jpg), 2560 × 1899, the crown around (1675,805) projects near (1671,807) at X−14, Z56.56, Y7.32. Retain it. The low side light occupies approximately x1705–1787, head around y900. A lamp obscures the middle. The small crest behind this light rises toward the last pier, broadly x1804–1851. The 5.05 m side field at X−14 between Z57.30 and 62.35 projects to x1688–1803. Its 4.18 m inset projects to x1698–1793 and the centre of the dipped lip at Y4.50 near (1745,872). The outermost cheek at X−16.47, Z64.55 predicts x1860, about 9 px beyond the apparent corner, difficult to separate from the background. [Rol 751](../../public/photos/full/751.jpg) constrains the earlier crown at x8100–8250. The outer corner falls beyond the right margin. Do not use it as a second observation of the cheek.

Keep the ordinary bays. The western paired crown spacing is 10.24–10.42 m in the registered river observations. Plan V gives approximately 10.6 m. The 1.48 m intermediate shafts separate **pairs**, and the thinner internal jamb separates shops within each pair. Neither dimension sets the width of a bank-facing corner pier. Assigning both new side lights to 40 is provisional at their northern tips. The avenue light and the dresses are interpretations.

## Physical checks

Run `node --test tests/{redfern,redfernWindow,model,shopGuide,gallerySurvey}.test.mjs`. In the assembled geometry the upper sockets reach the header at Z64.55, the lower pair reach the stiles at Z64.5785, and the bottom end stops clear grade by about 2.18 m. Probe both lateral plinths at Y0.08 between Z57.5 and 62.0. The first hit should be at the lip, not the lining 1.56 m back. Walk at X−17.10 and −6.60 from Z54 to 71.40, then across Z66 between X−18 and −4. Check WSEnd4, WSRiver7, WSStreet7 and both shoulders obliquely. Preserve the field of view and ground positions of the source cameras.

## Separate queue for the other landings

No shared move is justified. Two plan sheets agree on the flanking squares at all four bank-facing ends. The skew reverses which block extends farther. Positions below are starting hypotheses for tests.

1. **39 · D.I.M.** Plan V inner corners (1522,1058) and (1591,1066) give X14.08…8.70 at Z60.0. Check the [April procession](../atlas/redfern.md) at x3860–4940 y1820–2330 and [Rol 750](rol750.md) on the low side light. Register the permanent cap and parade sightline before reconsidering the current Z61.50. Keep the D.I.M. identification on the photographed face distinct from 37.
2. **1 · Hébrard.** On [Plan VII](https://cnum.cnam.fr/GIFS/GDFOLXAE11/0028.P.7.4674.2845.gif), 4674 × 2845, use (996,374) and (1618,379) for NE and NW. Map to (24.211,−70.762) and (−24.194,−65.562) by the same two-point method. At (1104,304), (1124,307), (1195,314), (1217,316) the span runs X16.44…7.55 near Z−64.35. Test the adjacent Blondell return and Weil passage independently. The northern end in Rol 750 is screened by foreground work.
3. **2 · Lalique.** Plan VII marks (1403,280), (1423,284), (1495,291), (1517,293) give X−6.59…−15.57 near Z−59.83. Check the [uncertain last crown in 751](north-gallery.md), then the two shallow lights and the passage by Bernel. Require a second positive sightline before transferring the Redfern elevation or changing the walkable width.
