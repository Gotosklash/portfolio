/*
 * One short scene per skill, drawn on an 800 by 450 stage. Each is a pure function of the
 * seconds since it began, so it can be paused, replayed or shown finished.
 */
import type { Animation } from './list'

type Stage = CanvasRenderingContext2D
interface Scene { seconds: number; draw: (c: Stage, t: number) => void }

export const WIDTH = 800
export const HEIGHT = 450

const INK = '#f1f4ff'
const ICE = '#a9d4ff'
const BLUE = '#5f86ff'
const EMBER = '#ff7a4d'
const DIM = 'rgb(169 195 255 / 0.26)'
const PANEL = 'rgb(8 14 52 / 0.72)'
const SANS = "'Instrument Sans Variable', system-ui, sans-serif"
const MONO = 'ui-monospace, Menlo, Consolas, monospace'

// ── Timing ──
const clamp = (x: number) => Math.min(Math.max(x, 0), 1)
const mix = (a: number, b: number, k: number) => a + (b - a) * k
/** How far through the stretch from `a` to `b` seconds, settling gently. */
const during = (t: number, a: number, b: number) => 1 - (1 - clamp((t - a) / (b - a))) ** 3
const steady = (t: number, a: number, b: number) => clamp((t - a) / (b - a))
/** The same, but it overshoots a little before it lands. */
const spring = (t: number, a: number, b: number) => {
  const x = clamp((t - a) / (b - a)) - 1
  return 1 + 2.5 * x ** 3 + 1.5 * x ** 2
}
const random = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 11.7) * 43758.5453
  return x - Math.floor(x)
}

// ── Drawing ──
function box(c: Stage, x: number, y: number, w: number, h: number, r: number, fill?: string, stroke?: string, line = 2) {
  c.beginPath()
  c.roundRect(x, y, Math.max(w, 0), Math.max(h, 0), Math.min(r, Math.max(w, 0) / 2, Math.max(h, 0) / 2))
  if (fill) { c.fillStyle = fill; c.fill() }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = line; c.stroke() }
}
function dot(c: Stage, x: number, y: number, r: number, fill: string) {
  c.beginPath()
  c.arc(x, y, Math.max(r, 0), 0, 7)
  c.fillStyle = fill
  c.fill()
}
function glow(c: Stage, x: number, y: number, r: number, alpha: number, rgb = '255 122 77') {
  if (alpha <= 0) return
  const light = c.createRadialGradient(x, y, 0, x, y, r)
  light.addColorStop(0, `rgb(${rgb} / ${alpha})`)
  light.addColorStop(1, `rgb(${rgb} / 0)`)
  c.fillStyle = light
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
/** Draws the first `share` of a line through the points, and returns where it has got to. */
function trace(c: Stage, points: number[][], share: number, stroke: string, line = 3) {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]))
  let left = lengths.reduce((a, b) => a + b, 0) * share
  let [x, y] = points[0]
  if (share <= 0) return [x, y]
  c.beginPath()
  c.moveTo(x, y)
  for (let i = 0; i < lengths.length && left > 0; i++) {
    const k = Math.min(left / lengths[i], 1)
    x = mix(points[i][0], points[i + 1][0], k)
    y = mix(points[i][1], points[i + 1][1], k)
    c.lineTo(x, y)
    left -= lengths[i]
  }
  c.strokeStyle = stroke
  c.lineWidth = line
  c.stroke()
  return [x, y]
}
function tick(c: Stage, x: number, y: number, r: number, share: number) {
  if (share <= 0) return
  dot(c, x, y, r * share, EMBER)
  trace(c, [[x - r * 0.42, y + r * 0.04], [x - r * 0.1, y + r * 0.36], [x + r * 0.45, y - r * 0.32]], share, '#210a00', r * 0.22)
}
function write(c: Stage, text: string, x: number, y: number, size: number, fill = INK, font = SANS, weight = 600) {
  c.font = `${weight} ${size}px ${font}`
  c.fillStyle = fill
  c.fillText(text, x, y)
}

