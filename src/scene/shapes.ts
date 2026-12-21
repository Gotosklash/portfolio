import type { Shape } from '../lib/shapes'

/*
 * The forms the particle core takes. Each one fills `count` points with x, y, z and heat:
 * 0 is a cool point, 1 a hot one. Everything fits a ball of radius about 1.4.
 */

type Vec = [number, number, number]
type Sampler = (random: () => number) => [...Vec, number]

/** A small seeded generator, so a form looks the same on every visit. */
function seeded(seed: number) {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let t = Math.imul(state ^ (state >>> 15), 1 | state)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const along = (a: Vec, b: Vec, t: number): Vec => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)]
const distance = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

function tilt([x, y, z]: Vec, angle: number): Vec {
  const c = Math.cos(angle)
  const s = Math.sin(angle)
  return [x, y * c - z * s, y * s + z * c]
}

/** Picks an item in proportion to its weight. */
function weighted<T>(items: T[], weight: (item: T) => number) {
  const sums: number[] = []
  let total = 0
  for (const item of items) sums.push((total += weight(item)))
  return (random: () => number) => {
    const target = random() * total
    let low = 0
    let high = sums.length - 1
    while (low < high) {
      const middle = (low + high) >> 1
      if (sums[middle] < target) low = middle + 1
      else high = middle
    }
    return items[low]
  }
}

/** A point on one of the twelve edges of a box, or now and then on its faces. */
function onBox(low: Vec, high: Vec, random: () => number, faces = 0.25): Vec {
  const point: Vec = [0, 1, 2].map((i) => mix(low[i], high[i], random())) as Vec
  const free = Math.floor(random() * 3)
  const pinned = random() < faces ? [(free + 1) % 3] : [(free + 1) % 3, (free + 2) % 3]
  for (const axis of pinned) point[axis] = random() < 0.5 ? low[axis] : high[axis]
  return point
}

/** A globe wrapped in circuit traces, with a hot heart. */
function core(random: () => number): Sampler {
  const onSphere = (lat: number, lon: number, r: number): Vec => [
    r * Math.cos(lat) * Math.sin(lon),
    r * Math.sin(lat),
    r * Math.cos(lat) * Math.cos(lon),
  ]
  type Run = { lat: number; lon: number; toLat: number; toLon: number; length: number }
  const runs: Run[] = []
  const pads: [number, number][] = []
  const step = Math.PI / 18
  for (let i = 0; i < 64; i++) {
    let lat = (Math.floor(random() * 15) - 7) * step
    let lon = Math.floor(random() * 36) * step
    pads.push([lat, lon])
    for (let leg = 0; leg < 4; leg++) {
      const size = (1 + Math.floor(random() * 4)) * step * (random() < 0.5 ? -1 : 1)
      const toLat = leg % 2 ? Math.max(-1.3, Math.min(1.3, lat + size)) : lat
      const toLon = leg % 2 ? lon : lon + size
      runs.push({ lat, lon, toLat, toLon, length: Math.hypot(toLat - lat, (toLon - lon) * Math.cos(lat)) + 0.01 })
      lat = toLat
      lon = toLon
    }
    pads.push([lat, lon])
  }
  const pick = weighted(runs, (run) => run.length)
  return (r) => {
    const kind = r()
    if (kind < 0.62) {
      const run = pick(r)
      const t = r()
      return [...onSphere(mix(run.lat, run.toLat, t), mix(run.lon, run.toLon, t), 1.12 + (r() - 0.5) * 0.012), r() < 0.05 ? 0.8 : 0.08]
    }
    if (kind < 0.76) {
      const [lat, lon] = pads[Math.floor(r() * pads.length)]
      const a = r() * Math.PI * 2
      return [...onSphere(lat + Math.sin(a) * 0.026, lon + (Math.cos(a) * 0.026) / Math.max(0.3, Math.cos(lat)), 1.13), 0.95]
    }
    const y = r() * 2 - 1
    const a = r() * Math.PI * 2
    const flat = Math.sqrt(1 - y * y)
    const radius = kind < 0.9 ? 0.42 * Math.cbrt(r()) : 1.1
    return [flat * Math.cos(a) * radius, y * radius, flat * Math.sin(a) * radius, kind < 0.9 ? 0.55 + r() * 0.45 : 0]
  }
}

