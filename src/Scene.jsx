import { useMemo, useRef } from 'react'
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'

// Four shapes for the four disciplines: brand, interface, web, hosting.
const GEOMETRIES = {
  sphere: new THREE.SphereGeometry(0.85, 48, 48),
  box: new RoundedBoxGeometry(1.35, 1.35, 1.35, 5, 0.28),
  torus: new THREE.TorusGeometry(0.72, 0.3, 28, 72),
  capsule: new THREE.CapsuleGeometry(0.48, 0.9, 10, 28),
}

const MATERIALS = {
  orange: new THREE.MeshPhysicalMaterial({ color: '#FF4D00', roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 }),
  ink: new THREE.MeshPhysicalMaterial({ color: '#151515', roughness: 0.32, metalness: 0.15, clearcoat: 0.8, clearcoatRoughness: 0.15 }),
  paper: new THREE.MeshPhysicalMaterial({ color: '#efebe5', roughness: 0.35, clearcoat: 0.6 }),
  chrome: new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 1, roughness: 0.14 }),
}

const KINDS = Object.keys(GEOMETRIES)
const PALETTE = ['orange', 'orange', 'orange', 'ink', 'ink', 'ink', 'paper', 'paper', 'chrome']

// Deterministic pseudo-random so the layout is the same on every visit.
function rng(seed) {
  let s = seed
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646 }
}

function makeBodies(count) {
  const r = rng(42)
  return Array.from({ length: count }, (_, i) => {
    const a = r() * Math.PI * 2, d = 14 + r() * 8
    return {
      kind: KINDS[i % KINDS.length],
      mat: PALETTE[Math.floor(r() * PALETTE.length)],
      scale: 0.75 + r() * 0.55,
      spawn: [Math.cos(a) * d, Math.sin(a) * d, (r() - 0.5) * 6],
      rot: [r() * Math.PI, r() * Math.PI, r() * Math.PI],
    }
  })
}

// A small hand-rolled simulation: every shape is treated as a sphere of its own radius,
// pulled toward the cluster centre, pushed apart from its neighbours and shouldered aside
// by the pointer. Twenty bodies make the pairwise check trivially cheap.
const RADIUS = { sphere: 0.85, box: 0.95, torus: 1.0, capsule: 0.85 }

