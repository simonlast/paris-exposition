// How fast the eye moves, so that what rushes past it need not be finer than anyone can see.
//
// An eye follows a thing that moves by up to about 27 degrees a second. Faster than that its
// picture slides over the retina, and the smallest thing one still sees grows with the speed. So
// from there on an error may grow with it as well, up to `most` times. What lies ahead hardly
// moves and stays as fine as ever, and so does everything once one stands still. A turn of the
// head doesn't count: all of it is there already.

/** From how many radians a second on nobody can follow a thing with the eye. */
const followed = 0.47
/** How much larger an error may get for it. */
const most = 4

/** Where the eye goes, as a direction, and its speed as a share of what an eye can follow. */
export type Rush = [x: number, y: number, z: number, speed: number]

/**
 * As a function of the shader: from how far off a ball is looked at, as far as errors go, if
 * its near side is `away`. `to` leads from the eye to its middle, `r` is its radius. A thing at a
 * distance d turns by speed / d * sin(angle to the way), so its errors look as if it stood at
 * speed * sin(angle) instead of d. The slowest line of sight into the ball counts. So a ball never
 * gives more than any other inside it, and pieces still meet without a gap.
 */
export const rushing = /* wgsl */ `
fn rushing(to:vec3f,r:f32,away:f32,rush:vec4f)->f32{
  if(rush.w<=0.){return away;}
  let far=length(to);
  let along=abs(dot(to,rush.xyz))/far;
  let half_=r/far;
  let slowest=sqrt(max(0.,1.-along*along))*sqrt(1.-half_*half_)-along*half_;
  return clamp(rush.w*slowest,away,${most}.*away);
}`

/** Follows an eye. Call it once a picture, with its place and the time in milliseconds. */
export function rusher() {
  let last: { at: [number, number, number]; time: number } | undefined
  // Metres a second, smoothed, as frames take turns in being long and short.
  let pace = [0, 0, 0]
  let now: Rush = [0, 0, 0, 0]
  return {
    rush: () => now,
    moved(x: number, y: number, z: number, time: number) {
      const was = last
      // Asked again for the same picture.
      if (was && time >= was.time && time - was.time < 4) return
      last = { at: [x, y, z], time }
      const step = was ? [x - was.at[0], y - was.at[1], z - was.at[2]] : [0, 0, 0]
      const far = Math.hypot(...step)
      // A leap is no movement, and after a pause nothing is known.
      if (!was || !far || far >= 20 || time < was.time || time - was.time > 500) {
        pace = [0, 0, 0]
        now = [0, 0, 0, 0]
        return
      }
      const fresh = step.map((n) => (1000 * n) / (time - was.time))
      pace = pace.map((n, i) => n + 0.2 * (fresh[i] - n))
      // Whoever slows down looks closer at once.
      const fast = Math.min(Math.hypot(...pace), 1.5 * Math.hypot(...fresh))
      const long = Math.hypot(...pace)
      now =
        long > 1e-6 ? [pace[0] / long, pace[1] / long, pace[2] / long, fast / followed] : [0, 0, 0, 0]
    },
  }
}
