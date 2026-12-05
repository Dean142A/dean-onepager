import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { RoundedBox, Sky, Text } from '@react-three/drei'
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import fontUrl from '@fontsource/inter-tight/files/inter-tight-latin-600-normal.woff?url'
import fontRegular from '@fontsource/inter-tight/files/inter-tight-latin-400-normal.woff?url'
import { STOPS, INDIGO } from './stops.js'
import { cladding, grass, pavers, plaster, rug, woodFloor } from './textures.js'

const SUN = new THREE.Vector3(12, 18, 10)

const C = { ink: '#1a1a1e', paper: '#f1efea', indigo: INDIGO, lilac: '#c9b8ff', grey: '#8f8d99' }

/* ---------- materials ---------- */

const std = (o) => new THREE.MeshStandardMaterial(o)
const phys = (o) => new THREE.MeshPhysicalMaterial(o)
const glow = (hex, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(hex).multiplyScalar(k), toneMapped: false })

function makeMaterials() {
  const wood = woodFloor([5, 8])
  const wall = plaster([4, 1.6])
  const render = plaster([5, 2], [244, 242, 238])
  const lawn = grass([30, 30])
  const leafBump = lawn.map.clone(); leafBump.repeat.set(2, 2)
  const path = pavers([1, 5])
  const weave = rug()
  const clad = cladding([2, 1])
  return {
    floor: std({ map: wood.map, roughnessMap: wood.roughnessMap, bumpMap: wood.bumpMap, bumpScale: 1.2, roughness: 1 }),
    wall: std({ map: wall.map, bumpMap: wall.bumpMap, bumpScale: 0.12, roughness: 0.92 }),
    render: std({ map: render.map, bumpMap: render.bumpMap, bumpScale: 0.6, roughness: 0.95 }),
    lawn: std({ map: lawn.map, roughness: 1 }),
    path: std({ map: path.map, bumpMap: path.bumpMap, bumpScale: 2, roughness: 0.85 }),
    rug: std({ map: weave.map, bumpMap: weave.bumpMap, bumpScale: 1.5, roughness: 1 }),
    clad: std({ map: clad.map, bumpMap: clad.bumpMap, bumpScale: 1.5, roughness: 0.8 }),
    concrete: std({ color: '#b9b5ae', roughness: 0.9 }),
    ink: std({ color: C.ink, roughness: 0.55 }),
    paper: phys({ color: C.paper, roughness: 0.38, clearcoat: 0.3, clearcoatRoughness: 0.4 }),
    lacquer: phys({ color: C.indigo, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }),
    indigoMatte: std({ color: C.indigo, roughness: 0.6 }),
    lilac: std({ color: C.lilac, roughness: 0.7 }),
    fabric: phys({ color: '#b9a9f0', roughness: 0.95, sheen: 1, sheenRoughness: 0.6, sheenColor: new THREE.Color('#ffffff') }),
    steel: std({ color: '#cfcfd4', metalness: 1, roughness: 0.28 }),
    darkSteel: std({ color: '#2a2a2f', metalness: 0.85, roughness: 0.38 }),
    rack: std({ color: '#16161a', metalness: 0.6, roughness: 0.45 }),
    glass: phys({ color: '#9fb0c4', metalness: 0.1, roughness: 0.04, transparent: true, opacity: 0.22, envMapIntensity: 2, depthWrite: false }),
    darkGlass: phys({ color: '#141922', metalness: 0.9, roughness: 0.06, envMapIntensity: 1.6 }),
    leaf: std({ color: '#47623a', roughness: 0.85, bumpMap: leafBump, bumpScale: 3 }),
    leaves: ['#41603a', '#4f6e3e', '#3a5533', '#5a7744'].map((c) => std({ color: c, roughness: 0.85, bumpMap: leafBump, bumpScale: 4 })),
    bark: std({ color: '#5b4636', roughness: 1 }),
    soil: std({ color: '#3a2e25', roughness: 1 }),
    ceramic: phys({ color: '#efece6', roughness: 0.2, clearcoat: 0.8 }),
    mug: phys({ color: C.indigo, roughness: 0.2, clearcoat: 1 }),
    screen: new THREE.MeshBasicMaterial({ color: '#e9e7f2', toneMapped: false }),
    lamp: glow('#fff1dc', 3.2),
    downlight: glow('#ffffff', 4),
    backlight: glow(C.indigo, 1.05),
  }
}

/* ---------- helpers ---------- */

function rng(seed) { let s = seed; return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 } }

