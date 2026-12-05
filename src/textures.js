import * as THREE from 'three'

// Every surface texture is painted on a canvas at load time, so the scene ships no image files.
// Each painter returns a colour map plus a matching roughness or bump map where it matters.

function rng(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}

function canvas(size) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  return [c, c.getContext('2d')]
}

function tex(c, repeat, srgb = true) {
  const t = new THREE.CanvasTexture(c)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(...repeat)
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

function grain(ctx, size, r, count, alpha, light = false) {
  for (let i = 0; i < count; i++) {
    const v = light ? 255 : 0
    ctx.fillStyle = `rgba(${v},${v},${v},${r() * alpha})`
    ctx.fillRect(r() * size, r() * size, 1 + r() * 2, 1 + r() * 2)
  }
}

// Oak planks, 8 rows across a 2 m tile, staggered joints and a running grain.
export function woodFloor(repeat) {
  const S = 1024, rows = 8, h = S / rows
  const [c, x] = canvas(S), [rc, rx] = canvas(S)
  const r = rng(7)
  rx.fillStyle = '#8a8a8a'; rx.fillRect(0, 0, S, S)
  for (let row = 0; row < rows; row++) {
    let pos = -r() * S * 0.5
    while (pos < S) {
      const len = S * (0.35 + r() * 0.45)
      const hue = 28 + r() * 8, sat = 32 + r() * 14, lit = 52 + r() * 12
      x.fillStyle = `hsl(${hue} ${sat}% ${lit}%)`
      x.fillRect(pos, row * h, len, h)
      // grain: long wavy strokes
      for (let g = 0; g < 26; g++) {
        const y0 = row * h + r() * h, amp = 1 + r() * 3, freq = 0.004 + r() * 0.01
        x.strokeStyle = `hsla(${hue - 6} ${sat + 10}% ${lit - 18 - r() * 12}% / ${0.12 + r() * 0.22})`
        x.lineWidth = 0.6 + r() * 1.6
        x.beginPath()
        for (let px = pos; px < pos + len; px += 8) x.lineTo(px, y0 + Math.sin(px * freq + g) * amp)
        x.stroke()
      }
      if (r() > 0.7) { // a knot now and then
        x.fillStyle = `hsla(${hue - 8} 40% 28% / .5)`
        x.beginPath(); x.ellipse(pos + r() * len, row * h + h / 2, 6 + r() * 8, 3 + r() * 4, 0, 0, Math.PI * 2); x.fill()
      }
      const rough = 120 + r() * 60
      rx.fillStyle = `rgb(${rough},${rough},${rough})`; rx.fillRect(pos, row * h, len, h)
      // joints
      x.fillStyle = 'rgba(40,25,15,.55)'; x.fillRect(pos, row * h, 2, h)
      rx.fillStyle = '#fff'; rx.fillRect(pos, row * h, 2, h)
      pos += len
    }
    x.fillStyle = 'rgba(40,25,15,.6)'; x.fillRect(0, row * h, S, 2)
    rx.fillStyle = '#fff'; rx.fillRect(0, row * h, S, 2)
  }
  grain(x, S, r, 9000, 0.08)
  return { map: tex(c, repeat), roughnessMap: tex(rc, repeat, false), bumpMap: tex(rc, repeat, false) }
}

// Smooth plaster with a faint trowelled mottle.
export function plaster(repeat, base = [236, 234, 240]) {
  const S = 512
  const [c, x] = canvas(S)
  const r = rng(11)
  x.fillStyle = `rgb(${base.join(',')})`; x.fillRect(0, 0, S, S)
  for (let i = 0; i < 260; i++) {
    const d = (r() - 0.5) * 10
    x.fillStyle = `rgba(${base[0] + d},${base[1] + d},${base[2] + d},.25)`
    x.beginPath(); x.ellipse(r() * S, r() * S, 20 + r() * 60, 10 + r() * 30, r() * 3, 0, Math.PI * 2); x.fill()
  }
  grain(x, S, r, 2500, 0.025)
  grain(x, S, r, 1500, 0.04, true)
  const t = tex(c, repeat)
  return { map: t, bumpMap: tex(c, repeat, false) }
}

export function grass(repeat) {
  const S = 512
  const [c, x] = canvas(S)
  const r = rng(3)
  x.fillStyle = '#5f7d45'; x.fillRect(0, 0, S, S)
  for (let i = 0; i < 9000; i++) {
    const h = 80 + r() * 30, s = 30 + r() * 25, l = 26 + r() * 22
    x.strokeStyle = `hsl(${h} ${s}% ${l}%)`
    x.lineWidth = 1 + r()
    const px = r() * S, py = r() * S
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + (r() - 0.5) * 4, py - 4 - r() * 8); x.stroke()
  }
  return { map: tex(c, repeat) }
}

// Large-format stone pavers for the front path.
export function pavers(repeat) {
  const S = 512
  const [c, x] = canvas(S), [bc, bx] = canvas(S)
  const r = rng(5)
  x.fillStyle = '#6e6b66'; x.fillRect(0, 0, S, S)
  bx.fillStyle = '#000'; bx.fillRect(0, 0, S, S)
  const cells = 2, w = S / cells
  for (let i = 0; i < cells; i++) for (let j = 0; j < cells; j++) {
    const l = 74 + r() * 8
    x.fillStyle = `hsl(35 6% ${l}%)`; x.fillRect(i * w + 4, j * w + 4, w - 8, w - 8)
    bx.fillStyle = '#fff'; bx.fillRect(i * w + 4, j * w + 4, w - 8, w - 8)
  }
  grain(x, S, r, 7000, 0.12)
  return { map: tex(c, repeat), bumpMap: tex(bc, repeat, false) }
}

// A flat-woven rug: indigo field, ink border, visible weave.
export function rug() {
  const S = 512
  const [c, x] = canvas(S)
  const r = rng(9)
  x.fillStyle = '#16161a'; x.fillRect(0, 0, S, S)
  x.fillStyle = '#5a10d6'; x.fillRect(26, 26, S - 52, S - 52)
  for (let y = 0; y < S; y += 3) {
    x.fillStyle = `rgba(255,255,255,${0.03 + r() * 0.04})`; x.fillRect(0, y, S, 1)
  }
  for (let xx = 0; xx < S; xx += 3) {
    x.fillStyle = `rgba(0,0,0,${0.04 + r() * 0.05})`; x.fillRect(xx, 0, 1, S)
  }
  return { map: tex(c, [1, 1]), bumpMap: tex(c, [1, 1], false) }
}

// Vertical charcoal timber cladding for the facade wings.
export function cladding(repeat) {
  const S = 512, n = 16, w = S / n
  const [c, x] = canvas(S)
  const r = rng(13)
  for (let i = 0; i < n; i++) {
    const l = 16 + r() * 6
    x.fillStyle = `hsl(30 6% ${l}%)`; x.fillRect(i * w, 0, w, S)
    for (let g = 0; g < 10; g++) {
      x.strokeStyle = `rgba(0,0,0,${0.15 + r() * 0.2})`; x.lineWidth = 1
      const gx = i * w + r() * w
      x.beginPath(); x.moveTo(gx, 0); x.bezierCurveTo(gx + 3, S / 3, gx - 3, (2 * S) / 3, gx + 1, S); x.stroke()
    }
    x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(i * w, 0, 2, S)
  }
  return { map: tex(c, repeat), bumpMap: tex(c, repeat, false) }
}
