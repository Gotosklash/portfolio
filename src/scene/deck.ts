import { motionAllowed, onMotion } from '../lib/motion'
import { SHAPES, type Shape } from '../lib/shapes'
import { makeShape } from './shapes'
import { BACKDROP, BLUR, FULLSCREEN, GLASS, POINTS_FRAGMENT, POINTS_VERTEX } from './shaders'

/** The light each form brings to the dusk. */
const TINTS: Record<Shape, [number, number, number]> = {
  core: [0.62, 0.78, 1.0],
  code: [0.45, 0.88, 1.0],
  network: [1.0, 0.52, 0.86],
  bars: [1.0, 0.82, 0.42],
  chip: [0.42, 1.0, 0.72],
  laptop: [0.74, 0.62, 1.0],
}

const FOV = 2.35
const MORPH_SECONDS = 1.9

const ease = (from: number, to: number, rate: number, dt: number) => to + (from - to) * Math.exp(-rate * dt)
const clamp = (value: number, low = 0, high = 1) => Math.min(high, Math.max(low, value))
const smooth = (value: number) => value * value * (3 - 2 * value)

/** Column-major rotation about y, then x, then z. */
function turn(y: number, x: number, z = 0) {
  const [cy, sy, cx, sx, cz, sz] = [Math.cos(y), Math.sin(y), Math.cos(x), Math.sin(x), Math.cos(z), Math.sin(z)]
  const rows = [
    [cz * cy - sz * sx * sy, -sz * cx, cz * sy + sz * sx * cy],
    [sz * cy + cz * sx * sy, cz * cx, sz * sy - cz * sx * cy],
    [-cx * sy, sx, cx * cy],
  ]
  return new Float32Array([0, 1, 2].flatMap((column) => rows.map((row) => row[column])))
}

/**
 * Draws the scene behind the page. Returns false, leaving the still picture in place,
 * when the browser has no WebGL2.
 */
