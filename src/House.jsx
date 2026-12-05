import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Text } from '@react-three/drei'
import fontUrl from '@fontsource/inter-tight/files/inter-tight-latin-600-normal.woff?url'
import fontRegular from '@fontsource/inter-tight/files/inter-tight-latin-400-normal.woff?url'
import { STOPS, INDIGO } from './stops.js'

const C = {
  ink: '#16161a', paper: '#f4f2ee', wall: '#e4e1ea', floor: '#c9bfb2', ground: '#d6d3df',
  indigo: INDIGO, lilac: '#c9b8ff', grey: '#9a98a6', dark: '#24242b', bg: '#e6e4ee',
}

const mat = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...extra })
const M = {
  ink: mat(C.ink, { roughness: 0.5 }), paper: mat(C.paper), wall: mat(C.wall, { roughness: 0.95 }),
  floor: mat(C.floor, { roughness: 0.6 }), ground: mat(C.ground, { roughness: 1 }),
  indigo: mat(C.indigo, { roughness: 0.35 }), lilac: mat(C.lilac), grey: mat(C.grey), dark: mat(C.dark, { roughness: 0.45 }),
  glass: mat('#1d1b2b', { roughness: 0.15, metalness: 0.4 }),
  glow: new THREE.MeshBasicMaterial({ color: C.lilac }),
  screen: new THREE.MeshBasicMaterial({ color: '#fbfaff' }),
  backlight: new THREE.MeshBasicMaterial({ color: C.indigo }),
  leaf: mat('#3d4a3a', { roughness: 0.9 }),
}

function Box({ size, position, material = M.paper, rotation }) {
  return (
    <mesh position={position} rotation={rotation} material={material}>
      <boxGeometry args={size} />
    </mesh>
  )
}

function Label({ children, size = 0.1, color = C.ink, bold = true, ...props }) {
  return (
    <Text font={bold ? fontUrl : fontRegular} fontSize={size} color={color} anchorX="left" anchorY="top" letterSpacing={-0.02} {...props}>
      {children}
    </Text>
  )
}

/* ---------- outside ---------- */

function Door({ progress }) {
  const hinge = useRef(null)
  useFrame(() => {
    const p = progress.get()
    const t = THREE.MathUtils.smoothstep(p, 0.055, 0.17)
    hinge.current.rotation.y = t * 1.9
  })
  return (
    <group ref={hinge} position={[-0.6, 0, 0.02]}>
      <Box size={[1.2, 2.3, 0.07]} position={[0.6, 1.15, 0]} material={M.indigo} />
      {/* panel lines and handle */}
      <Box size={[0.9, 0.012, 0.075]} position={[0.6, 1.62, 0]} material={M.ink} />
      <Box size={[0.9, 0.012, 0.075]} position={[0.6, 0.68, 0]} material={M.ink} />
      <mesh position={[1.05, 1.1, 0.07]} rotation={[Math.PI / 2, 0, 0]} material={M.paper}>
        <cylinderGeometry args={[0.025, 0.025, 0.09, 16]} />
      </mesh>
      <Box size={[0.03, 0.26, 0.03]} position={[1.05, 1.1, 0.11]} material={M.paper} />
    </group>
  )
}

