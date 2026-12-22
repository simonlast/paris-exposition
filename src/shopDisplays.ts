// What is visible in the model. Historical evidence is recorded separately.
export const displays: Record<string, string> = {
  ENEnd1: 'The round DELZA sign, hanging cords and curved show window',
  ENEnd2: 'Two curved cases framing the recessed entrance to Weil',
  ENEnd3: 'An empty room behind clear glass',
  ENEnd4: 'An empty room behind clear glass',
  ENRiver1: 'The silver arched door before an empty room',
  ENRiver2: 'Paul Kiss: his wrought-iron grille with pheasants, two stands with lamps and a round table',
  ENRiver3: 'A white iron front with a black diamond, pleated curtain and tiered enamelware',
  ENRiver4: 'An empty room, open to the avenue behind it',
  ENRiver5: 'An empty room behind clear glass',
  ENRiver6: 'The view across the fur salon to its avenue sign',
  ENRiver7: 'An empty room, open to the avenue behind it',
  ENStreet1: 'An empty room, open to the river behind it',
  ENStreet2: 'An empty room behind clear glass',
  ENStreet3: 'An empty room behind clear glass',
  ENStreet4: 'An empty room, open to the river behind it',
  ENStreet5: 'Perfume bottles behind the flower borders of Florina',
  ENStreet6: 'A fur display, an illustrated panel and a view through to the balustrade',
  ENStreet7: 'An empty room, open to the river behind it',
  ESEnd1: 'Tétard Frères and its silverware',
  ESEnd2: 'An empty room behind clear glass',
  ESEnd3: 'An empty room behind clear glass',
  ESEnd4: 'The D.I.M. room, with a round table between two tub chairs',
  ESRiver1: 'An empty room behind clear glass',
  ESRiver2: 'An empty room behind clear glass',
  ESRiver3: 'The far side of the Herbst furniture display',
  ESRiver4: 'The Paul Dumas fabrics seen through the rear window',
  ESRiver5: 'An empty room behind clear glass',
  ESRiver6: 'Francis Jourdain’s ceramics on stepped iron shelves',
  ESRiver7: 'The D.I.M. table and cabinet, with the avenue beyond',
  ESStreet1: 'The three projecting vitrines of L’Acropole',
  ESStreet2: 'Pairs of gloves below the three ALEXANDRE signs',
  ESStreet3: 'René Herbst’s furniture and recessed entrance',
  ESStreet4: 'Printed furnishing fabrics behind folded glass',
  ESStreet5: 'Shoe silhouettes around a small recessed case',
  ESStreet6: 'An empty room behind clear glass',
  ESStreet7: 'The D.I.M. tub chairs, with the river beyond',
  WNEnd1: 'An empty room behind clear glass',
  WNEnd2: 'A tapered central light between a dark coat and folded samples',
  WNEnd3: 'An empty room behind clear glass',
  WNEnd4: 'A bare room with one case of Lalique glass: two vases and two wine glasses of 1925',
  WNRiver1: 'An empty room, open to the avenue behind it',
  WNRiver2: 'A vertical leather goods sign beside recessed bag shelves and printed cloth',
  WNRiver3:
    'A bare room, open to the avenue behind it, with four fashion plates of 1924 and 1925 in a table case',
  WNRiver4: 'An empty room behind clear glass',
  WNRiver5: 'An empty room, open to the avenue behind it',
  WNRiver6: 'A long dark coat beside the view through to the avenue',
  WNRiver7: 'An empty room, open to the avenue behind it',
  WNStreet1: 'An empty room, open to the river behind it',
  WNStreet2: 'Stacked names beside geometric textiles, pleated skirts and leather goods',
  WNStreet3:
    'A bare room, open to the river behind it, with three plates of the Gazette du bon ton in a table case',
  WNStreet4: 'The photographed GIMEL lettering and curtained door',
  WNStreet5: 'An empty room below the projecting shade',
  WNStreet6: 'A white fur cape and a dark coat with a deep fur hem, either side of the wrought MAX sign',
  WNStreet7: 'An empty room, open to the river behind it',
  WSEnd1: 'Dresses behind Lina Mouton’s ironwork',
  WSEnd2: 'Mme Pangon’s batik lettering above diamond ironwork',
  WSEnd3: 'An empty room behind clear glass',
  WSEnd4: 'The Redfern canvas shade above an empty shop',
  WSRiver1: 'An empty room behind clear glass',
  WSRiver2: 'An empty room behind clear glass',
  WSRiver3: 'A divided front with an empty room behind it',
  WSRiver4: 'A pale front with an empty room behind it',
  WSRiver5: 'An empty room, open to the avenue behind it',
  WSRiver6: 'An empty room, open to the avenue behind it',
  WSRiver7: 'An empty room, open to the avenue behind it',
  WSStreet7: 'An empty room, open to the river behind it',
  WSStreet1: 'Becker’s projecting vertical sign and the figure below',
  WSStreet2: 'A recessed walk between small display cases',
  WSStreet3: 'A piano and its placard under the Pleyel sign',
  WSStreet4: 'A cut white front with an empty room behind it',
  WSStreet5: 'A pale head with a dark square over an empty room',
  WSStreet6: 'An empty room below the projecting shade',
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

export const discrepancies: Record<string, string> = {
  WSEnd3:
    'Look for the reversed coat-shop sign reflected in the upper glass of the opposite Pangon window. No photograph shows the shop itself.',
  WNEnd2:
    'The report photograph shows the Jungmann name and a tapered central light. The adjacent wording is unclear. The coat, fittings and folds are estimates.',
  ENRiver2:
    'The name and front follow a colour plate. The grille, stands and table are the ones published from this shop in 1925. Their places in the room, the wall lights, the chandelier and the colours are estimates.',
  ENRiver3:
    'Plan V lists the partnership at 13. The river side remains uncertain. The doorway, enamel panels and display follow plate XVII. The colours are estimates.',
  WSStreet7:
    'The avenue opening is inferred from the opposite return and Plan V. No photograph shows what stood in it.',
  WSRiver7:
    'A73764X shows a low scallop and a glazed light between the two piers. Nothing behind the glass can be read.',
  WSEnd4:
    'The Lambert garden photographs show the awning and its name. Its precise position and the contents of the window are uncertain, so the shop stands empty.',
  ESEnd4:
    'The April procession shows the frame and the name. The postcard adds the door, the riser and the shade. The furniture and colours are estimates.',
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
