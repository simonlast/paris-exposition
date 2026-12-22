import type * as T from 'three'

// What a mirror can skip: whatever none of its panes could show. Set by the
// shop windows for each pass and read where fixed batches are trimmed.
export const paneMasks = new WeakMap<T.Camera, (box: T.Box3) => boolean>()