function Box({ size, position, material, rotation, round = 0, shadow = true }) {
  if (round) return <RoundedBox args={size} radius={round} smoothness={3} position={position} rotation={rotation} material={material} castShadow={shadow} receiveShadow />
  return <mesh position={position} rotation={rotation} material={material} castShadow={shadow} receiveShadow><boxGeometry args={size} /></mesh>
}

// Lumpy organic blobs for foliage. Displacement depends only on position, so shared edges stay closed.
function blob(seed, amp = 0.2) {
  // Merge the icosahedron's duplicated vertices first, so normals smooth across faces.
  const g = mergeVertices(new THREE.IcosahedronGeometry(1, 4).deleteAttribute('normal').deleteAttribute('uv'))
  const p = g.attributes.position, v = new THREE.Vector3(), r = rng(seed)
  const ph = [r() * 6, r() * 6, r() * 6, r() * 6]
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const n = Math.sin(v.x * 3 + ph[0]) * Math.sin(v.y * 3.4 + ph[1]) * Math.sin(v.z * 2.8 + ph[2]) + 0.35 * Math.sin(v.x * 9 + v.y * 7 + ph[3])
    v.multiplyScalar(1 + n * amp)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  return g
}

function Label({ children, size = 0.1, color = C.ink, bold = true, ...props }) {
  return <Text font={bold ? fontUrl : fontRegular} fontSize={size} color={color} anchorX="left" anchorY="top" letterSpacing={-0.02} {...props}>{children}</Text>
}

/* ---------- lighting ---------- */

function Lighting({ mobile }) {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pm = new THREE.PMREMGenerator(gl)
    const env = pm.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.75
    return () => { env.dispose(); pm.dispose() }
  }, [gl, scene])
  const sun = useRef(null)
  useEffect(() => { sun.current.target.position.set(0, 0, -6); sun.current.target.updateMatrixWorld() }, [])
  const size = mobile ? 1024 : 2048
  return (
    <>
      <Sky distance={400} sunPosition={SUN.toArray()} turbidity={5} rayleigh={1.1} mieCoefficient={0.004} mieDirectionalG={0.86} />
      <directionalLight ref={sun} position={SUN.toArray()} intensity={3.4} color="#fff3df" castShadow
        shadow-mapSize={[size, size]} shadow-bias={-0.0004} shadow-normalBias={0.03}
        shadow-camera-left={-17} shadow-camera-right={17} shadow-camera-top={17} shadow-camera-bottom={-17} shadow-camera-near={1} shadow-camera-far={70} />
      <hemisphereLight args={['#dfe8ff', '#8a7f70', 0.35]} />
      {[-3, -7.5, -11.5].map((z) => <pointLight key={z} position={[0, 3.6, z]} intensity={2.2} distance={7} decay={1.6} color="#ffe9cf" />)}
    </>
  )
}

/* ---------- outside ---------- */

function Door({ progress, M }) {
  const hinge = useRef(null)
  useFrame(() => { hinge.current.rotation.y = THREE.MathUtils.smoothstep(progress.get(), 0.055, 0.17) * 1.9 })
  return (
    <group ref={hinge} position={[-0.6, 0, 0.02]}>
      <Box size={[1.2, 2.3, 0.07]} position={[0.6, 1.15, 0]} material={M.lacquer} round={0.012} />
      {[0.68, 1.62].map((y) => <Box key={y} size={[0.92, 0.008, 0.074]} position={[0.6, y, 0]} material={M.ink} shadow={false} />)}
      <Box size={[0.03, 0.9, 0.03]} position={[1.04, 1.15, 0.09]} material={M.steel} round={0.012} />
      {[0.8, 1.5].map((y) => <Box key={y} size={[0.02, 0.02, 0.06]} position={[1.04, y, 0.06]} material={M.steel} />)}
    </group>
  )
}

const BUSH = [blob(1), blob(2), blob(3), blob(4)]

// A shrub is a loose cluster of leafy clumps in slightly different greens.
function Bush({ position, scale = 1, seed = 0, M }) {
  const clumps = useMemo(() => {
    const r = rng(seed + 17)
    return Array.from({ length: 7 }, (_, i) => ({
      g: BUSH[(seed + i) % 4], m: M.leaves[i % M.leaves.length],
      p: [(r() - 0.5) * 0.55, 0.3 + r() * 0.4, (r() - 0.5) * 0.5], s: 0.2 + r() * 0.16,
    }))
  }, [seed, M])
  return (
    <group position={position} scale={scale}>
      {clumps.map((c, i) => <mesh key={i} geometry={c.g} material={c.m} castShadow receiveShadow scale={c.s} position={c.p} />)}
    </group>
  )
}