function Outside({ progress }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0, 10]} material={M.ground}>
        <planeGeometry args={[80, 40]} />
      </mesh>
      <Box size={[1.6, 0.02, 8.5]} position={[0, 0.01, 4.6]} material={M.paper} />
      <Box size={[2.2, 0.14, 0.7]} position={[0, 0.07, 0.5]} material={M.paper} />

      {/* facade with a doorway */}
      <Box size={[6.4, 5, 0.3]} position={[-3.8, 2.5, 0]} />
      <Box size={[6.4, 5, 0.3]} position={[3.8, 2.5, 0]} />
      <Box size={[1.2, 2.7, 0.3]} position={[0, 3.65, 0]} />
      <Box size={[14.8, 0.35, 0.5]} position={[0, 5.17, 0]} material={M.ink} />
      {/* door frame */}
      <Box size={[0.08, 2.4, 0.36]} position={[-0.64, 1.2, 0]} material={M.ink} />
      <Box size={[0.08, 2.4, 0.36]} position={[0.64, 1.2, 0]} material={M.ink} />
      <Box size={[1.36, 0.08, 0.36]} position={[0, 2.34, 0]} material={M.ink} />
      <Door progress={progress} />

      <Label position={[-0.86, 2.95, 0.16]} size={0.17} letterSpacing={0.18}>DEAO STUDIOS</Label>
      <Label position={[-0.86, 2.68, 0.16]} size={0.075} color={C.grey} bold={false} letterSpacing={0.06}>Brand, build and hosting · Lagos</Label>

      {/* lamps */}
      {[-1.05, 1.05].map((x) => (
        <group key={x} position={[x, 2.0, 0.2]}>
          <Box size={[0.12, 0.3, 0.12]} material={M.ink} />
          <Box size={[0.08, 0.2, 0.13]} material={M.glow} />
        </group>
      ))}
      {/* plinth band and house number */}
      <Box size={[14.6, 0.5, 0.34]} position={[0, 0.25, 0]} material={M.ink} />
      {/* planters */}
      {[-1.7, 1.7].map((x) => (
        <group key={x} position={[x, 0, 0.9]}>
          <mesh position={[0, 0.3, 0]} material={M.ink}><cylinderGeometry args={[0.28, 0.22, 0.6, 24]} /></mesh>
          <mesh position={[0, 0.85, 0]} material={M.leaf}><icosahedronGeometry args={[0.38, 1]} /></mesh>
          <mesh position={[0.15, 1.1, 0.05]} material={M.leaf}><icosahedronGeometry args={[0.24, 1]} /></mesh>
        </group>
      ))}
    </group>
  )
}

/* ---------- inside ---------- */

function Room() {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, -8]} material={M.floor}><planeGeometry args={[10, 16]} /></mesh>
      <mesh rotation-x={Math.PI / 2} position={[0, 4, -8]} material={M.wall}><planeGeometry args={[10, 16]} /></mesh>
      <mesh rotation-y={Math.PI / 2} position={[-5, 2, -8]} material={M.wall}><planeGeometry args={[16, 4]} /></mesh>
      <mesh rotation-y={-Math.PI / 2} position={[5, 2, -8]} material={M.wall}><planeGeometry args={[16, 4]} /></mesh>
      {/* back wall around a wide glazed opening */}
      <Box size={[3.5, 4, 0.2]} position={[-3.25, 2, -16]} material={M.wall} />
      <Box size={[3.5, 4, 0.2]} position={[3.25, 2, -16]} material={M.wall} />
      <Box size={[3, 1, 0.2]} position={[0, 3.5, -16]} material={M.wall} />
      {/* skirting */}
      <Box size={[0.03, 0.12, 16]} position={[-4.98, 0.06, -8]} material={M.ink} />
      <Box size={[0.03, 0.12, 16]} position={[4.98, 0.06, -8]} material={M.ink} />
      {/* ceiling light strips */}
      {[-3, -7, -11].map((z) => <Box key={z} size={[0.12, 0.03, 2.6]} position={[0, 3.97, z]} material={M.glow} />)}
      {/* rug */}
      <Box size={[3.2, 0.01, 6]} position={[0, 0.008, -7]} material={M.indigo} />
      <Box size={[2.9, 0.012, 5.7]} position={[0, 0.009, -7]} material={M.ink} />
    </group>
  )
}

// Each station is built facing +z in its own space, then turned to face the room.
function Station({ x, z, children }) {
  return <group position={[x, 0, z]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2}>{children}</group>
}

function BrandWall() {
  const mark = useRef(null)
  useFrame((s) => { mark.current.rotation.y = s.clock.elapsedTime * 0.6 })
  return (
    <Station x={-5} z={-4.5}>
      <Box size={[2.7, 1.8, 0.05]} position={[0, 1.8, 0.03]} material={M.ink} />
      <Box size={[2.6, 1.7, 0.05]} position={[0, 1.8, 0.05]} material={M.paper} />
      <Label position={[-1.18, 2.52, 0.08]} size={0.95} color={C.indigo} letterSpacing={-0.06}>D</Label>
      <Label position={[-0.45, 2.5, 0.08]} size={0.38} letterSpacing={-0.04}>Aa</Label>
      <Label position={[-0.45, 2.04, 0.08]} size={0.06} color={C.grey} bold={false}>Inter Tight · 400 / 600</Label>
      {[C.indigo, C.ink, C.lilac, C.wall].map((c, i) => (
        <group key={c} position={[0.35 + i * 0.3, 2.3, 0.08]}>
          <Box size={[0.24, 0.24, 0.01]} material={mat(c)} />
        </group>
      ))}
      <Label position={[0.23, 2.1, 0.08]} size={0.05} color={C.grey} bold={false}>#6F00FF   #16161A   #C9B8FF</Label>
      {[0, 1, 2].map((i) => <Box key={i} size={[1.1 - i * 0.25, 0.025, 0.01]} position={[-0.6 - i * 0.12, 1.3 - i * 0.09, 0.08]} material={M.lilac} />)}
      <Label position={[0.23, 1.45, 0.08]} size={0.11}>Brand guidelines</Label>
      <Label position={[0.23, 1.28, 0.08]} size={0.055} color={C.grey} bold={false}>Logo · type · colour · voice</Label>
      {/* plinth with a turning mark */}
      <Box size={[0.5, 0.9, 0.5]} position={[1.75, 0.45, 0.9]} material={M.paper} />
      <mesh ref={mark} position={[1.75, 1.2, 0.9]} material={M.indigo}>
        <torusKnotGeometry args={[0.14, 0.05, 96, 16]} />
      </mesh>
    </Station>
  )
}