// ── Time management ──
const TASKS = [['Plan', 9], ['Build', 11], ['Break', 13], ['Test', 15], ['Send', 17]] as const
function clock(c: Stage, t: number) {
  const hour = mix(8, 17, steady(t, 0.5, 3.5))
  const [x, y, r] = [235, 225, 158]
  glow(c, x, y, 250, 0.16, '95 134 255')
  dot(c, x, y, r, PANEL)
  // The part of the day that has gone by.
  const from = (8 / 12) * Math.PI * 2 - Math.PI / 2
  c.beginPath()
  c.arc(x, y, r - 9, from, from + ((hour - 8) / 12) * Math.PI * 2)
  c.strokeStyle = EMBER
  c.lineWidth = 12
  c.stroke()
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2
    const inner = i % 3 ? r - 34 : r - 42
    trace(c, [[x + Math.sin(a) * inner, y - Math.cos(a) * inner], [x + Math.sin(a) * (r - 24), y - Math.cos(a) * (r - 24)]], 1, i % 3 ? DIM : ICE, 4)
  }
  const hand = (turn: number, length: number, line: number, stroke: string) =>
    trace(c, [[x, y], [x + Math.sin(turn * Math.PI * 2) * length, y - Math.cos(turn * Math.PI * 2) * length]], 1, stroke, line)
  hand(hour / 12, 74, 10, INK)
  hand(hour % 1, 112, 5, ICE)
  dot(c, x, y, 10, EMBER)
  TASKS.forEach(([name, due], i) => {
    const k = spring(t, 0.1 + i * 0.1, 0.8 + i * 0.1)
    const done = clamp((hour - due + 0.55) / 0.5)
    c.save()
    c.translate(mix(700 + random(i) * 80, 600, k), mix(random(i + 9) * 450, 77 + i * 74, k))
    c.rotate((random(i + 4) - 0.5) * 2 * (1 - k))
    box(c, -150, -29, 300, 58, 18, PANEL, DIM)
    if (done > 0) box(c, -150, -29, 300 * done, 58, 18, 'rgb(95 134 255 / 0.42)')
    write(c, name, -124, 9, 25)
    write(c, `${((due + 11) % 12) + 1}:00`, 30, 8, 20, ICE, SANS, 500)
    tick(c, 121, 0, 15, during(done, 0.7, 1))
    c.restore()
  })
}

// ── Programming ──
const CODE = [
  [['const ', BLUE], ['greet', INK], [' = (', ICE], ['name', EMBER], [') => {', ICE]],
  [['  const ', BLUE], ['hello', INK], [" = 'Hello, '", '#ffc2a8']],
  [['  return ', BLUE], ['hello + ', INK], ['name', EMBER]],
  [['}', ICE]],
  [['greet', INK], ['(', ICE], ["'visitor'", '#ffc2a8'], [')', ICE]],
]
const CODE_LENGTH = CODE.flat().reduce((sum, [text]) => sum + text.length, 0)
function code(c: Stage, t: number) {
  const typed = Math.floor(CODE_LENGTH * steady(t, 0.2, 2.5))
  const run = during(t, 2.75, 3.25)
  box(c, 70, 34, 660, 382, 24, PANEL, DIM)
  for (let i = 0; i < 3; i++) dot(c, 102 + i * 24, 64, 7, i ? DIM : EMBER)
  c.font = `500 25px ${MONO}`
  const step = c.measureText('0').width
  let left = typed
  let caret = [150, 122]
  CODE.forEach((line, row) => {
    const y = 122 + row * 41
    write(c, String(row + 1), 102, y, 19, 'rgb(169 195 255 / 0.55)', MONO, 500)
    let x = 150
    for (const [text, fill] of line) {
      const shown = text.slice(0, Math.max(left, 0))
      if (shown) {
        write(c, shown, x, y, 25, fill, MONO, 500)
        caret = [x + shown.length * step, y]
      }
      x += text.length * step
      left -= text.length
    }
  })
  if (run === 0 && (typed < CODE_LENGTH || t % 0.5 < 0.3)) box(c, caret[0] + 3, caret[1] - 22, 4, 28, 2, EMBER)
  c.save()
  c.globalAlpha = run
  c.translate(0, (1 - run) * 40)
  glow(c, 230, 356, 200, 0.28 * run)
  box(c, 92, 318, 616, 76, 16, '#17246f', EMBER)
  c.beginPath()
  c.moveTo(118, 344)
  c.lineTo(136, 356)
  c.lineTo(118, 368)
  c.fillStyle = EMBER
  c.fill()
  write(c, 'Hello, visitor'.slice(0, Math.floor(14 * steady(t, 3.1, 3.7))), 158, 365, 26, INK, MONO, 600)
  c.restore()
}