function Tree({ position, M }) {
  return (
    <group position={position}>
      <mesh position={[0, 1.6, 0]} material={M.bark} castShadow><cylinderGeometry args={[0.09, 0.16, 3.2, 10]} /></mesh>
      <mesh position={[0.3, 2.6, 0.2]} rotation-z={-0.5} material={M.bark} castShadow><cylinderGeometry args={[0.04, 0.07, 1.4, 8]} /></mesh>
      {[[0, 3.6, 0, 1.4], [0.9, 3.1, 0.3, 0.95], [-0.8, 3.2, -0.2, 1.0], [0.2, 4.4, -0.3, 0.9]].map(([x, y, z, s], i) => (
        <mesh key={i} geometry={BUSH[i]} material={M.leaf} position={[x, y, z]} scale={s} castShadow receiveShadow />
      ))}
    </group>
  )
}

function Outside({ progress, M }) {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, -0.02, 0]} material={M.lawn} receiveShadow><planeGeometry args={[120, 120]} /></mesh>
      <Box size={[1.8, 0.04, 9]} position={[0, 0.0, 5.1]} material={M.path} />
      <Box size={[2.4, 0.16, 0.8]} position={[0, 0.08, 0.55]} material={M.concrete} />

      {/* facade: white render wings, a charcoal timber portal around the door */}
      <Box size={[6.4, 5, 0.3]} position={[-3.8, 2.5, 0]} material={M.render} />
      <Box size={[6.4, 5, 0.3]} position={[3.8, 2.5, 0]} material={M.render} />
      <Box size={[1.2, 2.7, 0.3]} position={[0, 3.65, 0]} material={M.render} />
      <Box size={[0.96, 3.4, 0.06]} position={[-1.12, 1.7, 0.18]} material={M.clad} />
      <Box size={[0.96, 3.4, 0.06]} position={[1.12, 1.7, 0.18]} material={M.clad} />
      <Box size={[1.28, 1.0, 0.06]} position={[0, 2.9, 0.18]} material={M.clad} />
      <Box size={[3.8, 0.14, 1.5]} position={[0, 3.47, 0.75]} material={M.concrete} />
      <Box size={[15, 0.4, 0.5]} position={[0, 5.2, 0]} material={M.concrete} />
      <Box size={[14.8, 0.3, 0.36]} position={[0, 0.15, 0]} material={M.concrete} />
      {/* door frame */}
      <Box size={[0.06, 2.36, 0.34]} position={[-0.63, 1.18, 0]} material={M.darkSteel} />
      <Box size={[0.06, 2.36, 0.34]} position={[0.63, 1.18, 0]} material={M.darkSteel} />
      <Box size={[1.32, 0.06, 0.34]} position={[0, 2.33, 0]} material={M.darkSteel} />
      <Door progress={progress} M={M} />

      <Label position={[-0.6, 3.25, 0.22]} size={0.12} color="#e9e6ee" letterSpacing={0.22}>DEAO STUDIOS</Label>
      {[-1.12, 1.12].map((x) => (
        <group key={x} position={[x, 2.2, 0.24]}>
          <Box size={[0.1, 0.26, 0.08]} material={M.darkSteel} />
          <mesh position={[0, -0.14, 0]} material={M.lamp}><boxGeometry args={[0.08, 0.02, 0.06]} /></mesh>
        </group>
      ))}

      {/* glazing on the right wing reflects the sky */}
      <group position={[4.3, 2.3, 0.17]}>
        <Box size={[3.2, 3.4, 0.05]} material={M.darkSteel} />
        <Box size={[3.08, 3.28, 0.06]} material={M.darkGlass} />
        <Box size={[0.04, 3.28, 0.07]} material={M.darkSteel} />
      </group>

      {/* planting */}
      {[-1.75, 1.75].map((x, i) => (
        <group key={x} position={[x, 0, 0.9]}>
          <mesh position={[0, 0.32, 0]} material={M.ink} castShadow receiveShadow><cylinderGeometry args={[0.3, 0.24, 0.64, 32]} /></mesh>
          <mesh position={[0, 0.63, 0]} material={M.soil}><cylinderGeometry args={[0.27, 0.27, 0.02, 32]} /></mesh>
          <Bush position={[0, 0.55, 0]} scale={0.9} seed={i} M={M} />
        </group>
      ))}
      {[-6, -4.6, 3.4, 4.8, 6.2].map((x, i) => <Bush key={x} position={[x, 0, 0.75]} scale={[1.2, 0.9, 0.9][i % 3]} seed={i + 2} M={M} />)}
      <Tree position={[9.5, 0, 3.5]} M={M} />
      <Tree position={[-11, 0, 1.5]} M={M} />
    </group>
  )
}