function DeskStation() {
  const cards = useRef(null)
  const caret = useRef(null)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    cards.current.children.forEach((c, i) => { c.position.y = -0.15 + Math.sin(t * 1.4 + i) * 0.012 })
    caret.current.visible = Math.floor(t * 2) % 2 === 0
  })
  return (
    <Station x={5} z={-4.5}>
      {/* desk */}
      <Box size={[2.3, 0.06, 0.9]} position={[0, 0.75, 0.5]} material={M.paper} />
      {[[-1.05, 0.15], [1.05, 0.15], [-1.05, 0.85], [1.05, 0.85]].map(([x, z]) => <Box key={`${x}${z}`} size={[0.05, 0.75, 0.05]} position={[x, 0.375, z]} material={M.ink} />)}
      {/* monitor */}
      <Box size={[0.08, 0.3, 0.08]} position={[0, 0.93, 0.3]} material={M.ink} />
      <Box size={[0.4, 0.02, 0.22]} position={[0, 0.79, 0.3]} material={M.ink} />
      <group position={[0, 1.42, 0.3]}>
        <Box size={[1.45, 0.88, 0.04]} material={M.ink} />
        <mesh position={[0, 0, 0.021]} material={M.screen}><planeGeometry args={[1.37, 0.8]} /></mesh>
        {/* interface on screen */}
        <group position={[0, 0, 0.024]}>
          <Box size={[1.37, 0.07, 0.002]} position={[0, 0.365, 0]} material={M.ink} />
          <Label position={[-0.62, 0.385, 0.003]} size={0.035} color="#ffffff">Deao</Label>
          <Label position={[-0.62, 0.27, 0.003]} size={0.1} letterSpacing={-0.04}>Launch online,</Label>
          <Label position={[-0.62, 0.165, 0.003]} size={0.1} color={C.indigo} letterSpacing={-0.04}>without the handoffs.</Label>
          <mesh ref={caret} position={[0.5, 0.115, 0.003]} material={M.indigo}><planeGeometry args={[0.012, 0.09]} /></mesh>
          <group ref={cards}>
            {[-0.45, 0, 0.45].map((x, i) => (
              <group key={x} position={[x, -0.15, 0]}>
                <Box size={[0.4, 0.3, 0.002]} material={i === 1 ? M.indigo : M.lilac} />
              </group>
            ))}
          </group>
        </group>
      </group>
      {/* keyboard, mug, plant */}
      <Box size={[0.62, 0.02, 0.2]} position={[0, 0.79, 0.72]} material={M.ink} />
      <mesh position={[0.65, 0.83, 0.65]} material={M.indigo}><cylinderGeometry args={[0.05, 0.05, 0.12, 20]} /></mesh>
      <mesh position={[-0.85, 0.85, 0.35]} material={M.paper}><cylinderGeometry args={[0.09, 0.07, 0.17, 20]} /></mesh>
      <mesh position={[-0.85, 1.03, 0.35]} material={M.leaf}><icosahedronGeometry args={[0.15, 1]} /></mesh>
      {/* chair */}
      <Box size={[0.55, 0.06, 0.5]} position={[0, 0.48, 1.25]} material={M.dark} />
      <Box size={[0.55, 0.55, 0.06]} position={[0, 0.8, 1.5]} material={M.dark} />
      <Box size={[0.05, 0.45, 0.05]} position={[0, 0.23, 1.25]} material={M.ink} />
      {/* wireframe sketches on the wall */}
      <group position={[0, 2.3, 0.02]}>
        {[-0.75, 0, 0.75].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <Box size={[0.6, 0.42, 0.02]} material={M.ink} />
            <Box size={[0.56, 0.38, 0.02]} position={[0, 0, 0.005]} material={M.paper} />
            <Box size={[0.4, 0.02, 0.01]} position={[0, 0.1, 0.02]} material={M.lilac} />
            <Box size={[0.25, 0.12, 0.01]} position={[-0.07, -0.05, 0.02]} material={M.lilac} />
          </group>
        ))}
      </group>
    </Station>
  )
}

