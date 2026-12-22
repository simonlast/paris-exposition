# The fair and the city stood in two frames

22 December 2026 · River and city

The outline thread found both palaces about 9 m too far south, though they match IGN's survey. So the survey was not wrong, and neither was the reading.

## Worked

- Outlines of surveyed houses were laid on the air photograph of 24 May 1925 at roof height, and each 130 m tile was slid until the edges met. All of them ask for the same thing: `plan-1925.jpg` is 2% too large. One projective map takes 18 places from the survey to the photograph within 0.9 m (`tools/airFrame.py`).
- The fair stays. Houses, streets, the Invalides, the Palais Bourbon and Sainte-Clotilde move into its frame (`src/backdrop/frame.json`). Roofs and streets now lie on the photograph, and the Invalides stands on the axis of its own gate.
- The Invalides was too low against the Cour des Métiers in A45486 and A45492. The ground rises there by 3.4 m at the front and 5.8 m at the dome (IGN terrain model). With that, ridge, dome and lantern meet both plates.

## Did not work

- Matching one house at a time. Party walls and courts give false matches. A tile of a whole block does not.
- Trusting the tile at the front of the Invalides. Its shaded foot paired with the edge of the lawns.

## Open

- The right bank. The palaces, the Porte d'Honneur, L'Esprit Nouveau and their cameras have to move north together.
- The Invalides is still paler than in A45492.