/* ---------- inside ---------- */

const SKYLIGHTS = [-3, -7.5, -11.5]

function Room({ M }) {
  // Ceiling slabs leave three 1.2 x 2.4 m skylights down the middle.
  const centre = [[-0.9, 1.8], [-5.25, 2.1], [-9.5, 1.6], [-14.35, 3.3]]
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.002, -8]} material={M.floor} receiveShadow><planeGeometry args={[10, 16]} /></mesh>
      <Box size={[0.2, 4.3, 16.2]} position={[-5.1, 2.15, -8]} material={M.wall} />
      <Box size={[0.2, 4.3, 16.2]} position={[5.1, 2.15, -8]} material={M.wall} />
      <Box size={[4.4, 0.2, 16]} position={[-2.8, 4.1, -8]} material={M.wall} />
      <Box size={[4.4, 0.2, 16]} position={[2.8, 4.1, -8]} material={M.wall} />
      {centre.map(([z, len]) => <Box key={z} size={[1.2, 0.2, len]} position={[0, 4.1, z]} material={M.wall} />)}
      {SKYLIGHTS.map((z) => (
        <group key={z} position={[0, 4.2, z]}>
          <mesh rotation-x={-Math.PI / 2} material={M.glass}><planeGeometry args={[1.2, 2.4]} /></mesh>
          {[-0.6, 0.6].map((x) => <Box key={x} size={[0.04, 0.22, 2.4]} position={[x, -0.1, 0]} material={M.darkSteel} />)}
        </group>
      ))}
      {/* recessed downlights */}
      {[-2.8, 2.8].flatMap((x) => [-2, -5, -8, -11, -14].map((z) => (
        <mesh key={`${x}${z}`} position={[x, 3.995, z]} rotation-x={Math.PI / 2} material={M.downlight}><circleGeometry args={[0.07, 24]} /></mesh>
      )))}
      {/* back wall around a wide glazed opening */}
      <Box size={[3.5, 4.2, 0.2]} position={[-3.25, 2.1, -16]} material={M.wall} />
      <Box size={[3.5, 4.2, 0.2]} position={[3.25, 2.1, -16]} material={M.wall} />
      <Box size={[3, 1.1, 0.2]} position={[0, 3.55, -16]} material={M.wall} />
      {/* skirting */}
      <Box size={[0.02, 0.1, 16]} position={[-4.99, 0.05, -8]} material={M.paper} />
      <Box size={[0.02, 0.1, 16]} position={[4.99, 0.05, -8]} material={M.paper} />
      {/* rug */}
      <mesh rotation-x={-Math.PI / 2} position={[0, 0.008, -7]} material={M.rug} receiveShadow><planeGeometry args={[3, 5.4]} /></mesh>
    </group>
  )
}

function Station({ x, z, children }) {
  return <group position={[x, 0, z]} rotation-y={x < 0 ? Math.PI / 2 : -Math.PI / 2}>{children}</group>
}

function BrandWall({ M }) {
  const mark = useRef(null)
  useFrame((s) => { mark.current.rotation.y = s.clock.elapsedTime * 0.5 })
  const swatch = useMemo(() => [C.indigo, C.ink, C.lilac, '#ecebf1'].map((c) => std({ color: c, roughness: 0.5 })), [])
  return (
    <Station x={-5} z={-4.5}>
      <Box size={[2.72, 1.82, 0.04]} position={[0, 1.8, 0.03]} material={M.ink} round={0.008} />
      <Box size={[2.62, 1.72, 0.04]} position={[0, 1.8, 0.05]} material={M.paper} />
      <Label position={[-1.18, 2.52, 0.075]} size={0.95} color={C.indigo} letterSpacing={-0.06}>D</Label>
      <Label position={[-0.45, 2.5, 0.075]} size={0.38} letterSpacing={-0.04}>Aa</Label>
      <Label position={[-0.45, 2.04, 0.075]} size={0.06} color={C.grey} bold={false}>Inter Tight · 400 / 600</Label>
      {swatch.map((m, i) => <Box key={i} size={[0.24, 0.24, 0.01]} position={[0.47 + i * 0.3, 2.3, 0.075]} material={m} />)}
      <Label position={[0.35, 2.1, 0.075]} size={0.05} color={C.grey} bold={false}>#6F00FF   #1A1A1E   #C9B8FF</Label>
      {[0, 1, 2].map((i) => <Box key={i} size={[1.1 - i * 0.25, 0.025, 0.01]} position={[-0.6 - i * 0.12, 1.3 - i * 0.09, 0.075]} material={M.lilac} />)}
      <Label position={[0.23, 1.45, 0.075]} size={0.11}>Brand guidelines</Label>
      <Label position={[0.23, 1.28, 0.075]} size={0.055} color={C.grey} bold={false}>Logo · type · colour · voice</Label>
      <Box size={[0.5, 0.9, 0.5]} position={[1.75, 0.45, 0.9]} material={M.paper} round={0.01} />
      <mesh ref={mark} position={[1.75, 1.2, 0.9]} material={M.lacquer} castShadow>
        <torusKnotGeometry args={[0.14, 0.05, 160, 24]} />
      </mesh>
    </Station>
  )
}

