# What was seen is there when one comes back

31 December 2026

**Fault.** On a trial build, paving and plant pots at Moser were missing for five pictures when one leapt back to the garden after a look at the court. Live doesn't do that.

**Two causes.** That build kept its shapes on four shelves opened one by one, and threw out what nobody used at that moment before it opened another. So of 2 GB only the first shelf was ever used. It saved no memory on the Mac mini, so the shelves are left out. And "used a moment ago" was counted in answers of the card, 16 of them. Since leaves take turns at rest the card answers in every picture and no longer in one of thirty, so a moment had become a quarter of a second.

**Now.** A moment is eight seconds, however often the card answers (`stays` and `tick` in `needs.ts`). A pause in another tab counts as half a second, and a slow computer still gets its 16 answers.

**Test.** `node tests/marquetry/motion.mjs "away for a while"`: look at a bed, sixty pictures elsewhere, and back. Nothing may be sent to the card again, and the first picture may be no further off than one at rest. With shelves as small beside that scene as they were beside the fair it fails as the garden did: 13 MB sent again, 13 times as many dots off, eight pictures with things missing.

Not known: how it looks at Moser itself on the Mac mini.
