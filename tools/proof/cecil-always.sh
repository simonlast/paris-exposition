# Is the snap in the Cecil letters the wait for the small mirror's turn? Small mirrors anew in each picture, as large ones.
# For the live script of 55.57 only, as the short names change with each build.
node tools/proof/sideways.mjs --only=cecil,windows --out=.test/sideways-always \
  '--swap=must:w||!_e||=>must:!0||w||!_e||' '--swap=small:{missing:12,gone:.12}=>small:{missing:.5,gone:.001}' "$@"