// ── Web development ──
function layout(c: Stage, t: number) {
  const k = during(t, 2.4, 3.3)
  const w = mix(620, 218, k)
  const [x, y, h] = [400 - w / 2, 28, 394]
  box(c, x, y, w, h, mix(20, 34, k), PANEL, mix(0, 1, k) > 0.5 ? ICE : DIM, 3)
  c.save()
  c.globalAlpha = 1 - k
  for (let i = 0; i < 3; i++) dot(c, x + 26 + i * 20, y + 21, 6, DIM)
  c.restore()
  /** Each part: its place on a wide screen, its place on a phone, its colour. */
  const parts: [number[], number[], string][] = [
    [[24, 44, 110, 22, 8], [18, 36, 70, 16, 8], ICE],
    [[436, 44, 160, 22, 11], [168, 36, 32, 16, 8], DIM],
    [[24, 86, 330, 130, 18], [18, 68, 182, 92, 16], BLUE],
    [[374, 92, 222, 26, 9], [18, 172, 182, 18, 8], INK],
    [[374, 132, 180, 14, 7], [18, 200, 150, 10, 5], DIM],
    [[374, 166, 128, 46, 23], [18, 222, 104, 32, 16], EMBER],
    [[24, 238, 178, 130, 16], [18, 268, 182, 30, 12], 'rgb(95 134 255 / 0.5)'],
    [[221, 238, 178, 130, 16], [18, 306, 182, 30, 12], 'rgb(169 212 255 / 0.5)'],
    [[418, 238, 178, 130, 16], [18, 344, 182, 30, 12], 'rgb(255 122 77 / 0.6)'],
  ]
  parts.forEach(([wide, phone, fill], i) => {
    const arrive = spring(t, 0.15 + i * 0.17, 0.85 + i * 0.17)
    if (arrive <= 0) return
    const move = during(t, 2.4 + i * 0.05, 3.4 + i * 0.05)
    const [px, py, pw, ph, pr] = wide.map((value, n) => mix(value, phone[n], move))
    c.save()
    c.globalAlpha = clamp(arrive * 1.6)
    c.translate(x + px + pw / 2 + (random(i) - 0.5) * 500 * (1 - arrive), y + py + ph / 2 - 260 * (1 - arrive))
    c.rotate((random(i + 3) - 0.5) * 1.6 * (1 - arrive))
    box(c, -pw / 2, -ph / 2, pw, ph, pr, fill)
    c.restore()
  })
}

// ── Data analysis ──
const COLUMNS = [3, 4, 4, 6, 7, 9, 11]
const POINTS = COLUMNS.flatMap((count, column) => Array.from({ length: count }, (_, row) => [column, row]))
function chart(c: Stage, t: number) {
  const place = (column: number, row: number) => [148 + column * 84, 366 - row * 27]
  trace(c, [[96, 392], [704, 392]], during(t, 0.6, 1.4), DIM, 3)
  POINTS.forEach(([column, row], i) => {
    const k = during(t, 0.7 + random(i) * 0.9, 1.7 + random(i) * 0.9)
    const [x, y] = place(column, row)
    const drift = Math.sin(t * 2 + i) * 8
    const px = mix(60 + random(i + 50) * 680, x, k)
    const py = mix(40 + random(i + 90) * 350 + drift, y, k)
    const last = column === COLUMNS.length - 1
    dot(c, px, py, 10.5, last ? `color-mix(in oklab, ${EMBER} ${k * 100}%, ${BLUE})` : BLUE)
  })
  const tops = COLUMNS.map((count, column) => { const [x, y] = place(column, count - 1); return [x, y - 27] })
  const line = steady(t, 2.7, 3.7)
  const [x, y] = trace(c, tops, line, INK, 5)
  if (line > 0) {
    glow(c, x, y, 70, 0.5)
    dot(c, x, y, 9 + 5 * spring(t, 3.6, 4.1), EMBER)
  }
}