function DeskStation({ M }) {
  const cards = useRef(null)
  const caret = useRef(null)
  useFrame((s) => {
    const t = s.clock.elapsedTime
    cards.current.children.forEach((c, i) => { c.position.y = -0.15 + Math.sin(t * 1.4 + i) * 0.012 })
    caret.current.visible = Math.floor(t * 2) % 2 === 0
  })
  const ui = useMemo(() => ({
    bar: new THREE.MeshBasicMaterial({ color: '#1a1a1e', toneMapped: false }),
    a: new THREE.MeshBasicMaterial({ color: '#c9b8ff', toneMapped: false }),
    b: new THREE.MeshBasicMaterial({ color: C.indigo, toneMapped: false }),
  }), [])
  return (
    <Station x={5} z={-4.5}>
      <Box size={[2.3, 0.05, 0.9]} position={[0, 0.75, 0.5]} material={M.paper} round={0.012} />
      {[[-1.05, 0.15], [1.05, 0.15], [-1.05, 0.85], [1.05, 0.85]].map(([x, z]) => <Box key={`${x}${z}`} size={[0.04, 0.73, 0.04]} position={[x, 0.365, z]} material={M.darkSteel} />)}
      <Box size={[0.06, 0.32, 0.06]} position={[0, 0.93, 0.28]} material={M.steel} round={0.01} />
      <Box size={[0.34, 0.015, 0.2]} position={[0, 0.785, 0.3]} material={M.steel} round={0.006} />
      <group position={[0, 1.42, 0.3]}>
        <Box size={[1.45, 0.88, 0.035]} material={M.ink} round={0.012} />
        <mesh position={[0, 0, 0.019]} material={M.screen}><planeGeometry args={[1.37, 0.8]} /></mesh>
        <group position={[0, 0, 0.021]}>
          <mesh position={[0, 0.365, 0]} material={ui.bar}><planeGeometry args={[1.37, 0.07]} /></mesh>
          <Label position={[-0.62, 0.385, 0.002]} size={0.035} color="#ffffff">Deao</Label>
          <Label position={[-0.62, 0.27, 0.002]} size={0.1} letterSpacing={-0.04}>Launch online,</Label>
          <Label position={[-0.62, 0.165, 0.002]} size={0.1} color={C.indigo} letterSpacing={-0.04}>without the handoffs.</Label>
          <mesh ref={caret} position={[0.5, 0.115, 0.002]} material={ui.b}><planeGeometry args={[0.012, 0.09]} /></mesh>
          <group ref={cards}>
            {[-0.45, 0, 0.45].map((x, i) => <mesh key={x} position={[x, -0.15, 0]} material={i === 1 ? ui.b : ui.a}><planeGeometry args={[0.4, 0.3]} /></mesh>)}
          </group>
        </group>
      </group>
      <Box size={[0.62, 0.018, 0.2]} position={[0, 0.784, 0.72]} material={M.steel} round={0.006} />
      <mesh position={[0.65, 0.835, 0.65]} material={M.mug} castShadow><cylinderGeometry args={[0.045, 0.042, 0.11, 32]} /></mesh>
      <mesh position={[-0.85, 0.86, 0.35]} material={M.ceramic} castShadow><cylinderGeometry args={[0.09, 0.07, 0.17, 32]} /></mesh>
      <Bush position={[-0.85, 0.82, 0.35]} scale={0.32} seed={3} M={M} />
      {/* task chair */}
      <Box size={[0.52, 0.07, 0.48]} position={[0, 0.48, 1.25]} material={M.ink} round={0.03} />
      <Box size={[0.5, 0.55, 0.06]} position={[0, 0.82, 1.5]} material={M.ink} round={0.03} />
      <Box size={[0.04, 0.42, 0.04]} position={[0, 0.24, 1.25]} material={M.steel} />
      <Box size={[0.5, 0.03, 0.5]} position={[0, 0.03, 1.25]} rotation={[0, Math.PI / 4, 0]} material={M.darkSteel} />
      {/* framed wireframes */}
      <group position={[0, 2.3, 0.02]}>
        {[-0.75, 0, 0.75].map((x) => (
          <group key={x} position={[x, 0, 0]}>
            <Box size={[0.6, 0.42, 0.025]} material={M.ink} round={0.004} />
            <Box size={[0.54, 0.36, 0.02]} position={[0, 0, 0.008]} material={M.paper} />
            <Box size={[0.4, 0.02, 0.005]} position={[0, 0.1, 0.02]} material={M.lilac} shadow={false} />
            <Box size={[0.25, 0.12, 0.005]} position={[-0.07, -0.05, 0.02]} material={M.lilac} shadow={false} />
          </group>
        ))}
      </group>
    </Station>
  )
}

