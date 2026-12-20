// Scan size and crop rectangle in the registration tests' pixel coordinates.
export const crops = [
  ['751', 'Passage', 8470, 6167, 6520, 2660, 1950, 2270],
  ['751', 'Ironwork', 8470, 6167, 4850, 2500, 1870, 1744],
  ['751', 'Candelabrum', 8470, 6167, 6390, 1040, 1220, 2100],
  ['751', 'North landing', 8470, 6167, 310, 2610, 1860, 1000],
  ['751', 'Landing', 8470, 6167, 4100, 4120, 3330, 1350],
  ['A73764X', 'Moorings', 2560, 1900, 1590, 625, 970, 790],
  ['A45530', 'DELZA facade', 2560, 1900, 631, 965, 932, 795],
  ['A45530', 'DELZA left jamb', 2560, 1900, 641, 1040, 306, 684],
  ['A45530', 'DELZA right jamb', 2560, 1900, 1250, 1010, 320, 710],
  ['A45530', 'DELZA window', 2560, 1900, 855, 1331, 492, 405],
  ['A45530', 'DELZA', 1180, 876, 397, 497, 218, 164],
  ['A45530', 'DELZA ornament', 1180, 876, 398, 508, 96, 82],
  ['A47154', 'LINA MOUTON', 1180, 876, 923, 434, 218, 106],
  ['A47195', 'L ACROPOLE', 1135, 1530, 169, 475, 798, 134],
  ['A47195', 'Relief', 1135, 1530, 235, 0, 664, 464],
]
export function cropName(id, label) {
  return id + '-' + label.toLowerCase().replaceAll(' ', '-')
}
