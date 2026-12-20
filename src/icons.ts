import {
  createElement,
  Columns2,
  Compass,
  Map as Plan,
  Images,
  Expand,
  CircleHelp,
  Share2,
  X,
  Minus,
  Plus,
  BookOpen,
  Footprints,
  ArrowUpRight,
  ChevronRight,
  ChevronLeft,
  Search,
  LocateFixed,
  RotateCcw,
  Mouse,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Frame,
  Bird,
  Navigation,
  Info,
  Move,
  Maximize2,
  Library,
  Camera,
  Check,
  ExternalLink,
} from 'lucide'
const icons = {
  Columns2,
  Compass,
  Plan,
  Images,
  Expand,
  CircleHelp,
  Share2,
  X,
  Minus,
  Plus,
  BookOpen,
  Footprints,
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Search,
  LocateFixed,
  RotateCcw,
  Mouse,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Frame,
  Bird,
  Navigation,
  Info,
  Move,
  Maximize2,
  Library,
  Camera,
  Check,
  ExternalLink,
}
export function icon(name: keyof typeof icons, size = 18) {
  return createElement(icons[name], {
    width: size,
    height: size,
    'stroke-width': 1.6,
    'aria-hidden': 'true',
  }).outerHTML
}
export const button = (id: string, label: string, name: keyof typeof icons) =>
  `<button id="${id}" class="circle" title="${label}" aria-label="${label}">${icon(name, 20)}</button>`
export const el = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T
export const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
export const escape = (s: string) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
