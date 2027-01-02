// Reads what the page hands over (libraryPage.js): a text with everything in it, and its lists behind that.
const kinds = {
  Float32Array,
  Uint32Array,
  Uint16Array,
  Int16Array,
  Uint8Array,
  Int8Array,
  Uint8ClampedArray,
}
export function unpack(data) {
  const long = data.readUInt32LE(0)
  const lists = data.subarray(4 + long)
  return JSON.parse(data.subarray(4, 4 + long), (_, v) => {
    if (!v?.kind || !kinds[v.kind]) return v
    const bytes = v.length * kinds[v.kind].BYTES_PER_ELEMENT
    return new kinds[v.kind](new Uint8Array(lists.subarray(v.start, v.start + bytes)).buffer)
  })
}