/** The marks around a tag: < / > */
function code(): Sampler {
  const strokes: { a: Vec; b: Vec; hot: boolean }[] = [
    { a: [-0.72, 0.74, 0], b: [-1.36, 0, 0], hot: false },
    { a: [-1.36, 0, 0], b: [-0.72, -0.74, 0], hot: false },
    { a: [0.3, 0.96, 0], b: [-0.3, -0.96, 0], hot: true },
    { a: [0.72, 0.74, 0], b: [1.36, 0, 0], hot: false },
    { a: [1.36, 0, 0], b: [0.72, -0.74, 0], hot: false },
  ]
  const pick = weighted(strokes, ({ a, b }) => distance(a, b))
  return (r) => {
    const { a, b, hot } = pick(r)
    const [x, y] = along(a, b, r())
    const size = distance(a, b)
    const normal = [-(b[1] - a[1]) / size, (b[0] - a[0]) / size]
    const [across, , deep] = onBox([-0.1, 0, -0.2], [0.1, 0, 0.2], r, 0.55)
    return [x + normal[0] * across, y + normal[1] * across, deep, hot ? 0.75 + r() * 0.25 : r() * 0.18]
  }
}

/** Layers of nodes, each joined to the next. */
function network(random: () => number): Sampler {
  const layers = [6, 9, 9, 4].map((count, layer) =>
    Array.from({ length: count }, (_, i): Vec => {
      const angle = (i / count) * Math.PI * 2 + layer
      const radius = (count > 4 ? 0.86 : 0.46) * (i % 3 === 0 ? 0.5 : 1)
      return [-1.25 + layer * 0.83, Math.sin(angle) * radius, Math.cos(angle) * radius]
    }),
  )
  const nodes = layers.flat()
  const links: { a: Vec; b: Vec; hot: boolean }[] = []
  for (let i = 0; i < layers.length - 1; i++)
    for (const a of layers[i]) for (const b of layers[i + 1]) if (random() < 0.62) links.push({ a, b, hot: random() < 0.12 })
  const pick = weighted(links, ({ a, b, hot }) => distance(a, b) * (hot ? 2 : 1))
  return (r) => {
    if (r() < 0.4) {
      const node = nodes[Math.floor(r() * nodes.length)]
      const y = r() * 2 - 1
      const a = r() * Math.PI * 2
      const flat = Math.sqrt(1 - y * y) * 0.075
      return [node[0] + flat * Math.cos(a), node[1] + y * 0.075, node[2] + flat * Math.sin(a), 0.35 + r() * 0.5]
    }
    const { a, b, hot } = pick(r)
    return [...along(a, b, r()), hot ? 0.95 : 0.04]
  }
}

/** A field of bars, like a chart that became a city. */
function bars(random: () => number): Sampler {
  const cells = 8
  const gap = 0.29
  const towers: { x: number; z: number; height: number }[] = []
  for (let i = 0; i < cells; i++)
    for (let j = 0; j < cells; j++) {
      const x = (i - (cells - 1) / 2) * gap
      const z = (j - (cells - 1) / 2) * gap
      const hill = Math.exp(-((x - 0.3) ** 2 + (z + 0.2) ** 2) * 2.2) * 1.15 + Math.exp(-((x + 0.7) ** 2 + (z - 0.5) ** 2) * 4) * 0.7
      towers.push({ x, z, height: 0.08 + hill * (0.75 + random() * 0.6) + random() * 0.16 })
    }
  const pick = weighted(towers, (tower) => tower.height + 0.22)
  return (r) => {
    const { x, z, height } = pick(r)
    const half = gap * 0.34
    // The outline of its top, or one of its four upright edges.
    const top = r() < 0.4
    const [px, , pz] = onBox([x - half, 0, z - half], [x + half, 0, z + half], r, 0)
    const corner = [x + (r() < 0.5 ? half : -half), z + (r() < 0.5 ? half : -half)]
    const point: Vec = top ? [px, height - 0.62, pz] : [corner[0], r() * height - 0.62, corner[1]]
    return [...tilt(point, 0.36), Math.min(1, height * 0.62) * (top ? 1 : 0.5)]
  }
}

