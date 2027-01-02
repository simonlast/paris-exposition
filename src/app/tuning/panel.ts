import './panel.css'
import { passes, type Pass } from '../../renderer/finish/look.ts'
import {
  changed,
  groups,
  listed,
  lookOf,
  onlyChanged,
  parts,
  plain,
  read,
  ready,
  rows,
  shown,
  typed,
  written,
  type Key,
  type Look,
} from './settings.ts'
import { costs } from './costs.ts'

const kept = {
  get(name: string): unknown {
    try {
      return JSON.parse(localStorage.getItem(name) ?? 'null')
    } catch {
      return null
    }
  },
  set(name: string, value: unknown) {
    try {
      localStorage.setItem(name, JSON.stringify(value))
    } catch {}
  },
}

/**
 * The panel for whoever tunes the look, opened with L. Everybody else sees the fair as it is made: what is turned
 * here shows only in this browser, and only once the panel has been opened. Closed it does nothing, and the look
 * stays while the visit lasts.
 */
export function panel(host: {
  /** Shows a look, or without one the fair as it is made. */
  turn: (look: ReturnType<typeof parts>) => Promise<void>
  /** Names the parts of the finish that are not drawn for now. */
  rests: () => Set<Pass> | undefined
  /** The view as the end of an address. */
  pose: () => string
}) {
  let look: Look = { ...plain },
    // Whether the fair is shown as it is made, to compare.
    before = false,
    begun = false,
    asked = 0
  const mine = (kept.get('looks') ?? {}) as Record<string, Partial<Look>>
  const box = document.createElement('aside')
  box.id = 'tuning'
  box.hidden = true
  box.setAttribute('aria-label', 'Look')
  box.innerHTML = `<div class="looks"></div>
 <div class="rows">${groups
   .map(
     ({ name, rows, open }) =>
       `<details ${open ? 'open' : ''}><summary>${name}</summary>${rows
         .map(
           ({ key, name, runs, pass }) =>
             `<div data-key="${key}"><button title="Double-click to put it back">${name}</button>${
               runs
                 ? `<input type="range" aria-label="${name}" min="${runs[0]}" max="${runs[1]}" step="${runs[2]}"><input type="text" inputmode="decimal" aria-label="${name}, number">`
                 : `<input type="color" aria-label="${name}">`
             }${pass ? `<small data-pass="${pass}"></small>` : ''}</div>`,
         )
         .join(
           '',
         )}${name === 'Light' ? `<p hidden>The sun, its shadows, the sky and the haze follow the hour. The soft light in the shade was worked out for 9:30 and is only brightened and tinted here, and pictures in windows and pools stay those of 9:30.</p>` : ''}</details>`,
   )
   .join('')}</div>
 <footer><button data-do="before" aria-pressed="false">Compare with the fair as it is</button>
 <button data-do="copy">Copy settings</button><button data-do="link">Copy link</button><button data-do="reset">Reset</button>
 <small class="card"></small></footer>`
  document.body.append(box)
  const find = <E extends Element>(what: string, from: Element = box) => from.querySelector<E>(what)!
  const cost = costs(host.rests, (pass, ms) => {
    find(`[data-pass=${pass}]`).textContent =
      ms === undefined ? '' : `about ${ms.toFixed(1)} ms a picture`
  })

  /** Many turns of a slider come between two pictures, and one is enough. */
  function apply() {
    kept.set('look', onlyChanged(look))
    asked ||= requestAnimationFrame(() => {
      asked = 0
      host
        .turn(before ? undefined : parts(look))
        .then(() => cost.on(before || box.hidden ? [] : passes.filter((pass) => look[pass] > 0)))
        .catch((error) => console.warn('The look could not be shown', error))
    })
  }
  function draw() {
    for (const row of rows) {
      const line = find(`[data-key=${row.key}]`)
      line.classList.toggle('changed', look[row.key] !== plain[row.key])
      const [slide, number] = line.querySelectorAll('input')
      slide.value = String(look[row.key])
      if (number && document.activeElement !== number) number.value = shown(row, look[row.key])
    }
    find<HTMLElement>('p').hidden = look.hour === plain.hour
    find('[data-do=before]').setAttribute('aria-pressed', String(before))
    find('.looks').replaceChildren(
      ...Object.entries(ready).map(([name, own]) => chip(name, own)),
      ...Object.entries(mine).map(([name, own]) => chip(name, own, true)),
      saver(),
    )
  }
  function change(next: Partial<Look>) {
    look = lookOf({ ...look, ...next })
    before = false
    draw()
    apply()
  }
  function press(text: string, on: () => void) {
    const b = document.createElement('button')
    b.textContent = text
    b.onclick = on
    return b
  }
  function chip(name: string, own: Partial<Look>, removable = false) {
    const pick = press(name, () => {
      look = { ...plain }
      change(own)
    })
    const same = written(lookOf(own)) === written(look)
    pick.setAttribute('aria-pressed', String(same))
    if (!removable) return pick
    const both = document.createElement('span')
    const away = press('×', () => {
      delete mine[name]
      kept.set('looks', mine)
      draw()
    })
    away.setAttribute('aria-label', `Delete ${name}`)
    both.append(pick, away)
    return both
  }
  function saver() {
    const form = document.createElement('form')
    form.innerHTML = '<input placeholder="Save as…" aria-label="Name for this look" maxlength="40">'
    form.onsubmit = (e) => {
      e.preventDefault()
      const name = find<HTMLInputElement>('input', form).value.trim()
      if (!name) return
      // A name such as "constructor" is one too.
      Object.defineProperty(mine, name, {
        value: onlyChanged(look),
        enumerable: true,
        configurable: true,
        writable: true,
      })
      kept.set('looks', mine)
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      draw()
    }
    return form
  }
  async function copy(button: HTMLElement, text: string) {
    const says = button.textContent
    try {
      await navigator.clipboard.writeText(text)
      button.textContent = 'Copied'
    } catch {
      // Not every browser lets a page do that. One can copy it by hand.
      const area = document.createElement('textarea')
      area.value = text
      area.readOnly = true
      area.onblur = () => area.remove()
      box.append(area)
      area.select()
    }
    setTimeout(() => (button.textContent = says), 1200)
  }
  const link = () => {
    const url = new URL(location.href)
    url.searchParams.delete('look')
    const rest = url.searchParams.toString(),
      own = written(look)
    // Colons and commas may stand in an address as they are, and one can read it then.
    const search = [rest, own && 'look=' + own].filter(Boolean).join('&')
    return url.origin + url.pathname + (search && '?' + search) + host.pose()
  }

  const rowAt = (e: Event) => {
    const key = (e.target as Element).closest<HTMLElement>('[data-key]')?.dataset.key as Key | undefined
    return rows.find((row) => row.key === key)
  }
  box.addEventListener('input', (e) => {
    const row = rowAt(e),
      field = e.target as HTMLInputElement
    if (!row) return
    const value = row.runs ? typed(row, field.value) : field.value
    if (value !== undefined) change({ [row.key]: value })
  })
  box.addEventListener('change', (e) => {
    // Out of bounds or no number: it shows again what counts.
    if (rowAt(e) && (e.target as HTMLInputElement).type === 'text') draw()
  })
  box.addEventListener('dblclick', (e) => {
    const row = rowAt(e)
    if (row && !(e.target as HTMLInputElement).matches('[type=text]'))
      change({ [row.key]: plain[row.key] })
  })
  // Whoever let go of a slider walks on with the keys.
  box.addEventListener('pointerup', (e) => {
    const field = e.target as HTMLInputElement
    if (field.type === 'range') field.blur()
  })
  box.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLElement>('button')
    if (e.detail) button?.blur()
    const what = button?.dataset.do
    if (what === 'copy')
      void copy(button!, changed(look).length ? listed(look, link()) : 'Nothing is changed.')
    if (what === 'link') void copy(button!, link())
    if (what === 'reset') change({ ...plain })
    if (what === 'before') {
      before = !before
      draw()
      apply()
    }
  })
  box.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== 'Escape') return
    if (e.target instanceof HTMLInputElement && !e.target.form) e.target.blur()
  })
  let told = 0
  return {
    toggle() {
      box.hidden = !box.hidden
      if (!box.hidden && !begun) look = lookOf(kept.get('look'))
      begun = true
      draw()
      apply()
    },
    /** Closes it, and says whether it was open. */
    close() {
      if (box.hidden) return false
      box.hidden = true
      cost.on([])
      return true
    },
    /** Shows a look from an address. */
    show(text: string) {
      begun = true
      look = lookOf(read(text))
      draw()
      apply()
    },
    /** How long the card was at work on the last picture. */
    took(ms: number) {
      if (box.hidden) return
      cost.took(ms)
      if (performance.now() - told < 500) return
      told = performance.now()
      find('.card').textContent = `Graphics card ${ms.toFixed(1)} ms a picture`
    },
  }
}
