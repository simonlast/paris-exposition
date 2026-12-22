// The address bar holds the current view. It is written at rest, and when the
// page is hidden. Ask for it now instead of waiting.
export const address = (page) =>
  page.evaluate(() => {
    dispatchEvent(new Event('pagehide'))
    return location.href
  })