export function startDeck(canvas: HTMLCanvasElement): boolean {
  // The glass panels read this canvas as part of the page, so its last frame has to stay readable.
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  if (!context) return false
  const gl = context
  const floats = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float')

  function program(vertex: string, fragment: string) {
    const linked = gl.createProgram()
    for (const [type, source] of [[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const) {
      const shader = gl.createShader(type)!
      gl.shaderSource(shader, source)
      gl.compileShader(shader)
      gl.attachShader(linked, shader)
    }
    gl.linkProgram(linked)
    if (!gl.getProgramParameter(linked, gl.LINK_STATUS)) {
      const logs = gl.getAttachedShaders(linked)?.map((shader) => gl.getShaderInfoLog(shader)).join('\n')
      throw new Error(`The scene's shaders did not compile: ${logs}`)
    }
    const places = new Map<string, WebGLUniformLocation | null>()
    return {
      use: () => gl.useProgram(linked),
      at(name: string) {
        if (!places.has(name)) places.set(name, gl.getUniformLocation(linked, name))
        return places.get(name)!
      },
    }
  }

  const backdrop = program(FULLSCREEN, BACKDROP)
  const points = program(POINTS_VERTEX, POINTS_FRAGMENT)
  const blur = program(FULLSCREEN, BLUR)
  const glass = program(FULLSCREEN, GLASS)

  function target() {
    const texture = gl.createTexture()
    const buffer = gl.createFramebuffer()
    let [width, height] = [0, 0]
    return {
      texture,
      resize(w: number, h: number) {
        if (w === width && h === height) return
        ;[width, height] = [w, h]
        gl.bindTexture(gl.TEXTURE_2D, texture)
        if (floats) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null)
        else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null)
        for (const side of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, side, gl.CLAMP_TO_EDGE)
        for (const filter of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, filter, gl.LINEAR)
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0)
      },
      draw() {
        gl.bindFramebuffer(gl.FRAMEBUFFER, buffer)
        gl.viewport(0, 0, width, height)
      },
      get width() { return width },
      get height() { return height },
    }
  }
  const scene = target()
  const glowA = target()
  const glowB = target()

  // ── The points ──────────────────────────────────────────────────────────────
  const count = window.innerWidth < 760 ? 9000 : 20000
  const shapes = new Map<Shape, Float32Array<ArrayBuffer>>()
  const pointsOf = (shape: Shape) => {
    if (!shapes.has(shape)) shapes.set(shape, makeShape(shape, count))
    return shapes.get(shape)!
  }
  /** Each section has a form of its own, and a click on the hero steps to the next one. */
  let form: Shape = 'core'
  let to = pointsOf(form)
  // It opens as loose points, scattered wide, that gather into the first form.
  let from = to.map((value, i) => (i % 4 === 3 ? value : (Math.random() - 0.5) * 9))
  let morph = motionAllowed() ? 0 : 1
  const seeds = new Float32Array(count * 4).map(() => Math.random())
  const vao = gl.createVertexArray()
  const [fromBuffer, toBuffer, seedBuffer] = [from, to, seeds].map((data, slot) => {
    const buffer = gl.createBuffer()
    gl.bindVertexArray(vao)
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferData(gl.ARRAY_BUFFER, data, slot === 2 ? gl.STATIC_DRAW : gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(slot)
    gl.vertexAttribPointer(slot, 4, gl.FLOAT, false, 0, 0)
    return buffer
  })
  void seedBuffer
  const empty = gl.createVertexArray()

  function upload(buffer: WebGLBuffer, data: Float32Array<ArrayBuffer>) {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, data)
  }

  function become(shape: Shape) {
    if (shape === form) return
    form = shape
    const next = pointsOf(form)
    // Start from where the points are now, so picking twice quickly never jumps.
    const start = new Float32Array(count * 4)
    for (let i = 0; i < count; i++) {
      const t = smooth(clamp(morph * 1.6 - seeds[i * 4] * 0.6))
      for (let k = i * 4; k < i * 4 + 4; k++) start[k] = from[k] + (to[k] - from[k]) * t
    }
    from = start
    to = next
    morph = moving ? 0 : 1
    upload(fromBuffer, from)
    upload(toBuffer, to)
  }

  // ── What the frame depends on ───────────────────────────────────────────────
  let moving = motionAllowed()
  let quality = 1
  let clock = 4
  let yaw = 0.5
  let last = 0
  let queued = 0
  let lost = false
  let push = 0
  const tint = [...TINTS[form]]
  const pointer = { x: 0, y: 0, easedX: 0, easedY: 0, over: false }
  const slow: number[] = []
  const shock = { x: 0, y: 0, age: 9 }
  const spin = { held: false, speed: 0, x: 0, travel: 0 }

  function draw(dt: number) {
    const width = window.innerWidth
    const height = canvas.clientHeight || window.innerHeight
    const density = Math.min(window.devicePixelRatio || 1, 1.5) * quality
    const w = Math.max(2, Math.round(width * density))
    const h = Math.max(2, Math.round(height * density))
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w
      canvas.height = h
    }
    scene.resize(w, h)
    glowA.resize(Math.ceil(w / 4), Math.ceil(h / 4))
    glowB.resize(Math.ceil(w / 4), Math.ceil(h / 4))

    const hero = clamp(window.scrollY / (height * 0.9))
    const rest = document.documentElement.scrollHeight - height - window.scrollY
    const dusk = smooth(1 - clamp(rest / (height * 0.9)))
    const dim = 1 - smooth(hero) * 0.62 + dusk * 0.3
    const tall = width / height < 0.9
    const settle = moving ? dt : 10

    TINTS[form].forEach((value, i) => (tint[i] = ease(tint[i], value, 2.4, settle)))
    pointer.easedX = ease(pointer.easedX, pointer.x, 3, settle)
    pointer.easedY = ease(pointer.easedY, pointer.y, 3, settle)
    push = ease(push, pointer.over && moving ? 1 : 0, 4, settle)

    // The globe spins; every other form only sways, so it can always be read.
    if (!spin.held) spin.speed = ease(spin.speed, 0, 1.6, settle)
    yaw += spin.held ? 0 : spin.speed * dt
    if (form === 'core') yaw += moving ? dt * 0.16 : 0
    else if (!spin.held && Math.abs(spin.speed) < 0.6) {
      const front = Math.round(yaw / (Math.PI * 2)) * Math.PI * 2
      yaw = ease(yaw, front + (moving ? Math.sin(clock * 0.45) * 0.42 : -0.35), 2.2, settle)
    }

    const lens = [(FOV * height) / width, FOV] as const
    const size = tall ? 0.62 : 0.84
    // Where the middle of the core sits, as a share of half the screen.
    const x = (tall ? 0.12 : 0.47) + hero * (tall ? 0.3 : 0.18)
    const y = (tall ? 0.42 : 0.2) + hero * 0.1 - dusk * 0.1
    const away = 4.3 / size + hero * 1.2
    const center = [(x * away) / lens[0], (y * away) / lens[1], -away]
    const horizon = 0.27 + dusk * 0.1 - hero * 0.05

    gl.disable(gl.BLEND)
    gl.bindVertexArray(empty)
    scene.draw()
    backdrop.use()
    gl.uniform2f(backdrop.at('uSize'), w, h)
    gl.uniform1f(backdrop.at('uTime'), clock)
    gl.uniform1f(backdrop.at('uHorizon'), horizon)
    gl.uniform1f(backdrop.at('uTravel'), clock * 0.12 + window.scrollY * 0.004)
    gl.uniform1f(backdrop.at('uDim'), dim)
    gl.uniform1f(backdrop.at('uDusk'), dusk)
    gl.uniform3fv(backdrop.at('uTint'), tint)
    gl.drawArrays(gl.TRIANGLES, 0, 3)

    gl.enable(gl.BLEND)
    gl.blendFunc(gl.ONE, gl.ONE)
    gl.bindVertexArray(vao)
    points.use()
    gl.uniformMatrix3fv(points.at('uTurn'), false, turn(yaw + pointer.easedX * 0.3, 0.12 - pointer.easedY * 0.22))
    gl.uniform3fv(points.at('uCenter'), center)
    gl.uniform2f(points.at('uLens'), lens[0], lens[1])
    gl.uniform2f(points.at('uPointer'), pointer.easedX, pointer.easedY)
    gl.uniform3f(points.at('uShock'), shock.x, shock.y, shock.age)
    gl.uniform1f(points.at('uMorph'), morph)
    gl.uniform1f(points.at('uTime'), clock)
    gl.uniform1f(points.at('uPixel'), h * (tall ? 0.0115 : 0.0135))
    gl.uniform1f(points.at('uPush'), push)
    gl.uniform1f(points.at('uDim'), dim * dim)
    gl.uniform3fv(points.at('uTint'), tint)
    gl.uniform1f(points.at('uMirror'), horizon * 2 - 1)
    gl.drawArrays(gl.POINTS, 0, count)
    gl.uniform1f(points.at('uMirror'), -9)
    gl.drawArrays(gl.POINTS, 0, count)

    gl.disable(gl.BLEND)
    gl.bindVertexArray(empty)
    gl.activeTexture(gl.TEXTURE0)
    blur.use()
    gl.uniform1i(blur.at('uImage'), 0)
    const passes = [
      [scene, glowA, 1, 0, 0.32],
      [glowA, glowB, 0, 1, 0],
      [glowB, glowA, 2.4, 0, 0],
      [glowA, glowB, 0, 2.4, 0],
    ] as const
    for (const [source, result, sx, sy, floor] of passes) {
      result.draw()
      gl.bindTexture(gl.TEXTURE_2D, source.texture)
      gl.uniform2f(blur.at('uStep'), sx / glowA.width, sy / glowA.height)
      gl.uniform1f(blur.at('uFloor'), floor)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    }

    gl.bindFramebuffer(gl.FRAMEBUFFER, null)
    gl.viewport(0, 0, w, h)
    glass.use()
    gl.bindTexture(gl.TEXTURE_2D, scene.texture)
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, glowB.texture)
    gl.uniform1i(glass.at('uScene'), 0)
    gl.uniform1i(glass.at('uGlow'), 1)
    gl.uniform2f(glass.at('uSize'), w, h)
    gl.uniform2f(glass.at('uLens'), lens[0], lens[1])
    gl.uniform3fv(glass.at('uCenter'), center)
    gl.uniform1f(glass.at('uRings'), 1 - smooth(clamp(hero * 1.15 - 0.1)))
    gl.uniform3f(glass.at('uShock'), shock.x, shock.y, shock.age)
    gl.uniform2f(glass.at('uPointer'), pointer.easedX, pointer.easedY)
    gl.uniform1f(glass.at('uTouch'), push * (1 - smooth(clamp(hero * 2.2))))
    gl.uniform1f(glass.at('uTime'), clock)
    gl.uniform1f(glass.at('uDim'), dim)
    gl.uniform1f(glass.at('uDusk'), dusk)
    gl.uniform3fv(glass.at('uTint'), tint)
    const [px, py] = [pointer.easedX * 0.25, pointer.easedY * 0.25]
    gl.uniformMatrix3fv(glass.at('uRingA'), false, turn(clock * 0.1 + px, 1.12 + Math.sin(clock * 0.21) * 0.24 + py, 0.42))
    gl.uniformMatrix3fv(glass.at('uRingB'), false, turn(-clock * 0.13 + px, 0.7 + Math.sin(clock * 0.17 + 2) * 0.3 + py, -0.62))
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }

  // ── When to draw ────────────────────────────────────────────────────────────
  function frame(now: number) {
    queued = 0
    if (lost) return
    const gap = now - last
    // Below the hero the scene is a dim backdrop, so half the frames are enough.
    if (moving && window.scrollY > window.innerHeight * 1.1 && gap < 30) return request()
    last = now
    const dt = Math.min(gap / 1000, 0.05)
    if (moving) {
      clock += dt
      morph = clamp(morph + dt / MORPH_SECONDS)
      shock.age = Math.min(shock.age + dt, 9)
    }
    draw(dt)
    if (moving) {
      settleQuality(gap)
      request()
    }
  }

  /** Draws fewer pixels when a computer can't keep up, and stands still if that isn't enough. */
  function settleQuality(gap: number) {
    if (gap > 250 || window.scrollY > window.innerHeight) return
    slow.push(gap)
    if (slow.length < 45) return
    const middle = slow.sort((a, b) => a - b)[22]
    slow.length = 0
    if (middle < 24) return
    if (quality > 0.45) quality *= 0.78
    else if (middle > 70) moving = false
  }

  function request() {
    if (!queued && !document.hidden) queued = requestAnimationFrame(frame)
  }

  const sections = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) if (entry.isIntersecting) become((entry.target as HTMLElement).dataset.shape as Shape)
      request()
    },
    { rootMargin: '-32% 0px -67% 0px' },
  )
  document.querySelectorAll('[data-shape]:not(canvas)').forEach((element) => sections.observe(element))

  // Click for a wave and the next form, drag to spin. Links, controls and text keep their own behaviour.
  const stage = document.querySelector<HTMLElement>('.hero')
  const place = (event: PointerEvent) => [(event.clientX / window.innerWidth) * 2 - 1, 1 - (event.clientY / window.innerHeight) * 2] as const
  stage?.addEventListener('pointerdown', (event) => {
    if (!moving || event.button !== 0 || (event.target as Element).closest('a, button, .headline')) return
    if (event.pointerType === 'mouse') event.preventDefault()
    ;[shock.x, shock.y] = place(event)
    shock.age = 0
    spin.held = true
    spin.speed = 0
    spin.travel = 0
    spin.x = event.clientX
  })
  window.addEventListener('pointermove', (event) => {
    if (!spin.held) return
    const moved = ((event.clientX - spin.x) / window.innerWidth) * 7
    spin.x = event.clientX
    yaw += moved
    spin.travel += Math.abs(moved)
    spin.speed = clamp(moved * 60, -9, 9)
  }, { passive: true })
  stage?.addEventListener('pointerup', () => {
    if (spin.held && spin.travel < 0.03) become(SHAPES[(SHAPES.indexOf(form) + 1) % SHAPES.length])
  })
  for (const end of ['pointerup', 'pointercancel', 'blur']) window.addEventListener(end, () => (spin.held = false))
  onMotion((allowed) => {
    moving = allowed
    if (!moving) morph = 1
    request()
  })
  window.addEventListener('scroll', request, { passive: true })
  window.addEventListener('resize', request)
  document.addEventListener('visibilitychange', request)
  window.addEventListener('pointermove', (event) => {
    if (event.pointerType === 'touch') return
    pointer.x = (event.clientX / window.innerWidth) * 2 - 1
    pointer.y = 1 - (event.clientY / window.innerHeight) * 2
    pointer.over = true
  }, { passive: true })
  document.documentElement.addEventListener('pointerleave', () => (pointer.over = false))
  canvas.addEventListener('webglcontextlost', () => {
    lost = true
    delete canvas.dataset.ready
    document.documentElement.dataset.scene = 'none'
  })

  draw(0)
  canvas.dataset.ready = ''
  document.documentElement.dataset.scene = 'on'
  request()
  return true
}
