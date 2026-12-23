# Publishing

Merging to main publishes. Nothing is checked twice, and nothing depends on one machine.

1. **Join.** `npm run join -- <branch> <branch>` on your own branch merges main and the finished branches, checks everything side by side in about five minutes, and makes again only the baked files that no longer fit. It stops when two branches changed the same lines. Add `--light` when buildings or trees moved: bounced light has no check of its own and takes about ten minutes more.
2. **Pull request.** GitHub runs what needs no graphics card, five checks side by side: the unit tests in two halves, shapes, baked files and the ready-made shapes. It also makes and stores the build. Each check keeps its pass under the files it covers ([covers.sh](../tools/publish/covers.sh)). Push again after a failure and only the checks that failed, or whose files changed, run.
   At the same time the Mac mini draws the scene: `npm ci && npm run build && npm run check:drawn` on the same commit. It walks through the fair, tries the workers that build shapes and what happens without them, and opens the scene as somebody who still has the last release's files. The thread that looks after the mini runs it and draws the pictures of what changed ([which ones](#test-what-the-change-touches)). **Don't merge before it passes.** Write its last lines into the pull request and the release's log. When the mini can't be reached, start [walk.yml](../.github/workflows/walk.yml) on the branch, which walks a short way in software, and wait for that instead.
3. **Merge.** When main has exactly the files that were checked, those files go live in about a minute. When main moved in between, or the push came without a pull request, main runs the checks first.
4. **Afterwards.** The [full walk on a Mac](../.github/workflows/sweep.yml) and the [GPU timing](../PERF.md) look at the new release. Read them before the next release. If they find something serious, fix it or go back.

A release that changes only notes, tests or tools does not touch the site.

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

## Good to know

- `release.json` on the site says what is live. `build` is a name made from the files a visitor receives, and `commit` is the commit of main.
- Share links with `?v=<commit>`. The plain address can show the last release for up to four hours.
- Scripts of replaced releases stay on the site for six hours, because a cached page still asks for them.
- The steps are in [pages.yml](../.github/workflows/pages.yml), [publish.yml](../.github/workflows/publish.yml) and [tools/publish](../tools/publish).