// ── AI tools ──
const LAYERS = [4, 6, 6, 3]
const CAT = ['1000001', '1100011', '1111111', '1011101', '1111111', '1110111', '0111110']
const node = (layer: number, i: number) => [300 + layer * 94, 225 + (i - (LAYERS[layer] - 1) / 2) * (layer === 3 ? 92 : 58)]
function network(c: Stage, t: number) {
  const scan = steady(t, 0.3, 1.2)
  CAT.forEach((line, row) => [...line].forEach((bit, column) => {
    const lit = scan * 7.4 > row
    box(c, 52 + column * 27, 132 + row * 27, 23, 23, 5, bit === '1' ? (lit ? EMBER : 'rgb(255 122 77 / 0.5)') : 'rgb(169 195 255 / 0.12)')
  }))
  if (scan > 0 && scan < 1) box(c, 44, 128 + scan * 190, 204, 4, 2, INK)
  /** When each layer hears from the one before. */
  const reach = (layer: number) => 1.1 + layer * 0.62
  for (let layer = 0; layer < 3; layer++)
    for (let a = 0; a < LAYERS[layer]; a++)
      for (let b = 0; b < LAYERS[layer + 1]; b++) {
        const [from, to] = [node(layer, a), node(layer + 1, b)]
        const winner = layer === 2 && b === 0
        trace(c, [from, to], 1, 'rgb(169 195 255 / 0.15)', 1.5)
        const k = steady(t, reach(layer) + random(a * 9 + b) * 0.2, reach(layer + 1))
        if (k <= 0 || random(layer * 50 + a * 7 + b) < 0.35) continue
        if (k < 1) dot(c, mix(from[0], to[0], k), mix(from[1], to[1], k), 4.5, INK)
        trace(c, [from, to], k, winner ? 'rgb(255 122 77 / 0.75)' : 'rgb(95 134 255 / 0.42)', 2)
      }
  const sure = during(t, reach(3), reach(3) + 0.7)
  LAYERS.forEach((count, layer) => {
    for (let i = 0; i < count; i++) {
      const [x, y] = node(layer, i)
      const on = during(t, reach(layer) - 0.1, reach(layer) + 0.25)
      const winner = layer === 3 && i === 0
      if (winner) glow(c, x, y, 90, sure * 0.55)
      dot(c, x, y, 15 + (winner ? sure * 5 : 0), '#1b2a80')
      dot(c, x, y, (winner ? 20 : 12 * (0.45 + random(layer * 9 + i) * 0.55)) * on, winner ? EMBER : ICE)
    }
  })
  ;['Cat', 'Dog', 'Bird'].forEach((name, i) => {
    const [x, y] = node(3, i)
    write(c, name, x + 38, y - 2, 25, i ? 'rgb(193 203 245 / 0.9)' : INK, SANS, i ? 500 : 700)
    box(c, x + 38, y + 12, 118, 9, 5, DIM)
    box(c, x + 38, y + 12, 118 * [0.94, 0.2, 0.09][i] * sure, 9, 5, i ? BLUE : EMBER)
  })
}

// ── Embedded hardware ──
const TRACES = [
  [[346, 180], [270, 180], [220, 130], [164, 130]],
  [[346, 225], [164, 225]],
  [[346, 270], [270, 270], [220, 320], [164, 320]],
  [[454, 195], [510, 195], [540, 165], [566, 165]],
  [[454, 255], [510, 255], [540, 285], [566, 285]],
  [[380, 171], [380, 96], [420, 56], [510, 56]],
  [[420, 279], [420, 350], [450, 384], [520, 384]],
]
function circuit(c: Stage, t: number) {
  const power = during(t, 0.1, 0.6)
  for (let x = 40; x < 800; x += 40) for (let y = 25; y < 450; y += 40) dot(c, x, y, 2, 'rgb(169 195 255 / 0.16)')
  TRACES.forEach((points, i) => {
    trace(c, points, 1, 'rgb(169 195 255 / 0.16)', 5)
    const [x, y] = trace(c, points, during(t, 0.5 + i * 0.1, 1.5 + i * 0.1), i < 3 ? EMBER : ICE, 5)
    if (t > 0.5 + i * 0.1) dot(c, x, y, 9, i < 3 ? EMBER : ICE)
    // Pulses keep running once the board is live.
    if (t > 1.7) {
      const k = (t * 0.9 + i * 0.21) % 1
      const [p, q] = trace(c, points, i < 3 ? 1 - k : k, 'transparent', 1)
      dot(c, p, q, 5, INK)
    }
  })
  glow(c, 400, 225, 170, 0.35 * power, '95 134 255')
  for (let i = 0; i < 6; i++) for (const x of [334, 454]) box(c, x, 178 + i * 17, 12, 8, 2, ICE)
  box(c, 346, 171, 108, 108, 14, '#17246f', ICE, 3)
  box(c, 372, 197, 56, 56, 8, `rgb(255 122 77 / ${0.25 + power * 0.65})`)
  // Three lights on the left answer in turn.
  ;[130, 225, 320].forEach((y, i) => {
    const on = t > 1.6 + i * 0.15 ? 0.55 + 0.45 * Math.sin(t * 7 - i * 1.6) : 0
    glow(c, 134, y, 78, on * 0.75)
    dot(c, 134, y, 25, '#1b2a80')
    dot(c, 134, y, 16, on > 0 ? `rgb(255 ${140 + on * 80} ${100 + on * 90})` : DIM)
  })
  // A reading draws itself across the little screen.
  const screen = during(t, 1.5, 2)
  box(c, 566, 125, 190, 200, 18, '#0a1144', ICE, 3)
  c.save()
  c.beginPath()
  c.rect(578, 137, 166, 176)
  c.clip()
  c.globalAlpha = screen
  write(c, 'Sensor', 590, 168, 21, ICE)
  const shown = steady(t, 1.8, 3.8)
  const wave = Array.from({ length: 60 }, (_, i) => [586 + i * 2.55, 244 - (Math.sin(i * 0.42) * 26 + Math.sin(i * 0.17) * 18) * Math.min(i / 8, 1)])
  const [x, y] = trace(c, wave, shown, EMBER, 4)
  if (shown > 0) dot(c, x, y, 7, INK)
  c.restore()
}

