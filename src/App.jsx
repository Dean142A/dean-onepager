import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence, animate, useMotionValue, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion'
import { STOPS } from './stops.js'

const House = lazy(() => import('./House.jsx'))
const EASE = [0.16, 1, 0.3, 1]
const CURTAIN = [0.76, 0, 0.24, 1]
const EMAIL = 'hello@deanogude.xyz'
const stop = (id) => STOPS.find((s) => s.id === id).p

function useMedia(q) {
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q), on = () => setM(mq.matches)
    mq.addEventListener('change', on); return () => mq.removeEventListener('change', on)
  }, [q])
  return m
}

function goTo(p) {
  const max = document.documentElement.scrollHeight - window.innerHeight
  window.scrollTo({ top: p * max, behavior: 'smooth' })
}

/* ---------- chrome ---------- */

function Loader({ onDone, sceneReady }) {
  // Count to 90 on a timer, then hold until the house has rendered, then finish.
  const [n, setN] = useState(0)
  const [counted, setCounted] = useState(false)
  useEffect(() => {
    const c = animate(0, 90, { duration: 1.6, ease: [0.65, 0, 0.35, 1], onUpdate: (v) => setN(Math.round(v)), onComplete: () => setCounted(true) })
    return () => c.stop()
  }, [])
  useEffect(() => {
    if (!counted || !sceneReady) return
    const c = animate(90, 100, { duration: 0.4, onUpdate: (v) => setN(Math.round(v)), onComplete: () => setTimeout(onDone, 200) })
    return () => c.stop()
  }, [counted, sceneReady, onDone])
  return (
    <motion.div className="loader" exit={{ y: '-100%' }} transition={{ duration: 1, ease: CURTAIN }}>
      <motion.div className="loader-name" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease: EASE }}>
        Deao <b>Studios</b>
      </motion.div>
      <div className="loader-count">{String(n).padStart(3, '0')}</div>
      <motion.div className="loader-bar" style={{ scaleX: n / 100 }} />
    </motion.div>
  )
}

function Cursor() {
  const [enabled] = useState(() => window.matchMedia('(pointer: fine)').matches)
  const [label, setLabel] = useState(null)
  const x = useMotionValue(-100), y = useMotionValue(-100)
  const sx = useSpring(x, { stiffness: 500, damping: 40, mass: 0.4 })
  const sy = useSpring(y, { stiffness: 500, damping: 40, mass: 0.4 })
  useEffect(() => {
    if (!enabled) return
    const move = (e) => {
      x.set(e.clientX); y.set(e.clientY)
      const t = e.target.closest?.('[data-cursor], a, button')
      setLabel(t ? (t.dataset.cursor ?? '') : null)
    }
    window.addEventListener('mousemove', move)
    return () => window.removeEventListener('mousemove', move)
  }, [enabled, x, y])
  if (!enabled) return null
  const big = label !== null
  return (
    <motion.div className="cursor" style={{ x: sx, y: sy }}>
      <motion.div className="cursor-dot" animate={{ width: big ? (label ? 88 : 44) : 12, height: big ? (label ? 88 : 44) : 12 }} transition={{ type: 'spring', stiffness: 300, damping: 24 }}>
        <AnimatePresence>{label && <motion.span initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}>{label}</motion.span>}</AnimatePresence>
      </motion.div>
    </motion.div>
  )
}

function Magnetic({ children, strength = 0.3 }) {
  const ref = useRef(null)
  const x = useSpring(0, { stiffness: 160, damping: 14, mass: 0.2 })
  const y = useSpring(0, { stiffness: 160, damping: 14, mass: 0.2 })
  return (
    <motion.span ref={ref} className="magnetic" style={{ x, y }}
      onMouseMove={(e) => { const r = ref.current.getBoundingClientRect(); x.set((e.clientX - (r.left + r.width / 2)) * strength); y.set((e.clientY - (r.top + r.height / 2)) * strength) }}
      onMouseLeave={() => { x.set(0); y.set(0) }}>
      {children}
    </motion.span>
  )
}

