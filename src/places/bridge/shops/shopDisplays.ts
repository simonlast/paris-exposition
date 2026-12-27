import { closedBays } from './closedShops.ts'

// What is visible in the model. Historical evidence is recorded separately.
export const displays: Record<string, string> = {
  ENEnd1: 'The round DELZA sign, hanging cords and curved show window',
  ENEnd2: 'Two curved cases framing the recessed entrance to Weil',
  ENEnd3: 'Closed curtains behind clear glass',
  ENEnd4: 'Closed curtains behind clear glass',
  ENRiver1: 'Closed curtains behind the silver arched door',
  ENRiver2: 'Paul Kiss: his wrought-iron grille with pheasants, two stands with lamps and a round table',
  ENRiver3: 'A white iron front with a black diamond, pleated curtain and tiered enamelware',
  ENRiver4: 'Closed curtains towards the river',
  ENRiver5: 'Closed curtains towards the river',
  ENRiver6: 'The view across the fur salon to its avenue sign',
  ENRiver7: 'Closed curtains towards the river',
  ENStreet1: 'Closed curtains behind clear glass',
  ENStreet2: 'Closed curtains behind clear glass',
  ENStreet3: 'Closed curtains behind clear glass',
  ENStreet4: 'Closed curtains behind clear glass',
  ENStreet5: 'Perfume bottles behind the flower borders of Florina',
  ENStreet6: 'A fur display, an illustrated panel and a view through to the balustrade',
  ENStreet7: 'Closed curtains behind clear glass',
  ESEnd1: 'Tétard Frères and its silverware',
  ESEnd2: 'Closed curtains behind clear glass',
  ESEnd3: 'Pale joinery with dark closed curtains behind it',
  ESEnd4: 'The D.I.M. name on clear glass, and an empty room open to the river',
  ESRiver1: 'Closed curtains towards the river',
  ESRiver2: 'Closed curtains towards the river',
  ESRiver3: 'The far side of the Herbst furniture display',
  ESRiver4: 'The Paul Dumas fabrics seen through the rear window',
  ESRiver5: 'Closed curtains towards the river',
  ESRiver6: 'Francis Jourdain’s ceramics on stepped iron shelves',
  ESRiver7: 'The empty D.I.M. room, with the avenue beyond',
  ESStreet1: 'The three projecting vitrines of L’Acropole',
  ESStreet2:
    'Embroidered gauntlets, gloves and bags behind beaten iron, below the three ALEXANDRE signs',
  ESStreet3: 'René Herbst’s furniture and recessed entrance',
  ESStreet4: 'Printed furnishing fabrics behind folded glass',
  ESStreet5: 'Shoe silhouettes around a small recessed case',
  ESStreet6: 'Closed curtains behind clear glass',
  ESStreet7: 'The empty D.I.M. room, with the river beyond',
  WNEnd1: 'Closed curtains behind clear glass',
  WNEnd2: 'A tapered central light between a dark coat and folded samples',
  WNEnd3: 'Closed curtains behind clear glass',
  WNEnd4: 'Closed curtains behind clear glass',
  WNRiver1: 'Closed curtains towards the river',
  WNRiver2: 'A vertical leather goods sign beside recessed bag shelves and printed cloth',
  WNRiver3: 'Closed curtains towards the river',
  WNRiver4: 'Closed curtains towards the river',
  WNRiver5: 'Closed curtains towards the river',
  WNRiver6: 'A long dark coat beside the view through to the avenue',
  WNRiver7: 'Closed curtains towards the river',
  WNStreet1: 'Closed curtains behind clear glass',
  WNStreet2: 'Stacked names beside geometric textiles, pleated skirts and leather goods',
  WNStreet3: 'White joinery with small panes over a tall light, and dark closed curtains',
  WNStreet4:
    'Stained boards with white cut-outs, a rust cape before a flowered cloth, below the GIMEL sign',
  WNStreet5: 'Small pale goods on rails in a dark window, below the yellow shade of L. Duranton',
  WNStreet6: 'A white fur cape and a dark coat with a deep fur hem, either side of the wrought MAX sign',
  WNStreet7: 'Closed curtains behind clear glass',
  WSEnd1: 'Dresses behind Lina Mouton’s ironwork',
  WSEnd2: 'Mme Pangon’s batik lettering above diamond ironwork',
  WSEnd3: 'Closed curtains behind clear glass',
  WSEnd4: 'The Redfern canvas shade above three curtained lights',
  WSRiver1: 'Closed curtains towards the river',
  WSRiver2:
    'A white front with cut corners and the name René across the glass, a white cloth drawn back, and closed curtains behind it',
  WSRiver3: 'A divided front with closed curtains behind it',
  WSRiver4: 'A pale front with closed curtains behind it',
  WSRiver5:
    'The name DEVAMBEZ over divided lights, a hanging cloth on the left, and closed curtains behind it',
  WSRiver6: 'Closed curtains towards the river',
  WSRiver7: 'Closed curtains towards the river',
  WSStreet7: 'Closed curtains behind clear glass',
  WSStreet1: 'Becker’s name down the slanted pane, and the figure in a cut-out cape',
  WSStreet2: 'A recessed walk between small display cases',
  WSStreet3: 'A piano and its placard under the Pleyel sign',
  WSStreet4: 'A cut white front with closed curtains behind it',
  WSStreet5: 'A pale head with a framed panel, above dark closed curtains',
  WSStreet6: 'Closed curtains below the projecting shade',
}

