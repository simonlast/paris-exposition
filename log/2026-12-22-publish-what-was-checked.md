# Publish the very files that were checked, and go back in a minute

22 December 2026 · Publishing

## Worked
- Main ran every check a second time on files that had just passed, four to six minutes for each release. It now publishes the stored build of the pull request.
- An earlier release can be put back by hand. See [publishing](../docs/publishing.md).
- A dropped download stopped release 9.1. Downloads now try four times, and a lost one is replaced by building again.
- Builds are the same byte for byte in any folder, so checksums prove that every check saw what gets published.
- The suites that need a Mac run after a release. In releases 10, 11 and 13 a Mac took 10 to 44 minutes to come.
- `npm run join` merges finished branches and remakes only the baked files that no longer fit, so any thread can prepare a release.

## Did not work
- Old scripts were kept only if their release was less than six hours old, even when it had been live until a minute before. They now count from the moment they were replaced.

## Open
- The scene takes two minutes to open on a hosted Linux machine, which is most of what a pull request waits for.