function Rack({ x, M }) {
  const leds = useMemo(() => Array.from({ length: 24 }, (_, i) => ({
    m: new THREE.MeshBasicMaterial({ toneMapped: false }), rate: 1.5 + ((i * 7) % 5), phase: i * 1.7, on: new THREE.Color(i % 3 === 0 ? C.indigo : '#7dffad').multiplyScalar(2.2),
  })), [])
  const off = useMemo(() => new THREE.Color('#202027'), [])
  useFrame((s) => { const t = s.clock.elapsedTime; leds.forEach((l) => l.m.color.copy(Math.sin(t * l.rate + l.phase) > 0.2 ? l.on : off)) })
  return (
    <group position={[x, 0, 0.45]}>
      <Box size={[0.85, 2.1, 0.8]} position={[0, 1.05, 0]} material={M.rack} round={0.015} />
      {Array.from({ length: 8 }, (_, r) => (
        <group key={r} position={[0, 0.35 + r * 0.22, 0.401]}>
          <Box size={[0.75, 0.17, 0.012]} material={M.darkSteel} round={0.004} />
          {[0, 1, 2].map((k) => <mesh key={k} position={[0.25 + k * 0.05, 0, 0.008]} material={leds[r * 3 + k].m}><circleGeometry args={[0.011, 12]} /></mesh>)}
          {Array.from({ length: 10 }, (_, k) => <Box key={k} size={[0.012, 0.11, 0.004]} position={[-0.32 + k * 0.035, 0, 0.008]} material={M.ink} shadow={false} />)}
        </group>
      ))}
    </group>
  )
}

function Hosting({ M }) {
  const cloud = useRef(null)
  useFrame((s) => { cloud.current.rotation.y = s.clock.elapsedTime * 0.25; cloud.current.position.y = 2.6 + Math.sin(s.clock.elapsedTime) * 0.05 })
  const cable = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.45, 1.8, 0.4), new THREE.Vector3(-0.9, 1.2, 0.7), new THREE.Vector3(-1.1, 0.03, 1.0), new THREE.Vector3(-1.8, 0.02, 1.4),
  ]), 60, 0.018, 10), [])
  const wire = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(C.indigo).multiplyScalar(1.8), wireframe: true, toneMapped: false }), [])
  return (
    <Station x={-5} z={-9.5}>
      <Rack x={-0.5} M={M} />
      <Rack x={0.45} M={M} />
      <mesh geometry={cable} material={M.mug} castShadow />
      <mesh ref={cloud} position={[1.5, 2.6, 0.7]} material={wire}><icosahedronGeometry args={[0.42, 1]} /></mesh>
      <Label position={[-0.9, 2.55, 0.05]} size={0.08} letterSpacing={0.1}>DEPLOY · DNS · BACKUPS</Label>
    </Station>
  )
}