// Link a photograph only when it bears directly on this view.
export const museumViews: Record<string, string> = {
  WNEnd2: 'CNAM-III-9',
  WNStreet2: 'MAD-Simultane',
  WNRiver2: 'CH-Simultane',
  ENEnd2: 'CNAM-XI-10',
  ENRiver3: 'CNAM-XI-17',
  ESStreet5: 'CNAM-XI-21',
  WNStreet6: 'CNAM-XI-23',
  ESRiver6: 'CNAM-Jourdain',
  ESEnd1: 'MAD-Tetard',
  WSStreet3: 'MAD-Pleyel',

  ENStreet5: 'MAD-Florina',
  ENStreet6: 'MAD-Florina',
  ESStreet1: 'CNAM-XI-26',
  ESStreet2: 'MAD-Alexandre',
  ESStreet3: 'CNAM-XI-30',
  ESStreet4: 'MAD-Dumas',
  WSStreet1: 'Collas-Becker',
  WSStreet2: 'MAD-Siegel',
  WSStreet6: 'MAD-Avenue',
  WSEnd4: 'A73232XS',
  ESEnd4: '753',
  WSEnd2: 'CNAM-XI-15',
}
export const localViews: Record<string, string> = {
  WSRiver7: 'A73764X',
  ESStreet1: 'A47195',
  ENEnd1: 'A45530',
  WSEnd1: 'A47154',
}

const inferred =
  'No photograph shows the inside of this shop, so its curtains are closed. The curtains are inferred.'
export const discrepancies: Record<string, string> = {
  ...Object.fromEntries(Object.keys(closedBays).map((key) => [key, inferred])),
  WSEnd3:
    'Look for the reversed coat-shop sign reflected in the upper glass of the opposite Pangon window. No photograph shows the shop itself.',
  WNEnd2:
    'The report photograph shows the Jungmann name and a tapered central light. The adjacent wording is unclear. The coat, fittings and folds are estimates.',
  ENRiver2:
    'The name and front follow a colour plate. The grille, stands and table are the ones published from this shop in 1925. Their places in the room and the colours are estimates.',
  ENRiver3:
    'Plan V lists the partnership at 13. The river side remains uncertain. The doorway, enamel panels and display follow plate XVII. The colours are estimates.',
  WSStreet7:
    'The avenue opening is inferred from the opposite return and Plan V. No photograph shows what stood in it.',
  WSRiver7:
    'A73764X shows a low scallop and a glazed light between the two piers. Nothing behind the glass can be read.',
  WSEnd4:
    'The Lambert garden photographs show the awning and its name. Its precise position and the contents of the window are uncertain, so its curtains are closed.',
  ESEnd4:
    'The April procession shows the frame and the name. The postcard adds the door, the riser and the shade. Neither shows what stood inside, so the room is empty. The colours are estimates.',
  ENStreet3:
    'Plan V assigns this address to Dupeyron and Société française des fers émaillés. No photograph identifies the avenue front.',
  WNStreet4:
    'Plan V lists Rustica. The sign in the June photograph appears to read GIMEL. The relationship between the two names remains unclear.',
}

export const secondViews: Record<string, string> = {
  ESStreet1: 'MAD-Acropole',
  ESStreet2: 'MAD-Acropole',
  ESStreet3: 'MAD-Herbst69b',
  WSEnd2: 'MAD-Batik',
  WNRiver2: 'UB-Simultane',
  WSEnd3: 'CNAM-XI-15',
}