const LINKS = [['Work', 'brand'], ['About', 'about'], ['Process', 'process'], ['Contact', 'contact']]

const ROOM_NAMES = {
  outside: 'Outside', door: 'Front door', threshold: 'Hallway', welcome: 'Hallway', brand: 'Brand wall',
  interfaces: 'The desk', hosting: 'Server room', about: 'Reading corner', process: 'Process', contact: 'Back door',
}

function Nav({ ready, progress }) {
  const [hover, setHover] = useState(null)
  const [room, setRoom] = useState('Outside')
  useMotionValueEvent(progress, 'change', (p) => {
    let cur = STOPS[0]
    for (const s of STOPS) if (p >= s.p - 0.04) cur = s
    setRoom(ROOM_NAMES[cur.id])
  })
  return (
    <motion.header className="nav" initial={{ y: -100 }} animate={{ y: ready ? 0 : -100 }} transition={{ duration: 0.8, ease: EASE, delay: 0.2 }}>
      <button className="brand" onClick={() => goTo(0)} data-cursor="">Dean Ogude</button>
      <nav className="links" onMouseLeave={() => setHover(null)}>
        {LINKS.map(([t, id]) => (
          <button key={id} onClick={() => goTo(stop(id))} onMouseEnter={() => setHover(id)} data-cursor="">
            {t}
            {hover === id && <motion.span layoutId="underline" className="underline" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
          </button>
        ))}
      </nav>
      <div className="nav-right">
        <AnimatePresence mode="wait">
          <motion.span key={room} className="room" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.3 }}>{room}</motion.span>
        </AnimatePresence>
        <Magnetic><button className="pill" onClick={() => goTo(1)} data-cursor="">Book a call</button></Magnetic>
      </div>
    </motion.header>
  )
}

/* ---------- panels that appear at each stop ---------- */

function Panel({ progress, at, span = 0.045, className = '', children }) {
  const lo = at === 0 ? [-1, -0.5] : [at - span * 1.6, at - span * 0.6]
  const hi = at === 1 ? [2, 3] : [at + span * 0.6, at + span * 1.6]
  const opacity = useTransform(progress, [lo[0], lo[1], hi[0], hi[1]], [0, 1, 1, 0])
  const y = useTransform(progress, [lo[0], lo[1], hi[0], hi[1]], [40, 0, 0, -40])
  const pointerEvents = useTransform(opacity, (o) => (o > 0.5 ? 'auto' : 'none'))
  return <motion.section className={`panel ${className}`} style={{ opacity, y, pointerEvents }}>{children}</motion.section>
}

function Hero({ ready }) {
  const line = { hidden: { y: '110%' }, show: (i) => ({ y: '0%', transition: { duration: 1.1, ease: EASE, delay: 0.15 + i * 0.09 } }) }
  return (
    <div className="hero-copy">
      <h1>
        {['Designing brands,', 'building the rest.'].map((t, i) => (
          <span className="mask" key={t}>
            <motion.span custom={i} variants={line} initial="hidden" animate={ready ? 'show' : 'hidden'}>
              {i === 0 ? <>Designing <span className="accent">brands,</span></> : t}
            </motion.span>
          </span>
        ))}
      </h1>
      <motion.p className="lede" initial={{ opacity: 0, y: 20 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, ease: EASE, delay: 0.6 }}>
        I'm Dean, a brand designer and full-stack engineer in Lagos. Come inside and see how the studio works.
      </motion.p>
      <motion.button className="enter" onClick={() => goTo(stop('welcome'))} data-cursor="Enter"
        initial={{ opacity: 0, y: 20 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, ease: EASE, delay: 0.75 }}>
        <span className="enter-line"><motion.span animate={{ y: ['-100%', '100%'] }} transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }} /></span>
        Scroll to open the door
      </motion.button>
    </div>
  )
}

