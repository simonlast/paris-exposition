# A trial beside the live page, 1 January 2027

Simon wants to open a calm, smooth version on a laptop beside the live site, which is to stay as it is. A switch in the link would have needed both ways of drawing in one build. So a second build stands at an address of its own, `calm.html` in the same folder (`tools/publish/beside.sh`).

- Everything in `assets/` is named by its contents, so two builds lie in one folder without clashing. Photographs and shapes are shared. A second folder would have held all photographs twice, and GitHub takes no site over 1 GB.
- A page asks every time which version is live, and goes there if it is an older one. A trial asks for a mark of its own, or it would send everybody to the live page's address.
- Nothing is built while publishing: only the stored build of a pull request is taken.

Tried first with an older release as `trial.html`.
