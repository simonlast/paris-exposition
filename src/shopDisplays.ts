// What is visible in the model. Historical evidence is recorded separately.
export const displays: Record<string, string> = {
  ENEnd1: 'The round DELZA sign, hanging cords and curved show window',
  ENEnd2: 'Two curved cases framing the recessed entrance to Weil',
  ENEnd3: 'A single wrap and two small accessory stands',
  ENEnd4:
    'A. A. Hébrard: Serrière’s copper vase and silver basket, a bronze relief and glass by Marinot',
  ENRiver1: 'Two stacks of volumes beside the arched door',
  ENRiver2: 'Paul Kiss: his wrought-iron grille with pheasants, two stands with lamps and a round table',
  ENRiver3: 'A white iron front with a black diamond, pleated curtain and tiered enamelware',
  ENRiver4: 'Three fur wraps on brass stands',
  ENRiver5: 'Hanging cloth samples and folded lengths',
  ENRiver6: 'The view across the fur salon to its avenue sign',
  ENRiver7: 'Raised metal bowls in two narrow lights',
  ENStreet1:
    'The art bookshop between two giant bound volumes: open portfolios, plates and stacked books',
  ENStreet2:
    'Baignol et Farjon: suns of steel nibs, pen boxes and penholders in a window shaped like a nib',
  ENStreet3: 'Ceramics around a stepped stand',
  ENStreet4: 'Two evening coats with contrasting collars and cuffs',
  ENStreet5: 'Perfume bottles behind the flower borders of Florina',
  ENStreet6: 'A fur display, an illustrated panel and a view through to the balustrade',
  ENStreet7: 'Folded pelts on shallow shelves',
  ESEnd1: 'Tétard Frères and its silverware',
  ESEnd2: 'Mounted designs above separate stands',
  ESEnd3: 'A writing desk with lamp and armchair',
  ESEnd4: 'The D.I.M. room, with a round table between two tub chairs',
  ESRiver1: 'Three tiers of dentifrice cartons',
  ESRiver2: 'Hanging and folded fabric samples',
  ESRiver3: 'The far side of the Herbst furniture display',
  ESRiver4: 'The Paul Dumas fabrics seen through the rear window',
  ESRiver5: 'Two framed prints and ceramics',
  ESRiver6: 'Francis Jourdain’s ceramics on stepped iron shelves',
  ESRiver7: 'The D.I.M. table and cabinet, with the avenue beyond',
  ESStreet1: 'The three projecting vitrines of L’Acropole',
  ESStreet2: 'Pairs of gloves below the three ALEXANDRE signs',
  ESStreet3: 'René Herbst’s furniture and recessed entrance',
  ESStreet4: 'Printed furnishing fabrics behind folded glass',
  ESStreet5: 'Shoe silhouettes around a small recessed case',
  ESStreet6: 'Albert Cheuret: lamps with alabaster leaves behind an arch of bronze ones',
  ESStreet7: 'The D.I.M. tub chairs, with the river beyond',
  WNEnd1: 'A pair of long coats on raised stands',
  WNEnd2: 'A tapered central light between a dark coat and folded samples',
  WNEnd3: 'A lamp on a three-drawer desk and a chair with a panel back',
  WNEnd4: 'A pale vessel above two blue-green footed bowls',
  WNRiver1: 'A reading table with a lamp and books',
  WNRiver2: 'A vertical leather goods sign beside recessed bag shelves and printed cloth',
  WNRiver3: 'A row of bound periodicals below framed covers',
  WNRiver4: 'A lamp and a narrow red panel',
  WNRiver5: 'Two mounted prints behind small bound volumes',
  WNRiver6: 'A long dark coat beside the view through to the avenue',
  WNRiver7: 'A low cabinet of vessels and bound volumes',
  WNStreet1: 'A green jar with a shallow bowl and a smaller vessel',
  WNStreet2: 'Stacked names beside geometric textiles, pleated skirts and leather goods',
  WNStreet3: 'A white lattice against a dark display',
  WNStreet4: 'The photographed GIMEL lettering and jewellery stands',
  WNStreet5: 'Duranton Fils: bags, cases and boxes in an oxblood frame of three octagons',
  WNStreet6: 'A white fur cape and a dark coat with a deep fur hem, either side of the wrought MAX sign',
  WNStreet7: 'Shallow vitrines with four framed geometric studies',
  WSEnd1: 'Dresses behind Lina Mouton’s ironwork',
  WSEnd2: 'Mme Pangon’s batik lettering above diamond ironwork',
  WSEnd3: 'Two long coats and a folded stack',
  WSEnd4: 'The Redfern canvas shade above a gown, hat stand and fabric samples',
  WSRiver1: 'A dark blue vessel on a tall pedestal',
  WSRiver2: 'A cabinet with books and a green lamp',
  WSRiver3: 'Open music and bound volumes on one table',
  WSRiver4: 'Four colour samples above two stacks of cloth',
  WSRiver5: 'Paired prints below a divided transom',
  WSRiver6: 'A full dress form and a head on a plinth',
  WSRiver7: 'Two pale dresses beneath the low curved coping',
  WSStreet7: 'Draped wraps against contrasting bolts of cloth',
  WSStreet1: 'Becker’s projecting vertical sign and the figure below',
  WSStreet2: 'A recessed walk between small display cases',
  WSStreet3: 'A piano and its placard under the Pleyel sign',
  WSStreet4: 'Fabric lengths and a folded stack behind the divided opening',
  WSStreet5: 'Studio Manuel: portraits, a field camera and a studio lamp at the end of a camera bellows',
  WSStreet6: 'Three mannequin heads at different heights',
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
  ENStreet1:
    'No photograph of this shop is known. The front, the arrangement and most of the pieces are inferred from shops and goods of 1924 to 1926. The front follows a Paris bookbinder’s of 1924. The plates are museum prints and drawings.',
  ENStreet2:
    'No photograph of this shop is known. The front, the arrangement and most of the pieces are inferred from shops and goods of 1924 to 1926. A nib display of the firm survives.',
  WNStreet5:
    'No photograph of this shop is known. The front, the arrangement and most of the pieces are inferred from shops and goods of 1924 to 1926. Its trade is not recorded. Leather goods are assumed.',
  ESStreet6:
    'No photograph of this shop is known. The front, the arrangement and most of the pieces are inferred from shops and goods of 1924 to 1926. Cheuret’s lamps with alabaster leaves are recorded for this stand.',
  WSStreet5:
    'No photograph of this shop is known. The front, the arrangement and most of the pieces are inferred from shops and goods of 1924 to 1926. The portraits are by another studio, taken in 1921.',
  WSEnd3:
    'Look for the reversed coat-shop sign reflected in the upper glass of the opposite Pangon window. The display here is an interpretation.',
  WNEnd2:
    'The report photograph shows the Jungmann name and a tapered central light. The adjacent wording is unclear. The coat, fittings and folds are estimates.',
  ENRiver2:
    'The name and front follow a colour plate. The grille, stands and table are the ones published from this shop in 1925. Their places in the room, the wall lights, the chandelier and the colours are estimates.',
  ENEnd4:
    'No photograph of this shop is known. The copper vase and the silver basket are the ones published from it in 1925, and Marinot’s glass was shown here. The front, the arrangement and the other pieces are estimates.',
  ENRiver3:
    'Plan V lists the partnership at 13. The river side remains uncertain. The doorway, enamel panels and display follow plate XVII. The colours are estimates.',
  WSStreet7:
    'The avenue opening is inferred from the opposite return and Plan V. Its display is conjectural.',
  WSRiver7:
    'A73764X shows a low scallop and a glazed light between the two piers. The clothes are estimates.',
  WSEnd4:
    'The Lambert garden photographs show the awning and its name. Its precise position and the contents of the window are uncertain.',
  ESEnd4:
    'The April procession shows the frame and the name. The postcard adds the door, the riser and the shade. The furniture and colours are estimates.',
  ENStreet3:
    'Plan V assigns this address to Dupeyron and Société française des fers émaillés. No photograph identifies the avenue front. The ceramics are provisional.',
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
