import type * as T from 'three'

// The city's ground from above, 3900 by 3000 m: lawns in green, tree shade in
// red. Kept apart from the city, so that the grass does not load its houses.
export const groundPicture: { value: T.Texture | undefined } = { value: undefined }
