# A note for every photograph

> The goal of the notes would be to explain the scene and the choices behind the latest state, and why it looks a certain way, and how it's scoring, how it's expected to score. This could be a persistent way for us to ratchet our way up, and save the details of things.
>
> Any time we ever update a scene or a comparison, we should reread the note and check whether that needs to be updated at all, so it's always up to date.
>
> Simon, 22 December 2026

One file per photograph, `notes/<photo id>.md`. Visitors read it on the site beside the photograph, and we read it before we touch the scene. [A47096S](A47096S.md) and [A45593S](A45593S.md) are a good pair to copy.

## When to read and write

1. **Before** you change a place, read the notes of the photographs that show it. "Must not be lost" binds you.
2. **After**, read them again. Correct what is no longer true. If all of it still holds, run `npm run notes -- seen A45501S A47208`, which takes seconds.
3. Run `npm run notes` and commit the note with its built file.

`npm run notes -- due` lists photographs whose picture changed in a release while nobody read their note, by owner. `npm run bake -- record release-30` prints the same list. Critics and blind judges never see the notes: they must judge the picture alone.

## What goes in

A note describes the scene **as it is now**. Rewrite it, don't add to it. Leave a part out when there is nothing known to say. The parts come in this order:

| Part | Holds |
|---|---|
| The scene now | One or two sentences: where we stand and what we see |
| Why it looks this way | What this photograph settled, and what came from others |
| Left out or changed | What the photograph shows and we do not, and why. Which version won where photographs disagree |
| Inferred | What no photograph shows |
| What still differs | The largest first. The first line is also the next step in [the list to climb](../docs/critique/climb.md) |
| Must not be lost | Details that won a judging, or that Simon praised |
| History | One line for each release that mattered: `- 28: The tubs were planted again.` |

- `[[A47208]]` names another photograph. It becomes a link with a small picture, and the sentence also appears on that photograph's own page. So write a conflict once, and make the sentence clear on its own.
- `[words](https://…)` links to a source. No other formatting.
- Write for a visitor who knows nothing of our work: plain words, no names of files or people of the project, no quotes from our talks. The site is public.

## Scores

Nobody types a score. The build takes them from the judges' records, `docs/critique/views.json` and `docs/critique/five.json`, and turns the gap into points out of ten. Three lines at the top are yours:

- `expect: 6.5` is the match we expect once the work under way is live, and `why: …` says in a sentence what will bring it there.
- `lower: …` is needed when the last judging is more than 1.5 points under the best one. Say why we keep the new version. Without it the check fails, so go back to the better version instead.