function About({ M }) {
  const books = useMemo(() => {
    const colors = [C.ink, C.indigo, '#e9e4da', C.lilac, '#8f8d99', '#3a3a44', '#b9a27f']
    const mats = colors.map((c) => std({ color: c, roughness: 0.75 }))
    const out = []
    for (let shelf = 0; shelf < 4; shelf++) {
      let x = -0.7, i = shelf * 5
      while (x < 0.62) {
        const w = 0.04 + ((i * 37) % 7) * 0.011, h = 0.24 + ((i * 13) % 5) * 0.03
        const tilt = (i * 11) % 9 === 0 ? 0.12 : 0
        out.push({ x: x + w / 2, y: 0.42 + shelf * 0.45 + h / 2, w, h, tilt, m: mats[i % mats.length] })
        x += w + 0.006 + tilt * 0.3; i++
      }
    }
    return out
  }, [])
  return (
    <Station x={5} z={-9.5}>
      <group position={[-0.85, 1.85, 0.03]}>
        <Box size={[1.05, 1.3, 0.05]} material={M.lacquer} round={0.008} />
        <Box size={[0.93, 1.18, 0.05]} position={[0, 0, 0.01]} material={M.ink} />
        <Label position={[-0.38, 0.45, 0.04]} size={0.55} color="#ffffff" letterSpacing={-0.06}>DO</Label>
        <Label position={[-0.38, -0.38, 0.04]} size={0.06} color="#ffffff">Dean Ogude</Label>
        <Label position={[-0.38, -0.46, 0.04]} size={0.045} color={C.lilac} bold={false}>Founder, Deao Studios</Label>
      </group>
      <group position={[0.95, 0, 0.2]}>
        <Box size={[1.5, 2.2, 0.03]} position={[0, 1.1, -0.16]} material={M.paper} />
        {[0, 1, 2, 3, 4].map((s) => <Box key={s} size={[1.5, 0.03, 0.34]} position={[0, 0.4 + s * 0.45, 0]} material={M.paper} />)}
        {[-0.75, 0.75].map((x) => <Box key={x} size={[0.03, 2.2, 0.34]} position={[x, 1.1, 0]} material={M.paper} />)}
        {books.map((b, i) => <Box key={i} size={[b.w, b.h, 0.22]} position={[b.x, b.y, 0]} rotation={[0, 0, b.tilt]} material={b.m} />)}
      </group>
      <group position={[-0.85, 0, 1.0]}>
        <Box size={[0.82, 0.38, 0.72]} position={[0, 0.27, 0]} material={M.fabric} round={0.08} />
        <Box size={[0.82, 0.62, 0.18]} position={[0, 0.62, -0.3]} material={M.fabric} round={0.08} />
        {[-0.41, 0.41].map((x) => <Box key={x} size={[0.14, 0.32, 0.72]} position={[x, 0.5, 0]} material={M.fabric} round={0.06} />)}
        {[[-0.33, -0.28], [0.33, -0.28], [-0.33, 0.28], [0.33, 0.28]].map(([x, z]) => <Box key={`${x}${z}`} size={[0.04, 0.08, 0.04]} position={[x, 0.04, z]} material={M.bark} />)}
      </group>
      <group position={[-1.65, 0, 0.7]}>
        <mesh position={[0, 0.8, 0]} material={M.darkSteel} castShadow><cylinderGeometry args={[0.012, 0.012, 1.6, 12]} /></mesh>
        <mesh position={[0, 0.02, 0]} material={M.darkSteel} castShadow><cylinderGeometry args={[0.14, 0.14, 0.03, 32]} /></mesh>
        <mesh position={[0, 1.65, 0]} material={M.paper} castShadow><cylinderGeometry args={[0.12, 0.2, 0.24, 32, 1, true]} /></mesh>
        <mesh position={[0, 1.56, 0]} rotation-x={Math.PI / 2} material={M.lamp}><circleGeometry args={[0.18, 32]} /></mesh>
        <pointLight position={[0, 1.4, 0]} intensity={1.4} distance={3} decay={2} color="#ffd9a8" />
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
function Process({ mobile, M }) {
  const group = useRef(null)
  useFrame((s) => { group.current.children.forEach((c, i) => { c.rotation.y = Math.sin(s.clock.elapsedTime * 0.6 + i) * 0.04 }) })
  const place = (i) => (mobile ? [i % 2 === 0 ? -0.75 : 0.75, i < 2 ? 1.42 : 0] : [[-2.15, -1.1, 1.1, 2.15][i], 0])
  return (
    <group ref={group} position={[0, 0, -12.2]}>
      {STEPS.map(([n, t, d], i) => {
        const last = i === 3
        const [x, lift] = place(i)
        return (
          <group key={n} position={[x, lift, 0]}>
            {lift === 0 && <Box size={[0.025, 0.6, 0.025]} position={[0, 0.3, 0]} material={M.darkSteel} />}
            {lift === 0 && <Box size={[0.4, 0.02, 0.3]} position={[0, 0.01, 0]} material={M.darkSteel} round={0.008} />}
            <Box size={[0.95, 1.25, 0.035]} position={[0, 1.22, 0]} material={last ? M.lacquer : M.paper} round={0.01} />
            <Label position={[-0.4, 1.76, 0.022]} size={0.16} color={last ? '#ffffff' : C.indigo}>{n}</Label>
            <Label position={[-0.4, 1.0, 0.022]} size={0.12} color={last ? '#ffffff' : C.ink}>{t}</Label>
            <Label position={[-0.4, 0.84, 0.022]} size={0.045} maxWidth={0.8} lineHeight={1.35} color={last ? '#e9e2ff' : '#55535f'} bold={false}>{d}</Label>
          </group>
        )
      })}
    </group>
  )
}

function BackDoor({ M }) {
  const glowLight = useRef(null)
  useFrame((s) => { glowLight.current.intensity = 5 + Math.sin(s.clock.elapsedTime * 1.2) * 1 })
  return (
    <group position={[0, 0, -16]}>
      <mesh position={[0, 1.5, -0.6]} material={M.backlight}><planeGeometry args={[6, 5]} /></mesh>
      <mesh position={[0, 1.5, 0.02]} material={M.glass}><planeGeometry args={[3, 3]} /></mesh>
      <Box size={[0.07, 3, 0.26]} position={[-1.5, 1.5, 0]} material={M.darkSteel} />
      <Box size={[0.07, 3, 0.26]} position={[1.5, 1.5, 0]} material={M.darkSteel} />
      <Box size={[3.07, 0.07, 0.26]} position={[0, 3, 0]} material={M.darkSteel} />
      <Box size={[0.035, 3, 0.1]} position={[0, 1.5, 0]} material={M.darkSteel} />
      <pointLight ref={glowLight} position={[0, 2, 0.8]} color={C.indigo} distance={9} decay={1.6} />
    </group>
  )
}

/* ---------- camera ---------- */

const V = (a) => new THREE.Vector3(...a)
const ease = (t) => { const k = THREE.MathUtils.clamp((t - 0.12) / 0.76, 0, 1); return k * k * k * (k * (k * 6 - 15) + 10) }
function yawPitch(pos, look) { const d = look.clone().sub(pos); return [Math.atan2(d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))] }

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
    camera.position.copy(tmp.lerpVectors(a.pos, b.pos, t))
    // a faint head-bob while walking makes the move read as footsteps rather than a dolly
    const walking = Math.sin(t * Math.PI)
    camera.position.y += Math.sin(t * Math.PI * 6) * 0.012 * walking
    sway.current.x = THREE.MathUtils.damp(sway.current.x, mobile ? 0 : pointer.x * 0.06, 3, dt)
    sway.current.y = THREE.MathUtils.damp(sway.current.y, mobile ? 0 : pointer.y * 0.04, 3, dt)
    camera.rotation.set(THREE.MathUtils.lerp(a.pitch, b.pitch, t) + sway.current.y, -(THREE.MathUtils.lerp(a.yaw, b.yaw, t) + sway.current.x), 0, 'YXZ')
  })
  return null
}

