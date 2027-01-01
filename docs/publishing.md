# Publishing

Merging to main publishes. Nothing is checked twice, and nothing depends on one machine.

1. **Join.** `npm run join -- <branch> <branch>` on your own branch merges main and the finished branches, checks everything side by side in about five minutes, and makes again only the baked files that no longer fit. It stops when two branches changed the same lines. Add `--light` when buildings or trees moved: bounced light has no check of its own and takes about ten minutes more.
2. **Pull request.** GitHub runs what needs no graphics card, five checks side by side: the unit tests in two halves, shapes, baked files and the ready-made shapes. It also makes and stores the build. Each check keeps its pass under the files it covers ([covers.sh](../tools/publish/covers.sh)). Push again after a failure and only the checks that failed, or whose files changed, run.
   At the same time the Mac mini draws the scene: `npm ci && npm run build && npm run check:drawn` on the same commit. It walks through the fair, tries the workers that build shapes and what happens without them, and opens the scene as somebody who still has the last release's files. The thread that looks after the mini runs it and draws the pictures of what changed ([which ones](#test-what-the-change-touches)). **Don't merge before it passes.** Write its last lines into the pull request and the release's log. When the mini can't be reached, start [walk.yml](../.github/workflows/walk.yml) on the branch, which walks a short way in software, and wait for that instead.
3. **Merge.** When main has exactly the files that were checked, those files go live in about a minute. When main moved in between, or the push came without a pull request, main runs the checks first.
4. **Afterwards.** The [full walk on a Mac](../.github/workflows/sweep.yml) and the [GPU timing](performance.md) look at the new release. Read them before the next release. If they find something serious, fix it or go back.

A release that changes only notes, tests or tools does not touch the site.

## Batches

Since 24 December 2026 Simon wants the most output over a day, so finished work goes out in a few large releases. A shadow map from the Mac, cut shapes and a round of measuring cost the same for one change as for ten.

- A batch has a closing time. What isn't handed over by then goes into the next, and nothing waits for it.
- Each part is its own commit, so that one fault doesn't hold up the rest.
- Owners check their part in the cloud. The Mac mini gets the joined batch, once.
- Only what mends something broken on the live site goes out alone.
- Shapes close first, several hours before the batch, as light can be traced only on shapes that stay. Work without shapes may still join until the packs are made.
- Don't put `[skip ci]` on the last commit of a pull request: GitHub then runs none of its checks.

## Test what the change touches

Simon asked for this on 23 December 2026: don't test the whole scene again for each change.

- **Pictures:** list the files that changed since the last picture round, and draw only the places and photographs they reach, from two sides. Add one short overall look before publishing: the entrance, the bridge, a view over the river and one from the air.
- **Times:** measure the changed places against the live release, and the slowest place of the scene as a reference. A shared shader, the light, or how shapes are drawn reaches every place, so those get the full round.
- **Small additions to a release:** a picture round counts for a later commit as long as nothing it shows has changed. An icon, a note or a test needs no pictures or times. GitHub runs only the checks whose files changed.
- **The full round** of pictures and times runs once, on the version that ships, and only when the change reaches the whole scene, as a new renderer does.

## Who may publish

Any thread can publish its own finished work this way when it touches one place and needs no new bounced light: join, look at the built copy, open a pull request, and merge when it is green. Tell the release thread before you merge. If main moved while your checks ran, join and check again before merging. Work that touches several places, or moves buildings or trees, still goes to the release thread, which bakes the light once for all of it. Small releases are better than large ones: they clash less, and a fault is easy to find and to take back.

## Going back

    gh api -X POST repos/simonlast/paris-exposition/actions/workflows/publish.yml/dispatches \
      -f ref=main -f 'inputs[commit]=<full commit of an earlier release>'

This puts the stored build of that commit back. Builds are kept for two weeks, and an older one is built again. Visitors with the faulty page open or cached move to the earlier one on their next visit. Then revert or fix the fault on main, because the next merge publishes main.

## A trial beside the live page