function Rack({ x }) {
  const leds = useMemo(() => Array.from({ length: 24 }, (_, i) => ({
    m: new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? C.indigo : '#b7ffcf' }),
    rate: 1.5 + ((i * 7) % 5), phase: i * 1.7,
  })), [])
  useFrame((s) => {
    const t = s.clock.elapsedTime
    leds.forEach((l, i) => l.m.color.set(Math.sin(t * l.rate + l.phase) > 0.2 ? (i % 3 === 0 ? C.indigo : '#9dfcbf') : '#2b2b33'))
  })
  return (
    <group position={[x, 0, 0.45]}>
      <Box size={[0.85, 2.1, 0.8]} position={[0, 1.05, 0]} material={M.ink} />
      {Array.from({ length: 8 }, (_, r) => (
        <group key={r} position={[0, 0.35 + r * 0.22, 0.401]}>
          <Box size={[0.75, 0.17, 0.01]} material={M.dark} />
          {[0, 1, 2].map((k) => (
            <mesh key={k} position={[0.25 + k * 0.05, 0, 0.008]} material={leds[r * 3 + k].m}>
              <planeGeometry args={[0.025, 0.025]} />
            </mesh>
          ))}
          <Box size={[0.3, 0.01, 0.005]} position={[-0.15, 0, 0.007]} material={M.grey} />
        </group>
      ))}
    </group>
  )
}

function Hosting() {
  const cloud = useRef(null)
  useFrame((s) => { cloud.current.rotation.y = s.clock.elapsedTime * 0.25; cloud.current.position.y = 2.6 + Math.sin(s.clock.elapsedTime) * 0.05 })
  const cable = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.45, 1.8, 0.4), new THREE.Vector3(-0.9, 1.2, 0.7), new THREE.Vector3(-1.1, 0.05, 1.0), new THREE.Vector3(-1.8, 0.03, 1.4),
  ]), 40, 0.02, 8), [])
  return (
    <Station x={-5} z={-9.5}>
      <Rack x={-0.5} />
      <Rack x={0.45} />
      <mesh geometry={cable} material={M.indigo} />
      <mesh ref={cloud} position={[1.5, 2.6, 0.7]}>
        <icosahedronGeometry args={[0.42, 1]} />
        <meshBasicMaterial color={C.indigo} wireframe />
      </mesh>
      <Label position={[-0.9, 2.55, 0.05]} size={0.08} letterSpacing={0.1}>DEPLOY · DNS · BACKUPS</Label>
    </Station>
  )
}