function Effects({ mobile }) {
  return (
    <EffectComposer multisampling={mobile ? 0 : 4}>
      <N8AO aoRadius={0.7} distanceFalloff={0.8} intensity={mobile ? 2.2 : 3} halfRes={mobile} quality={mobile ? 'performance' : 'medium'} />
      <Bloom luminanceThreshold={1} luminanceSmoothing={0.2} intensity={0.55} mipmapBlur />
      <ToneMapping mode={ToneMappingMode.NEUTRAL} />
      <Vignette offset={0.32} darkness={0.42} />
    </EffectComposer>
  )
}

function Ready({ onReady }) {
  const frames = useRef(0)
  useFrame(() => { if (++frames.current === 3) onReady?.() })
  return null
}

export default function House({ progress, mobile, onReady }) {
  const M = useMemo(() => makeMaterials(), [])
  return (
    <Canvas
      className="house"
      flat
      shadows="soft"
      dpr={mobile ? [1, 1.5] : [1, 1.75]}
      camera={{ fov: mobile ? 62 : 48, near: 0.1, far: 900, position: [0, 1.7, 10] }}
      gl={{ antialias: false, powerPreference: 'high-performance', stencil: false }}
      eventSource={document.getElementById('root')}
      eventPrefix="client"
    >
      <fog attach="fog" args={['#dfe5ee', 35, 140]} />
      <Lighting mobile={mobile} />
      <Outside progress={progress} M={M} />
      <Room M={M} />
      <BrandWall M={M} />
      <DeskStation M={M} />
      <Hosting M={M} />
      <About M={M} />
      <Process mobile={mobile} M={M} />
      <BackDoor M={M} />
      <CameraRig progress={progress} mobile={mobile} />
      <Effects mobile={mobile} />
      <Ready onReady={onReady} />
    </Canvas>
  )
}