A version that isn't ready to take the live page's place can stand beside it, at `https://simonlast.org/paris-exposition/<name>.html`. Both have the same scripts of their own and share photographs and shapes, and the live page doesn't change.

1. Open a draft pull request for the trial, with main joined. Its job `site` builds it, sends its shapes to the bucket and keeps the build for two weeks. It needs a fitting pack of shaders as any release does.
2. Write its name and full commit into [beside.txt](../tools/publish/beside.txt) on main. [beside.sh](../tools/publish/beside.sh) then lays that build beside the live one, now and with every later release. Another commit there replaces it, and without its line it goes.

Files of `public/` that both have must be the same, new ones are fine. A trial that differs there, has no stored build or makes the site larger than 950 MB is left out with a warning in the log of `publish`, and the release goes out without it.

A change that touches only notes, tests, workflows or `tools/publish`, as another trial in that list does, isn't built again: the job `site` takes the stored build that was made from the same files ([before.sh](../tools/publish/before.sh)).

## Where the shapes live

The new renderer reads shapes that are cut when the site is built, about 1 GB. They are too many for GitHub Pages and go to a bucket at Cloudflare R2. [src/loading/shapesHome.txt](../src/loading/shapesHome.txt) is the address of that bucket. It is also the switch: a site that is built with its shapes draws with the new renderer, and one without them as before. While the file is empty, nothing is cut and nothing is sent. Once it is filled in, the job `site` cuts what changed, builds the page with those addresses and sends the files with [shapes.sh](../tools/publish/shapes.sh). A file is named by what is in it, so releases don't disturb each other. [tidy.sh](../tools/publish/tidy.sh) lists what only releases older than the last three read, and deletes it once `tools/publish/tidy.txt` holds the sum of that list. After that an older release can't be put back: on 25 December everything before release 52 went. The job fails if one is missing in the bucket. [shapes.yml](../.github/workflows/shapes.yml) tries the keys, the bucket and its address with one small file, and the whole way of a release up to the bucket when a commit says `[send shapes]`. With the files goes a list, `cuts.json`, of what was cut and where it lies. A machine that has no shapes of its own, such as that of a new pull request, reads back from there whatever is unchanged and cuts only the rest ([cutBefore.mjs](../tools/cutBefore.mjs)). Without the list a cut takes 25 to 33 minutes.

The other large files of the build lie there too: the ready-made shapes, the shadow map and what the first view needs, some 440 MB. [home.mjs](../tools/home.mjs) sees to it for every `.bin` from `node_modules/.cache` that the page asks for by its address. GitHub Pages allows 1 GB, and the site is about 555 MB without them. A browser also keeps them for a year there and not for four hours, so after a release a visitor fetches only what changed. All pictures and lists of numbers of the page stand there as well, those that scripts import under `assets/` and those of `public/` under `public/`, named by their contents. At the site's own address a browser and Cloudflare's servers near a visitor forget every file after four hours, so most visitors waited 5 s longer. Scripts, words (json) and the photographs of the archive stay with the page: a worker must come from its own address. Copies of all of it stay in the site, for pages that are still open. The bucket answers only to pages of the site's own address: a build with `SHAPES` set doesn't open at localhost.

On the Mac mini, build with the shapes on its own disk: `MARQUETRY=1 npm run build && npm run check:drawn`. Its shapes don't have to be in the bucket then.

**If the live site shows a fault of the new renderer:** put the last release without it back with [publish.yml](../.github/workflows/publish.yml) (under two minutes), and empty `src/loading/shapesHome.txt` on main, so that the next merge does not bring it back. `?core=old` shows the old way in the same build, for comparing.

## Good to know

- `release.json` on the site says what is live. `build` is a name made from the files a visitor receives, and `commit` is the commit of main.
- Share links with `?v=<commit>`. The plain address can show the last release for up to four hours.
- Scripts of replaced releases stay on the site for six hours, because a cached page still asks for them.
- The steps are in [pages.yml](../.github/workflows/pages.yml), [publish.yml](../.github/workflows/publish.yml) and [tools/publish](../tools/publish).