function Cluster({ mobile, ready }) {
  const { viewport } = useThree()
  const meshes = useRef([])
  const bodies = useMemo(() => makeBodies(mobile ? 12 : 22), [mobile])
  const sizeFactor = mobile ? Math.min(0.75, viewport.width / 9.5) : Math.min(1.05, viewport.width / 20)
  const state = useMemo(() => bodies.map((b) => ({
    p: new THREE.Vector3(...b.spawn),
    v: new THREE.Vector3(),
    w: new THREE.Vector3((Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2, (Math.random() - 0.5) * 2),
    r: RADIUS[b.kind] * b.scale,
  })), [bodies])
  const center = useMemo(() => new THREE.Vector3(), [])
  const ptr = useMemo(() => new THREE.Vector3(0, -99, 0), [])
  const tmp = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const e = useMemo(() => new THREE.Euler(), [])

  useFrame(({ pointer, viewport: vp }, rawDt) => {
    const dt = Math.min(rawDt, 1 / 30)
    if (mobile) center.set(0, -vp.height * 0.3, 0)
    else center.set(vp.width * 0.27, -vp.height * 0.03, 0)
    ptr.set((pointer.x * vp.width) / 2, (pointer.y * vp.height) / 2, 0)
    const pr = mobile ? 0.7 : 1.4
    if (ready) {
      for (const b of state) {
        tmp.copy(center).sub(b.p); tmp.z *= 1.6
        b.v.addScaledVector(tmp, 3.2 * dt)                 // attraction
        b.v.multiplyScalar(Math.exp(-2.6 * dt))            // damping
        b.w.multiplyScalar(Math.exp(-0.7 * dt))
      }
      // separation between shapes
      for (let a = 0; a < state.length; a++) {
        for (let c = a + 1; c < state.length; c++) {
          const A = state[a], B = state[c]
          const min = (A.r + B.r) * sizeFactor
          tmp.copy(A.p).sub(B.p)
          const d = tmp.length()
          if (d > 0 && d < min) {
            const push = (min - d) / d * 0.5
            A.p.addScaledVector(tmp, push); B.p.addScaledVector(tmp, -push)
            A.v.addScaledVector(tmp, push * 4); B.v.addScaledVector(tmp, -push * 4)
            A.w.x += tmp.y * push * 3; B.w.x -= tmp.y * push * 3
          }
        }
      }
      // pointer
      for (const b of state) {
        tmp.copy(b.p).sub(ptr); tmp.z = 0
        const d = tmp.length(), min = pr + b.r * sizeFactor
        if (d > 0 && d < min) {
          const push = (min - d) / d
          b.p.addScaledVector(tmp, push * 0.6)
          b.v.addScaledVector(tmp, push * 9)
          b.w.y += tmp.x * push * 2; b.w.x -= tmp.y * push * 2
        }
      }
      for (const b of state) b.p.addScaledVector(b.v, dt)
    }
    state.forEach((b, i) => {
      const m = meshes.current[i]
      if (!m) return
      m.position.copy(b.p)
      q.setFromEuler(e.set(b.w.x * dt, b.w.y * dt, b.w.z * dt))
      m.quaternion.premultiply(q)
    })
  })

  const fling = (i, point) => {
    const b = state[i]
    tmp.copy(b.p).sub(point); tmp.z = 0.4
    tmp.normalize()
    b.v.addScaledVector(tmp, 26)
    b.w.set((Math.random() - 0.5) * 18, (Math.random() - 0.5) * 18, (Math.random() - 0.5) * 8)
  }

  return bodies.map((b, i) => (
    <mesh key={i} ref={(m) => (meshes.current[i] = m)} position={b.spawn} rotation={b.rot}
      geometry={GEOMETRIES[b.kind]} material={MATERIALS[b.mat]} scale={b.scale * sizeFactor}
      onPointerDown={(ev) => { ev.stopPropagation(); fling(i, ev.point) }} />
  ))
}

function Rig() {
  // A slow camera drift toward the pointer gives depth without fighting the physics.
  useFrame(({ camera, pointer }, dt) => {
    camera.position.x = THREE.MathUtils.damp(camera.position.x, pointer.x * 0.8, 2, dt)
    camera.position.y = THREE.MathUtils.damp(camera.position.y, pointer.y * 0.5, 2, dt)
    camera.lookAt(0, 0, 0)
  })
  return null
}

export default function Scene({ ready, active, mobile, eventSource }) {
  return (
    <Canvas
      className="scene"
      dpr={[1, 1.75]}
      frameloop={active ? 'always' : 'never'}
      camera={{ position: [0, 0, 20], fov: 32, near: 1, far: 60 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      eventSource={eventSource}
      eventPrefix="client"
    >
      <ambientLight intensity={0.6} />
      <directionalLight position={[6, 10, 8]} intensity={1.4} />
      <Cluster mobile={mobile} ready={ready} />
      <Environment resolution={256}>
        <group rotation={[-Math.PI / 3, 0, 1]}>
          <Lightformer form="circle" intensity={4} rotation-x={Math.PI / 2} position={[0, 5, -9]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, 1, -1]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={Math.PI / 2} position={[-5, -1, -1]} scale={2} />
          <Lightformer form="circle" intensity={2} rotation-y={-Math.PI / 2} position={[10, 1, 0]} scale={8} />
          <Lightformer form="ring" color="#FF4D00" intensity={3} rotation-y={-Math.PI / 2} position={[10, -4, 2]} scale={6} />
        </group>
      </Environment>
      <Rig />
    </Canvas>
  )
}