// ── Troubleshooting ──
const STOPS = [110, 303, 497, 690]
function repair(c: Stage, t: number) {
  const y = 220
  const fixed = during(t, 2.7, 3.2)
  const found = t > 1.75
  /** The probe steps from stop to stop and halts over the fault. */
  const probe = mix(110, 400, during(t, 0.3, 1.8))
  for (let i = 0; i < 3; i++) {
    const [from, to] = [STOPS[i] + 56, STOPS[i + 1] - 56]
    if (i !== 1) trace(c, [[from, y], [to, y]], 1, i === 0 || fixed === 1 ? BLUE : DIM, 7)
    else {
      const gap = 1 - spring(t, 2.7, 3.2)
      for (const side of [-1, 1]) {
        const end = 400 + side * gap * 17
        trace(c, [[side < 0 ? from : to, y], [end + side * 16, y], [end, y + gap * side * 16]], 1, fixed ? BLUE : EMBER, 7)
      }
      if (fixed > 0) glow(c, 400, y, 100, (1 - steady(t, 3, 3.6)) * 0.9)
      else for (let n = 0; n < 5; n++) {
        const spark = (t * 2.2 + random(n)) % 1
        dot(c, 400 + (random(n + 3) - 0.5) * 60 * spark, y - 34 * spark + 50 * spark * spark, 3.5 * (1 - spark), '#ffc2a8')
      }
    }
  }
  STOPS.forEach((x, i) => {
    const live = i < 2 ? 1 : during(t, 3.2 + (i - 2) * 0.25, 3.6 + (i - 2) * 0.25)
    box(c, x - 56, y - 50, 112, 100, 20, PANEL, live > 0.5 ? ICE : DIM, 3)
    const ink = live > 0.5 ? INK : 'rgb(193 203 245 / 0.5)'
    if (i === 0) { box(c, x - 28, y - 24, 56, 36, 5, undefined, ink, 4); box(c, x - 36, y + 18, 72, 7, 3, ink) }
    if (i === 1) { box(c, x - 32, y + 2, 64, 22, 7, undefined, ink, 4); trace(c, [[x - 16, y], [x - 24, y - 26]], 1, ink, 4); trace(c, [[x + 16, y], [x + 24, y - 26]], 1, ink, 4); dot(c, x + 16, y + 13, 4, EMBER) }
    if (i === 2) for (let n = 0; n < 3; n++) { box(c, x - 30, y - 30 + n * 21, 60, 16, 5, undefined, ink, 3.5); dot(c, x + 18, y - 22 + n * 21, 3.5, live > 0.5 ? EMBER : ink) }
    if (i === 3) { c.beginPath(); c.arc(x, y, 28, 0, 7); c.moveTo(x + 12, y); c.ellipse(x, y, 12, 28, 0, 0, 7); c.moveTo(x - 28, y); c.lineTo(x + 28, y); c.strokeStyle = ink; c.lineWidth = 4; c.stroke() }
    if (t > 3.2 || i < 2) tick(c, x + 46, y - 48, 17, during(t, 3.25 + i * 0.13, 3.6 + i * 0.13))
  })
  // Data flows all the way once it is whole.
  if (t > 3.3) for (let n = 0; n < 3; n++) {
    const x = STOPS[n] + 56 + ((t * 0.9 + n * 0.3) % 1) * 81
    dot(c, x, y, 6, INK)
  }
  const away = during(t, 3.1, 3.5)
  if (t > 0.1 && away < 1) {
    const lens = [mix(probe, 470, away), y - away * 150]
    c.save()
    c.globalAlpha = steady(t, 0.1, 0.4) * (1 - away)
    c.beginPath()
    c.arc(lens[0], lens[1], 64, 0, 7)
    c.fillStyle = found ? 'rgb(255 122 77 / 0.16)' : 'rgb(169 212 255 / 0.12)'
    c.fill()
    c.strokeStyle = found ? EMBER : INK
    c.lineWidth = 8
    c.stroke()
    trace(c, [[lens[0] + 47, lens[1] + 47], [lens[0] + 98, lens[1] + 98]], 1, found ? EMBER : INK, 15)
    c.restore()
  }
  write(c, t < 1.75 ? 'Checking each step' : t < 2.95 ? 'Found the fault' : 'Working again', 110 - 56, 390, 27, t < 1.75 ? ICE : INK)
}

