import * as T from 'three'

// From so many metres in one picture on it is a leap, and so many pictures it waits for an answer.
const leap = 20,
  patience = 5

// Whether anything of a surface shows, asked of the graphics card as it draws.
// Water needs a picture of the whole fair from below, and most views that look
// toward the river see only the quay, trees or a pavilion in front of it.
// The answer to one frame is ready a frame or two later.
export function glimpse(renderer: T.WebGLRenderer, meshes: T.Mesh[]) {
  const gl = renderer.getContext() as WebGL2RenderingContext
  type Look = { place: T.Vector3; way: T.Quaternion; queries: WebGLQuery[] }
  const free: WebGLQuery[] = [],
    waiting: Look[] = []
  let look: Look | undefined,
    asking: WebGLQuery | undefined,
    // The view of the last answer, and the same if that was no.
    told: Look | undefined,
    empty: Look | undefined
  const last = new T.Vector3(NaN),
    now = new T.Vector3()
  // Pictures since a leap to a place of which nothing is known yet.
  let since = Infinity
  for (const mesh of meshes) {
    mesh.onBeforeRender = () => {
      if (!look) return
      asking = free.pop() ?? gl.createQuery()!
      gl.beginQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE, asking)
    }
    mesh.onAfterRender = () => {
      if (!asking) return
      gl.endQuery(gl.ANY_SAMPLES_PASSED_CONSERVATIVE)
      look!.queries.push(asking)
      asking = undefined
    }
  }
  function answers() {
    while (waiting.length) {
      const { queries } = waiting[0]
      if (!queries.every((q) => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE))) return
      const shows = queries.some((q) => gl.getQueryParameter(q, gl.QUERY_RESULT))
      const done = waiting.shift()!
      told = done
      empty = shows ? undefined : done
      free.push(...queries)
    }
  }
  return {
    // True unless the card has just found nothing from almost the same view.
    // The card may be four long frames behind somebody who turns quickly. With less room than that
    // the answer always came too late, and the mirror that was drawn meanwhile made it later still.
    // What new water comes in at the edge has the light of the sky until then.
    likely(camera: T.Camera) {
      answers()
      return !(
        empty &&
        empty.place.distanceTo(camera.position) < 1.5 &&
        empty.way.angleTo(camera.quaternion) < 0.35
      )
    },
    /**
     * Whether an answer is still due to whoever has just leapt here, told once in each picture. The first
     * pictures at a place have most to do, and often no water shows. After some pictures nobody waits.
     */
    awaited(camera: T.Camera) {
      answers()
      now.copy(camera.position)
      if (now.distanceTo(last) > leap) since = 0
      last.copy(now)
      return ++since <= patience && !(told && told.place.distanceTo(now) < 1.5)
    },
    // Ask about whatever is drawn until `stop`.
    watch(camera: T.Camera) {
      // A page in the background gets no answers.
      if (waiting.length > 5) return
      look = { place: camera.position.clone(), way: camera.quaternion.clone(), queries: [] }
    },
    stop() {
      if (look) waiting.push(look)
      look = undefined
    },
  }
}
