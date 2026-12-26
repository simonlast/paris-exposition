# Outlines come first

26 December 2026 · Draw extreme detail everywhere efficiently

The house that is one large triangle after a jump to (-420, -65.4) was mended in 55.4.1 ([a house keeps its outline](2026-12-26-a-house-keeps-its-outline.md)) and came back in 55.6, before that went live. The Mac mini found it with a jump 5 s after the door. Three reasons, all from reading the code:

- **The outlines of the whole fair came behind everything else.** They were asked for only while fewer than 48 steps of any kind were on their way. Since other things moved behind the door that was hardly ever so.
- **A jump could not raise them.** Whatever had been asked for already was passed over, also if it waited at the very end.
- **What comes first is there last on a shared line.** Hundreds of parts are fetched side by side and each gets the same share.

Now:

- Once the door is open the outlines have 128 places of their own on the line, before what only gets finer. Fine plants and statues, full pictures of far things shade out of view, gaps and the rough steps for the disk wait until all are there, 8 s at most.
- Where somebody jumps, an outline that is off by 32 dots or more comes before all else, and nothing else is asked for until it is there (`foremost` in `src/marquetry/store.ts`).

The test 'Where somebody goes on a slow line, nothing comes before the outlines there' keeps it so. Not seen on the Mac mini yet.