// ── Problem solving ──
const SIDE = 124
/** One edge of a piece: straight, or with a knob pointing out (1) or in (-1). */
function edge(c: Stage, knob: number) {
  if (knob) {
    c.lineTo(SIDE * 0.38, 0)
    c.bezierCurveTo(SIDE * 0.46, -knob * 2, SIDE * 0.3, -knob * SIDE * 0.23, SIDE * 0.5, -knob * SIDE * 0.23)
    c.bezierCurveTo(SIDE * 0.7, -knob * SIDE * 0.23, SIDE * 0.54, -knob * 2, SIDE * 0.62, 0)
  }
  c.lineTo(SIDE, 0)
  c.translate(SIDE, 0)
  c.rotate(Math.PI / 2)
}
function puzzle(c: Stage, t: number) {
  const [columns, rows] = [4, 3]
  const [left, top] = [400 - (columns * SIDE) / 2, 225 - (rows * SIDE) / 2]
  const whole = during(t, 3.3, 3.8)
  // Knobs on the shared edges: out of one piece, into its neighbour.
  const across = (row: number, column: number) => (column < 1 || column >= columns ? 0 : random(row * 5 + column) > 0.5 ? 1 : -1)
  const down = (row: number, column: number) => (row < 1 || row >= rows ? 0 : random(row * 7 + column + 40) > 0.5 ? 1 : -1)
  glow(c, 400, 225, 390, whole * 0.4)
  for (let i = 0; i < columns * rows; i++) {
    const [row, column] = [Math.floor(i / columns), i % columns]
    const order = random(i + 21)
    const k = spring(t, 0.3 + order * 2, 1.2 + order * 2)
    const float = Math.sin(t * 1.6 + i * 2) * 7 * (1 - clamp(k))
    c.save()
    c.translate(
      mix(80 + random(i + 60) * 640, left + (column + 0.5) * SIDE, k),
      mix(60 + random(i + 80) * 330 + float, top + (row + 0.5) * SIDE, k),
    )
    c.rotate((random(i + 5) - 0.5) * 4 * (1 - k))
    c.scale(mix(0.62, 1, clamp(k)), mix(0.62, 1, clamp(k)))
    c.translate(-SIDE / 2, -SIDE / 2)
    c.save()
    c.beginPath()
    c.moveTo(0, 0)
    edge(c, down(row, column))
    edge(c, -across(row, column + 1))
    edge(c, -down(row + 1, column))
    edge(c, across(row, column))
    c.restore()
    c.closePath()
    // Together, the pieces are a sunrise.
    const reach = Math.hypot(column - 1.5, (row - 2.4) * 1.1)
    c.fillStyle = reach < 1 ? EMBER : reach < 1.7 ? '#c65a78' : reach < 2.4 ? '#5a55c8' : '#2c46b8'
    c.fill()
    c.strokeStyle = `rgb(241 244 255 / ${mix(0.75, 0.3, whole)})`
    c.lineWidth = 2.5
    c.stroke()
    c.restore()
  }
  const shine = steady(t, 3.3, 4)
  if (shine > 0 && shine < 1) {
    c.save()
    c.beginPath()
    c.rect(left, top, columns * SIDE, rows * SIDE)
    c.clip()
    c.translate(left - 120 + shine * (columns * SIDE + 240), 0)
    c.transform(1, 0, -0.4, 1, 90, 0)
    box(c, -36, 0, 72, 450, 0, 'rgb(255 255 255 / 0.36)')
    c.restore()
  }
}