function CopyEmail() {
  const [copied, setCopied] = useState(false)
  return (
    <Magnetic strength={0.15}>
      <a className="mail" href={`mailto:${EMAIL}`} data-cursor={copied ? 'Copied' : 'Copy'}
        onClick={async (e) => { try { await navigator.clipboard.writeText(EMAIL); e.preventDefault(); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* mailto fallback */ } }}>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span key={copied ? 'c' : 'e'} initial={{ y: 16, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -16, opacity: 0 }} transition={{ duration: 0.25 }}>
            {copied ? 'Copied to clipboard' : EMAIL}
          </motion.span>
        </AnimatePresence>
      </a>
    </Magnetic>
  )
}

function Panels({ progress, ready }) {
  return (
    <div className="panels">
      <Panel progress={progress} at={0} span={0.05} className="hero"><Hero ready={ready} /></Panel>

      <Panel progress={progress} at={stop('welcome')}>
        <h2>Welcome to Deao Studios.</h2>
        <p>Launching a business online shouldn't mean juggling a designer, a developer and a hosting company who never talk to each other. Here, one person owns all of it.</p>
        <p className="muted">Keep scrolling to walk through the studio.</p>
      </Panel>

      <Panel progress={progress} at={stop('brand')}>
        <h2>Brand identity</h2>
        <p>Logo, type, colour and tone of voice, gathered into guidelines your team can actually use.</p>
      </Panel>

      <Panel progress={progress} at={stop('interfaces')} className="right">
        <h2>Interfaces and websites</h2>
        <p>Interfaces designed in Figma, then built in WordPress or custom code. I like to know exactly how something will be built before I draw it.</p>
      </Panel>

      <Panel progress={progress} at={stop('hosting')}>
        <h2>Launch and hosting</h2>
        <p>Domain, deployment, DNS, backups and security, then ongoing support after handover, so you stay in control after launch.</p>
      </Panel>

      <Panel progress={progress} at={stop('about')} className="right">
        <h2>About Dean</h2>
        <p>I studied Computer Science at the Federal University of Petroleum Resources, Effurun. Before going independent I worked inside agencies, including Branditechture, taking websites live end to end.</p>
        <p>Now I work with African SMEs competing in a digital-first market.</p>
      </Panel>

      <Panel progress={progress} at={stop('process')} className="low">
        <h2>From first call to live site.</h2>
        <p>Brief, identity, build, launch. Four steps, one point of contact.</p>
      </Panel>

      <Panel progress={progress} at={1} span={0.04} className="contact">
        <h2>Come and say hello.</h2>
        <p>Have an idea to build? Tell me about the project.</p>
        <CopyEmail />
        <div className="social">
          {[['LinkedIn', 'https://www.linkedin.com/in/deanogude'], ['Behance', 'https://www.behance.net/deanogude'], ['Instagram', 'https://www.instagram.com/deanogude'], ['Portfolio', 'https://deanogude.xyz']].map(([t, h]) => (
            <a key={t} href={h} target="_blank" rel="noopener" data-cursor="Open">{t} ↗</a>
          ))}
        </div>
        <p className="foot">© 2026 Dean Ogude · Deao Studios, Lagos</p>
      </Panel>
    </div>
  )
}

/* ---------- app ---------- */

export default function App() {
  const [loading, setLoading] = useState(true)
  const [sceneReady, setSceneReady] = useState(false)
  const mobile = useMedia('(max-width: 700px)')
  const { scrollYProgress } = useScroll()
  // One smoothed progress value drives the camera, the door and every panel, so they never drift apart.
  const progress = useSpring(scrollYProgress, { stiffness: 70, damping: 22, mass: 0.6 })
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  useEffect(() => { document.body.style.overflow = loading ? 'hidden' : '' }, [loading])

  return (
    <>
      <AnimatePresence>{loading && <Loader key="l" sceneReady={sceneReady} onDone={() => setLoading(false)} />}</AnimatePresence>
      <Cursor />
      <motion.div className="progress" style={{ scaleX: bar }} />
      <div className="stage">
        <Suspense fallback={null}><House progress={progress} mobile={mobile} onReady={() => setSceneReady(true)} /></Suspense>
      </div>
      <Nav ready={!loading} progress={progress} />
      <Panels progress={progress} ready={!loading} />
      <div className="scroll-track" style={{ height: `${STOPS.length * 100}vh` }} aria-hidden="true" />
    </>
  )
}
