import {
  createElement,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Volume2,
  VolumeX,
  X,
} from 'lucide'
const icons = { ArrowRight, ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X }
export function icon(name: keyof typeof icons, size = 18) {
  return createElement(icons[name], {
    width: size,
    height: size,
    'stroke-width': 1.6,
    'aria-hidden': 'true',
  }).outerHTML
}
export const button = (id: string, label: string, name: keyof typeof icons) =>
  `<button id="${id}" class="quiet" aria-label="${label}">${icon(name, 22)}</button>`
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const escape = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!,
  )