function About() {
  const books = useMemo(() => {
    const colors = [C.ink, C.indigo, C.paper, C.lilac, C.grey, C.dark]
    const out = []
    for (let shelf = 0; shelf < 4; shelf++) {
      let x = -0.7
      let i = shelf * 5
      while (x < 0.65) {
        const w = 0.05 + ((i * 37) % 7) * 0.012, h = 0.26 + ((i * 13) % 5) * 0.03
        out.push({ x: x + w / 2, y: 0.42 + shelf * 0.45 + h / 2, w, h, m: mat(colors[i % colors.length]) })
        x += w + 0.01; i++
      }
    }
    return out
  }, [])
  return (
    <Station x={5} z={-9.5}>
      {/* portrait */}
      <group position={[-0.85, 1.85, 0.03]}>
        <Box size={[1.05, 1.3, 0.05]} material={M.indigo} />
        <Box size={[0.93, 1.18, 0.05]} position={[0, 0, 0.01]} material={M.ink} />
        <Label position={[-0.38, 0.45, 0.045]} size={0.55} color="#ffffff" letterSpacing={-0.06}>DO</Label>
        <Label position={[-0.38, -0.38, 0.045]} size={0.06} color="#ffffff">Dean Ogude</Label>
        <Label position={[-0.38, -0.46, 0.045]} size={0.045} color={C.lilac} bold={false}>Founder, Deao Studios</Label>
      </group>
      {/* bookshelf */}
      <group position={[0.95, 0, 0.2]}>
        <Box size={[1.5, 2.2, 0.04]} position={[0, 1.1, -0.16]} material={M.paper} />
        {[0, 1, 2, 3, 4].map((s) => <Box key={s} size={[1.5, 0.03, 0.34]} position={[0, 0.4 + s * 0.45, 0]} material={M.paper} />)}
        <Box size={[0.03, 2.2, 0.34]} position={[-0.75, 1.1, 0]} material={M.paper} />
        <Box size={[0.03, 2.2, 0.34]} position={[0.75, 1.1, 0]} material={M.paper} />
        {books.map((b, i) => <Box key={i} size={[b.w, b.h, 0.24]} position={[b.x, b.y, 0]} material={b.m} />)}
      </group>
      {/* armchair and lamp */}
      <group position={[-0.85, 0, 1.0]}>
        <Box size={[0.8, 0.4, 0.7]} position={[0, 0.25, 0]} material={M.lilac} />
        <Box size={[0.8, 0.6, 0.15]} position={[0, 0.6, -0.3]} material={M.lilac} />
        <Box size={[0.12, 0.3, 0.7]} position={[-0.4, 0.5, 0]} material={M.lilac} />
        <Box size={[0.12, 0.3, 0.7]} position={[0.4, 0.5, 0]} material={M.lilac} />
      </group>
      <group position={[-1.6, 0, 0.7]}>
        <mesh position={[0, 0.8, 0]} material={M.ink}><cylinderGeometry args={[0.015, 0.015, 1.6, 8]} /></mesh>
        <mesh position={[0, 1.65, 0]} material={M.glow}><coneGeometry args={[0.2, 0.25, 24, 1, true]} /></mesh>
      </group>
    </Station>
  )
}

const STEPS = [
  ['01', 'Brief', 'Goals, audience and what exists. You get a scope and a timeline.'],
  ['02', 'Identity', 'Logo, type, colour and voice, gathered into usable guidelines.'],
  ['03', 'Build', 'Designed in Figma, built in WordPress or custom code.'],
  ['04', 'Launch', 'Domain, deployment, backups, security and support.'],
]

// Desktop: one row with a gap down the middle for the walk to the back door.
// Phone: a two-by-two grid, still split down the middle.
function Process({ mobile }) {
  const group = useRef(null)
  useFrame((s) => {
    group.current.children.forEach((c, i) => { c.rotation.y = Math.sin(s.clock.elapsedTime * 0.6 + i) * 0.04 })
  })
  const place = (i) => mobile
    ? [i % 2 === 0 ? -0.75 : 0.75, i < 2 ? 1.42 : 0, 0]
    : [[-2.15, -1.1, 1.1, 2.15][i], 0, 0]
  return (
    <group ref={group} position={[0, 0, -12.2]}>
      {STEPS.map(([n, t, d], i) => {
        const last = i === 3
        const [x, lift] = place(i)
        return (
          <group key={n} position={[x, lift, 0]}>
            {lift === 0 && <Box size={[0.03, 0.6, 0.03]} position={[0, 0.3, 0]} material={M.ink} />}
            {lift === 0 && <Box size={[0.4, 0.02, 0.3]} position={[0, 0.01, 0]} material={M.ink} />}
            <Box size={[0.95, 1.25, 0.04]} position={[0, 1.22, 0]} material={last ? M.indigo : M.paper} />
            <Label position={[-0.4, 1.76, 0.03]} size={0.16} color={last ? '#ffffff' : C.indigo}>{n}</Label>
            <Label position={[-0.4, 1.0, 0.03]} size={0.12} color={last ? '#ffffff' : C.ink}>{t}</Label>
            <Label position={[-0.4, 0.84, 0.03]} size={0.045} maxWidth={0.8} lineHeight={1.35} color={last ? '#e9e2ff' : '#55535f'} bold={false}>{d}</Label>
          </group>
        )
      })}
    </group>
  )
}

