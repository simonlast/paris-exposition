import { banks, places, rad, inside, type View, type Place } from './model'

type Point = { x: number; z: number }
export function chart(canvas: HTMLCanvasElement, mini = false) {
  const ctx = canvas.getContext('2d')!
  const center = { x: 0, z: 45 }
  let scale = 1,
    width = 0,
    height = 0,
    selected: Place | undefined
  const size = () => {
    width = canvas.clientWidth
    height = canvas.clientHeight
    const ratio = Math.min(2, devicePixelRatio)
    if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
      canvas.width = Math.round(width * ratio)
      canvas.height = Math.round(height * ratio)
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
  }
  function fit() {
    size()
    scale = Math.min(width / 760, height / 1110)
    Object.assign(center, { x: 18, z: 103 })
  }
  function pan(x: number, z: number) {
    center.x -= x / scale
    center.z -= z / scale
  }
  function locate(p: Point, zoom?: number) {
    Object.assign(center, { x: p.x, z: p.z })
    if (zoom) scale = zoom
  }
  function zoom(amount: number, x = width / 2, z = height / 2) {
    pan(width / 2 - x, height / 2 - z)
    scale = Math.max(0.24, Math.min(12, scale * amount))
    pan(x - width / 2, z - height / 2)
  }
  const unproject = (x: number, z: number) => ({
    x: center.x + (x - width / 2) / scale,
    z: center.z + (z - height / 2) / scale,
  })
  const pick = (p: Point) =>
    places.find((b) => inside({ ...b, kind: 'rect' }, p.x, p.z, Math.min(5, 4 / scale)))
  function draw(v: View) {
    size()
    if (mini) {
      scale = width / 334
      locate(v)
    }
    ctx.save()
    ctx.fillStyle = '#efe6cb'
    ctx.fillRect(0, 0, width, height)
    ctx.translate(width / 2, height / 2)
    ctx.scale(scale, scale)
    ctx.translate(-center.x, -center.z)
    const rect = (x: number, z: number, w: number, h: number, c: string, angle = 0, stroke = '') => {
      ctx.save()
      ctx.translate(x, z)
      ctx.rotate(angle * rad)
      ctx.fillStyle = c
      ctx.fillRect(-w / 2, -h / 2, w, h)
      if (stroke) {
        ctx.strokeStyle = stroke
        ctx.lineWidth = Math.max(0.45, 0.66 / scale)
        ctx.strokeRect(-w / 2, -h / 2, w, h)
      }
      ctx.restore()
    }
    const label = (
      text: string,
      x: number,
      z: number,
      fs: number,
      angle = 0,
      color = '#4b4439',
      bg = true,
    ) => {
      ctx.save()
      ctx.translate(x, z)
      ctx.rotate(angle * rad)
      ctx.scale(1 / scale, 1 / scale)
      ctx.font = '500 ' + fs + 'px Georgia'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (bg) {
        ctx.strokeStyle = '#f2e9d5'
        ctx.lineWidth = 3
        ctx.strokeText(text, 0, 0)
      }
      ctx.fillStyle = color
      ctx.fillText(text, 0, 0)
      ctx.restore()
    }
    for (const s of [-1, 1]) {
      rect(s * 87, 427, 65, 309, '#bdc4a1')
      for (let j = 0; j < 26; j++)
        for (let k = 0; k < 5; k++) {
          ctx.beginPath()
          ctx.arc(s * (63 + k * 12), 282 + j * 11.6, 4.4, 0, Math.PI * 2)
          ctx.fillStyle = '#98a482'
          ctx.fill()
        }
      for (const t of [120, 156, 197, 226]) rect(15 * s, t, 9, 16, '#97a37a')
      for (const z of [289, 414, 584]) rect(s * 115, z, 128, 11, '#f7f0da')
      rect(s * 129, 354, 9, 476, '#fbf2dc')
      rect(0, 62 * s, 2800, 16, '#fff5d9', -5.71)
    }
    rect(0, -136, 660, 67, '#c7c7a0', -5.71)
    rect(0, -134, 673, 12, '#fff5d9', -5.71)
    rect(-482, -90, 535, 6, '#fff5d9', -5.71)
    rect(0, 343, 15, 492, '#fff7df')
    rect(0, -201, 38, 252, '#fff7df')
    rect(0, 0, 4000, 112, '#82acb2', -5.71, '#64858b')
    for (let i = -48; i <= 48; i += 6) rect(0, i, 4000, 0.55, '#94b9bb', -5.71)
    rect(-231, 23, 18, 131, '#f7e9cc', 2.3, '#856e55')
    rect(0, 0, 40, 139, '#f6eace', 0, '#856e55')
    for (const p of places) {
      const c =
        p === selected ? '#ae522d' : p.kind === 'pool' ? '#7ea3ab' : p.photo ? '#895b40' : '#a38c6f'
      if (['primavera', 'fountain', 'pool', 'octagon', 'louvre'].includes(p.kind)) {
        ctx.fillStyle = c
        ctx.beginPath()
        ctx.arc(p.x, p.z, p.w / 2, 0, Math.PI * 2)
        ctx.fill()
      } else rect(p.x, p.z, p.w, p.d, c, p.rot, '#635644')
      if (!mini && scale > 1.9 && p.w * scale > 16 && p.d * scale > 15)
        label(p.ref, p.x, p.z, 11, p.rot, '#fff3d5', false)
    }
    if (!mini) {
      for (const x of [-492, -118, 131, 350])
        label('L A   S E I N E', x, banks(x), Math.min(17, 10 + scale), -5.7, '#294f59', false)
      for (const [x, z, text] of [
        [-100, -270, 'Grand Palais'],
        [94, -275, 'Petit Palais'],
        [-174, 327, 'Esplanade'],
        [-174, 354, 'des Invalides'],
        [338, -182, 'Concorde'],
        [-399, -40, 'Village français'],
        [177, -157, 'Cours la Reine'],
        [0, 621, 'Les Invalides'],
      ] as const)
        label(text, x, z, scale > 0.65 ? 16 : 12)
      if (scale > 0.65) {
        label('Pont Alexandre III', 0, 0, 14, -90)
        label('Pont des Invalides', -231, 23, 13, -87)
      }
      if (scale > 1.25) {
        const drawn = new Set<string>()
        for (const p of places) {
          if (!p.photo || drawn.has(p.ref) || ['GP', '61', 'C', '120'].includes(p.ref)) continue
          drawn.add(p.ref)
          label(p.name.split(' · ')[0], p.x, p.z + p.d / 2 + 9 / scale, 11)
        }
      }
    }
    ctx.translate(v.x, v.z)
    ctx.scale(1 / scale, 1 / scale)
    ctx.rotate(v.yaw * rad)
    ctx.fillStyle = 'rgba(20,56,65,.21)'
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.arc(0, 0, mini ? 43 : 52, -2.13, -1.01)
    ctx.closePath()
    ctx.fill()
    ctx.fillStyle = '#0e3940'
    ctx.lineWidth = 2.2
    ctx.strokeStyle = '#fff6d7'
    ctx.beginPath()
    ctx.moveTo(0, -13)
    ctx.lineTo(8, 9)
    ctx.lineTo(0, 5)
    ctx.lineTo(-8, 9)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
    if (!mini) {
      const metres = scale > 5 ? 10 : scale > 2 ? 25 : scale > 0.8 ? 50 : 100
      ctx.fillStyle = '#3c4239'
      ctx.fillRect(24, height - 30, metres * scale, 2)
      ctx.font = '12px sans-serif'
      ctx.fillText(metres + ' m', 24, height - 37)
    }
  }
  function snapshot() {
    return [center.x, center.z, scale, selected ? places.indexOf(selected) : -1]
      .map((v) => +v.toFixed(4))
      .join(',')
  }
  return {
    draw,
    pan,
    fit,
    zoom,
    locate,
    unproject,
    pick,
    snapshot,
    select: (p?: Place) => (selected = p),
  }
}