/** A chip on its board, traces running out from every pin. */
function chip(random: () => number): Sampler {
  const lines: { a: Vec; b: Vec; hot: number }[] = []
  const pads: Vec[] = []
  const pins = 9
  for (let side = 0; side < 4; side++)
    for (let i = 0; i < pins; i++) {
      const offset = ((i - (pins - 1) / 2) / pins) * 1.12
      const turn = ([x, z]: [number, number]): Vec => {
        const [a, b] = [[x, z], [-z, x], [-x, -z], [z, -x]][side]
        return [a, 0, b]
      }
      const bend = 0.86 + random() * 0.16
      const fan = offset * (0.35 + random() * 0.4)
      const end = 1.18 + random() * 0.24
      const path = [turn([0.62, offset]), turn([bend, offset]), turn([bend + Math.abs(fan), offset + fan]), turn([Math.max(end, bend + Math.abs(fan)), offset + fan])]
      const hot = random() < 0.22 ? 0.9 : 0.05
      for (let leg = 0; leg < 3; leg++) lines.push({ a: path[leg], b: path[leg + 1], hot })
      pads.push(path[3])
    }
  const pick = weighted(lines, ({ a, b }) => distance(a, b) + 0.001)
  return (r) => {
    const kind = r()
    let point: Vec
    let heat = 0.05
    if (kind < 0.42) {
      const line = pick(r)
      point = along(line.a, line.b, r())
      heat = line.hot
    } else if (kind < 0.54) {
      const pad = pads[Math.floor(r() * pads.length)]
      const a = r() * Math.PI * 2
      point = [pad[0] + Math.cos(a) * 0.032, 0, pad[2] + Math.sin(a) * 0.032]
      heat = 0.85
    } else if (kind < 0.8) {
      point = onBox([-0.6, 0.02, -0.6], [0.6, 0.17, 0.6], r, 0.2)
      heat = 0.12
    } else {
      // The die: a fine grid, brighter towards the middle.
      const u = r() < 0.5 ? Math.round(r() * 10) / 10 : r()
      const v = u * 10 === Math.round(u * 10) ? r() : Math.round(r() * 10) / 10
      point = [(u - 0.5) * 0.66, 0.175, (v - 0.5) * 0.66]
      heat = 1 - Math.hypot(u - 0.5, v - 0.5)
    }
    return [...tilt(point, 0.85), heat]
  }
}

/** A laptop with a message on its screen. */
function laptop(): Sampler {
  const bubble: { a: Vec; b: Vec }[] = []
  const corners: [number, number][] = [[-0.42, 0.98], [0.42, 0.98], [0.42, 0.5], [-0.04, 0.5], [-0.24, 0.3], [-0.24, 0.5], [-0.42, 0.5]]
  corners.forEach(([x, y], i) => {
    const [toX, toY] = corners[(i + 1) % corners.length]
    bubble.push({ a: [x, y, 0.02], b: [toX, toY, 0.02] })
  })
  const pick = weighted(bubble, ({ a, b }) => distance(a, b))
  return (r) => {
    const kind = r()
    let point: Vec
    let heat = 0.06
    if (kind < 0.5) {
      // The lid, leaning back a little: its frame, a faint sheet, the message and its three dots.
      if (kind < 0.27) point = onBox([-1.08, 0, -0.03], [1.08, 1.36, 0.03], r, 0.04)
      else if (kind < 0.33) point = [(r() - 0.5) * 2.1, r() * 1.32, 0]
      else if (kind < 0.47) {
        const { a, b } = pick(r)
        point = along(a, b, r())
        heat = 0.95
      } else {
        point = [(Math.floor(r() * 3) - 1) * 0.17 + (r() - 0.5) * 0.06, 0.74 + (r() - 0.5) * 0.06, 0.02]
        heat = 1
      }
      point = tilt(point, -0.2)
    } else if (kind < 0.76) {
      point = onBox([-1.08, -0.07, 0], [1.08, 0, 1.3], r, 0.1)
    } else {
      const row = Math.floor(r() * 5)
      const key = Math.floor(r() * 13)
      const [x, , z] = onBox([-0.055, 0, -0.045], [0.055, 0, 0.045], r, 0.3)
      point = [(key - 6) * 0.148 + x, 0.012, 0.18 + row * 0.13 + z]
      heat = row === 2 && key > 3 && key < 8 ? 0.8 : 0.03
    }
    const [x, y, z] = tilt([point[0], point[1] - 0.5, point[2] - 0.55], 0.3)
    return [x, y, z, heat]
  }
}

const makers: Record<Shape, (random: () => number) => Sampler> = { core, code, network, bars, chip, laptop }

/** How much of the space inside the glass rings each form takes. */
const SIZE: Record<Shape, number> = { core: 1, code: 0.84, network: 0.92, bars: 0.98, chip: 0.92, laptop: 0.9 }

export function makeShape(shape: Shape, count: number): Float32Array<ArrayBuffer> {
  const random = seeded(shape.length * 977 + shape.charCodeAt(0))
  const sample = makers[shape](random)
  const points = new Float32Array(count * 4)
  for (let i = 0; i < count; i++) {
    const [x, y, z, heat] = sample(random)
    points.set([x * SIZE[shape], y * SIZE[shape], z * SIZE[shape], heat], i * 4)
  }
  return points
}
