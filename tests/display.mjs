// Headed M5 only. Capture the native state outside the timing loop.
// Playwright can emulate focus. Independently verify the foreground app.
import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'

export function mainPanel() {
  const json = execFileSync('system_profiler', ['SPDisplaysDataType', '-json'])
  const displays = JSON.parse(json).SPDisplaysDataType.flatMap((gpu) => gpu.spdisplays_ndrvs ?? [])
  const main = displays.find((d) => d.spdisplays_main === 'spdisplays_yes')
  assert.ok(main, 'No main Mac display')
  // Retain panel metrics, never the display serial or machine identifiers.
  return {
    native: main.spdisplays_pixelresolution,
    backing: main._spdisplays_pixels,
    desktop: main._spdisplays_resolution,
    displays: displays.length,
  }
}

export function macState(pid) {
  return JSON.parse(
    execFileSync('osascript', [
      '-l',
      'JavaScript',
      '-e',
      `
    ObjC.import("AppKit")
    JSON.stringify({
      chrome: $.NSWorkspace.sharedWorkspace.frontmostApplication.processIdentifier === ${pid},
      thermal: Number($.NSProcessInfo.processInfo.thermalState),
      lowPower: Boolean($.NSProcessInfo.processInfo.isLowPowerModeEnabled)
    })`,
    ]),
  )
}

// Activate only the temporary Chrome process this test launched. Focus
// emulation can leave a different window in front even after bringToFront.
export async function showWindow(page) {
  const session = await page.context().browser().newBrowserCDPSession()
  const { processInfo } = await session.send('SystemInfo.getProcessInfo')
  await session.detach()
  const pid = processInfo.find((p) => p.type === 'browser')?.id
  assert.ok(Number.isSafeInteger(pid) && pid > 0)
  execFileSync('osascript', [
    '-l',
    'JavaScript',
    '-e',
    `
    ObjC.import("AppKit")
    const app = $.NSRunningApplication.runningApplicationWithProcessIdentifier(${pid})
    if (ObjC.unwrap(app.bundleIdentifier) !== 'com.google.Chrome' || !app.activateWithOptions(2))
      throw Error('Cannot activate test window')`,
  ])
  await page.bringToFront()
  await page.locator('#fullscreen').click()
  await page.waitForFunction(() => document.fullscreenElement && document.visibilityState === 'visible')
  return pid
}

export function inspectWindow(start) {
  if (start) {
    window.displayEvents = []
    const onEvent = ({ type }) => window.displayEvents.push([type, performance.now()])
    document.querySelector('#view').addEventListener('lostpointercapture', (e) => {
      if (window.walkStart && !window.walkEnd) onEvent(e)
    })
    for (const e of ['blur', 'resize']) window.addEventListener(e, onEvent)
    for (const e of ['visibilitychange', 'fullscreenchange']) document.addEventListener(e, onEvent)
  }
  return {
    viewport: { width: innerWidth, height: innerHeight },
    outer: [outerWidth, outerHeight],
    screen: [screen.width, screen.height],
    available: [screen.availWidth, screen.availHeight],
    dpr: devicePixelRatio,
    zoom: visualViewport.scale,
    fullscreen: !!document.fullscreenElement,
    focused: document.hasFocus(),
    visible: document.visibilityState,
    events: window.displayEvents,
  }
}

export function checkDisplay({ panel, before, after, begin, end }) {
  assert.ok(panel.native && panel.backing && panel.desktop, 'No physical display measurement')
  assert.ok(
    begin.viewport.width === begin.screen[0] && begin.outer[1] >= begin.available[1],
    'Chrome window did not fill the available desktop',
  )
  assert.ok(before.chrome && after.chrome, 'Chrome was not frontmost')
  assert.ok(
    begin.fullscreen && begin.focused && begin.visible === 'visible',
    'No visible foreground view',
  )
  assert.deepEqual(end, begin, 'Focus, visibility, fullscreen or display changed')
}