// ── Communication ──
function chat(c: Stage, t: number) {
  const person = (x: number, fill: string) => {
    dot(c, x, 318, 34, fill)
    c.beginPath()
    c.arc(x, 432, 66, Math.PI, 0)
    c.fillStyle = fill
    c.fill()
  }
  person(140, BLUE)
  person(660, ICE)
  const bubble = (x: number, y: number, w: number, h: number, tail: number, k: number, fill: string, stroke: string) => {
    if (k <= 0) return
    c.save()
    c.translate(tail, y + h)
    c.scale(k, k)
    c.translate(-tail, -y - h)
    c.beginPath()
    c.moveTo(tail - 16, y + h - 4)
    c.lineTo(tail, y + h + 24)
    c.lineTo(tail + 16, y + h - 4)
    c.fillStyle = stroke
    c.fill()
    box(c, x, y, w, h, 28, fill, stroke, 3)
    c.restore()
  }
  bubble(44, 62, 306, 186, 140, spring(t, 0.1, 0.7), '#16226a', BLUE)
  bubble(450, 62, 306, 186, 660, spring(t, 1.7, 2.3), '#16226a', ICE)
  // One thread, tangled on the left, runs across and settles as four straight lines.
  const drawn = steady(t, 0.4, 1.5)
  const go = during(t, 1.6, 3)
  const lengths = [226, 190, 214, 120]
  lengths.forEach((length, row) => {
    c.beginPath()
    const count = 90
    for (let i = 0; i <= count * drawn; i++) {
      const s = i / count
      const late = clamp(go * 1.5 - s * 0.5)
      const angle = s * 17 + row * 1.7
      const tangle = [197 + Math.cos(angle) * (112 - row * 14) * Math.cos(s * 3.1 + row), 155 + Math.sin(angle * 1.13) * (64 - row * 5)]
      const straight = [488 + s * length, 100 + row * 36]
      const x = mix(tangle[0], straight[0], late)
      const y = mix(tangle[1], straight[1], late) - Math.sin(late * Math.PI) * 42
      if (i) c.lineTo(x, y)
      else c.moveTo(x, y)
    }
    c.strokeStyle = row ? INK : EMBER
    c.lineWidth = mix(3, 9, go)
    c.stroke()
  })
  tick(c, 742, 72, 27, spring(t, 3.1, 3.6))
  // A nod and a smile.
  const smile = during(t, 3.2, 3.6)
  if (smile > 0) {
    c.beginPath()
    c.arc(660, 320, 17, 0.25, 0.25 + (Math.PI - 0.5) * smile)
    c.strokeStyle = '#0a1144'
    c.lineWidth = 5
    c.stroke()
  }
}

export const SCENES: Record<Animation, Scene> = {
  clock: { seconds: 4, draw: clock },
  code: { seconds: 4, draw: code },
  layout: { seconds: 4, draw: layout },
  chart: { seconds: 4.2, draw: chart },
  network: { seconds: 4, draw: network },
  circuit: { seconds: 4.2, draw: circuit },
  repair: { seconds: 4.4, draw: repair },
  puzzle: { seconds: 4.2, draw: puzzle },
  chat: { seconds: 4, draw: chat },
}

/** Draws one moment of a scene, sized to its canvas. */
export function paint(canvas: HTMLCanvasElement, name: Animation, t: number) {
  const context = canvas.getContext('2d')
  const width = canvas.clientWidth
  if (!context || !width) return
  const w = Math.round(width * Math.min(devicePixelRatio, 2))
  const h = Math.round((w * HEIGHT) / WIDTH)
  if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h]
  context.setTransform(w / WIDTH, 0, 0, h / HEIGHT, 0, 0)
  context.clearRect(0, 0, WIDTH, HEIGHT)
  context.lineCap = context.lineJoin = 'round'
  SCENES[name].draw(context, t)
}