function BackDoor() {
  const glow = useRef(null)
  useFrame((s) => { glow.current.intensity = 6 + Math.sin(s.clock.elapsedTime * 1.2) * 1.2 })
  return (
    <group position={[0, 0, -16]}>
      <mesh position={[0, 1.5, -0.4]} material={M.backlight}><planeGeometry args={[6, 5]} /></mesh>
      <Box size={[0.08, 3, 0.3]} position={[-1.5, 1.5, 0]} material={M.ink} />
      <Box size={[0.08, 3, 0.3]} position={[1.5, 1.5, 0]} material={M.ink} />
      <Box size={[3.08, 0.08, 0.3]} position={[0, 3, 0]} material={M.ink} />
      <Box size={[0.04, 3, 0.1]} position={[0, 1.5, 0]} material={M.ink} />
      <pointLight ref={glow} position={[0, 2, 0.8]} color={C.indigo} distance={9} decay={1.6} />
    </group>
  )
}

/* ---------- camera ---------- */

const V = (a) => new THREE.Vector3(...a)
const ease = (t) => { const k = THREE.MathUtils.clamp((t - 0.12) / 0.76, 0, 1); return k * k * k * (k * (k * 6 - 15) + 10) }

function yawPitch(pos, look) {
  const d = look.clone().sub(pos)
  return [Math.atan2(d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))]
}

function CameraRig({ progress, mobile }) {
  const { camera, pointer } = useThree()
  const stops = useMemo(() => STOPS.map((s) => {
    const pos = V(s.pos), look = V(s.look)
    if (mobile) {
      // A tall, narrow screen sees less across, so step back from walls and rows.
      if (s.id === 'outside') { pos.set(0, 1.6, 11.5); look.set(0, 2.9, 0) }
      if (s.wall) pos.x = 0
      if (s.id === 'process') pos.z = -6.9
      if (s.id === 'contact') pos.z = -13.9
      if (s.id === 'door') pos.z = 5
      if (s.id !== 'outside') look.y -= 0.35
    }
    const [yaw, pitch] = yawPitch(pos, look)
    return { p: s.p, pos, yaw, pitch }
  }), [mobile])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const sway = useRef({ x: 0, y: 0 })

  useFrame((_, dt) => {
    const p = THREE.MathUtils.clamp(progress.get(), 0, 1)
    let i = 0
    while (i < stops.length - 2 && p > stops[i + 1].p) i++
    const a = stops[i], b = stops[i + 1]
    const t = ease((p - a.p) / (b.p - a.p))
    tmp.lerpVectors(a.pos, b.pos, t)
    camera.position.copy(tmp)
    const yaw = THREE.MathUtils.lerp(a.yaw, b.yaw, t)
    const pitch = THREE.MathUtils.lerp(a.pitch, b.pitch, t)
    // A little look-around with the pointer, so the room feels inhabited rather than played back.
    sway.current.x = THREE.MathUtils.damp(sway.current.x, mobile ? 0 : pointer.x * 0.06, 3, dt)
    sway.current.y = THREE.MathUtils.damp(sway.current.y, mobile ? 0 : pointer.y * 0.04, 3, dt)
    camera.rotation.set(pitch + sway.current.y, -(yaw + sway.current.x), 0, 'YXZ')
  })
  return null
}

export default function House({ progress, mobile }) {
  return (
    <Canvas
      className="house"
      dpr={[1, 1.75]}
      camera={{ fov: mobile ? 62 : 48, near: 0.05, far: 80, position: [0, 1.7, 10] }}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      eventSource={document.getElementById('root')}
      eventPrefix="client"
    >
      <color attach="background" args={[C.bg]} />
      <fog attach="fog" args={[C.bg, 18, 48]} />
      <hemisphereLight args={['#ffffff', '#bdb6cf', 0.9]} />
      <ambientLight intensity={0.2} />
      <directionalLight position={[6, 12, 10]} intensity={1.3} />
      {[-3, -7.5, -11.5].map((z) => <pointLight key={z} position={[0, 3.5, z]} intensity={4} distance={8} decay={1.5} color="#fff3e4" />)}
      <Environment resolution={128}>
        <Lightformer form="rect" intensity={2} position={[0, 5, 5]} scale={[10, 5, 1]} />
        <Lightformer form="rect" intensity={1} color={C.lilac} position={[-5, 2, -5]} rotation-y={Math.PI / 2} scale={[10, 2, 1]} />
      </Environment>
      <Outside progress={progress} />
      <Room />
      <BrandWall />
      <DeskStation />
      <Hosting />
      <About />
      <Process mobile={mobile} />
      <BackDoor />
      <CameraRig progress={progress} mobile={mobile} />
    </Canvas>
  )
}
