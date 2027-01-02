// A search that takes long pauses now and then, so that a picture can come in between. This is for who can wait.
export function whole<T>(search: Generator<void, T>) {
  for (;;) {
    const { done, value } = search.next()
    if (done) return value as T
  }
}
