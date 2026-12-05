import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  motion, AnimatePresence, animate, useAnimationFrame, useInView, useMotionValue,
  useMotionValueEvent, useScroll, useSpring, useTransform, useVelocity,
} from 'framer-motion'

const EASE = [0.16, 1, 0.3, 1]
const CURTAIN = [0.76, 0, 0.24, 1]
const EMAIL = 'hello@deanogude.xyz'

/* ---------- small helpers ---------- */

const wrap = (min, max, v) => { const r = max - min; return ((((v - min) % r) + r) % r) + min }

// Words slide up out of a mask. Wrap a word in *asterisks* to set it in the italic serif.
function Split({ text, delay = 0, play, className = '' }) {
  // Observe the unclipped wrapper: the words themselves sit outside their masks
  // until they animate, so an observer on them would never see them intersect.
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  const show = play ?? inView
  return (
    <span ref={ref} className={className}>
      {text.split(' ').map((w, i) => {
        const em = w.startsWith('*')
        return (
          <Fragment key={i}><span className="mask">
            <motion.span
              className={em ? 'em' : undefined}
              initial={{ y: '110%' }}
              animate={{ y: show ? '0%' : '110%' }}
              transition={{ duration: 1, ease: EASE, delay: delay + i * 0.06 }}
            >
              {w.replace(/\*/g, '')}
            </motion.span>
          </span>{' '}</Fragment>
        )
      })}
    </span>
  )
}

function Reveal({ children, delay = 0, y = 40, className, as = 'div' }) {
  const C = motion[as]
  return (
    <C className={className} initial={{ opacity: 0, y }} whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }} transition={{ duration: 1, ease: EASE, delay }}>
      {children}
    </C>
  )
}

function Magnetic({ children, strength = 0.35 }) {
  const ref = useRef(null)
  const x = useSpring(0, { stiffness: 160, damping: 14, mass: 0.2 })
  const y = useSpring(0, { stiffness: 160, damping: 14, mass: 0.2 })
  return (
    <motion.span ref={ref} className="magnetic" style={{ x, y }}
      onMouseMove={(e) => {
        const r = ref.current.getBoundingClientRect()
        x.set((e.clientX - (r.left + r.width / 2)) * strength)
        y.set((e.clientY - (r.top + r.height / 2)) * strength)
      }}
      onMouseLeave={() => { x.set(0); y.set(0) }}>
      {children}
    </motion.span>
  )
}

function Count({ to, suffix = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true })
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!inView) return
    const c = animate(0, to, { duration: 1.8, ease: EASE, onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [inView, to])
  return <span ref={ref}>{n}{suffix}</span>
}

/* ---------- chrome: loader, cursor, progress, nav ---------- */

function Loader({ onDone }) {
  const [n, setN] = useState(0)
  useEffect(() => {
    const c = animate(0, 100, {
      duration: 1.8, ease: [0.65, 0, 0.35, 1],
      onUpdate: (v) => setN(Math.round(v)), onComplete: () => setTimeout(onDone, 250),
    })
    return () => c.stop()
  }, [onDone])
  return (
    <motion.div className="loader" exit={{ y: '-100%' }} transition={{ duration: 1, ease: CURTAIN }}>
      <motion.div className="loader-name" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, ease: EASE }}>
        Deao <span className="em">Studios</span>
      </motion.div>
      <div className="loader-count">{String(n).padStart(3, '0')}</div>
      <motion.div className="loader-bar" style={{ scaleX: n / 100 }} />
    </motion.div>
  )
}

function Cursor() {
  const [enabled] = useState(() => window.matchMedia('(pointer: fine)').matches)
  const [label, setLabel] = useState(null)
  const [down, setDown] = useState(false)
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
    const d = () => setDown(true), u = () => setDown(false)
    window.addEventListener('mousemove', move)
    window.addEventListener('mousedown', d); window.addEventListener('mouseup', u)
    return () => { window.removeEventListener('mousemove', move); window.removeEventListener('mousedown', d); window.removeEventListener('mouseup', u) }
  }, [enabled, x, y])
  if (!enabled) return null
  const size = label ? 84 : label === '' ? 48 : 12
  const big = label !== null
  return (
    <motion.div className="cursor" style={{ x: sx, y: sy }}>
      <motion.div className="cursor-dot"
        animate={{ width: big ? (label ? 88 : 44) : 12, height: big ? (label ? 88 : 44) : 12, scale: down ? 0.8 : 1 }}
        transition={{ type: 'spring', stiffness: 300, damping: 24 }}
        data-size={size}>
        <AnimatePresence>
          {label && (
            <motion.span initial={{ opacity: 0, scale: 0.5 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.5 }}>
              {label}
            </motion.span>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  )
}

function Progress() {
  const { scrollYProgress } = useScroll()
  const scaleX = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  return <motion.div className="progress" style={{ scaleX }} />
}

const LINKS = [['Process', '#process'], ['Services', '#services'], ['About', '#about']]

function Nav({ ready }) {
  const { scrollY } = useScroll()
  const [hidden, setHidden] = useState(false)
  const [solid, setSolid] = useState(false)
  const [hover, setHover] = useState(null)
  useMotionValueEvent(scrollY, 'change', (v) => {
    setHidden(v > scrollY.getPrevious() && v > 200)
    setSolid(v > 40)
  })
  return (
    <motion.header className={`nav ${solid ? 'solid' : ''}`}
      initial={{ y: -100 }} animate={{ y: ready && !hidden ? 0 : -100 }} transition={{ duration: 0.6, ease: EASE }}>
      <div className="wrap nav-in">
        <a className="brand" href="#top" data-cursor="">Dean Ogude <span>/ Deao Studios</span></a>
        <nav className="links" onMouseLeave={() => setHover(null)}>
          {LINKS.map(([t, h]) => (
            <a key={h} href={h} onMouseEnter={() => setHover(h)} data-cursor="">
              {t}
              {hover === h && <motion.span layoutId="underline" className="underline" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />}
            </a>
          ))}
        </nav>
        <Magnetic><a className="pill" href="#contact" data-cursor="">Book a call</a></Magnetic>
      </div>
    </motion.header>
  )
}

/* ---------- sections ---------- */

const ROTATING = ['brands', 'interfaces', 'websites', 'servers']

function Badge() {
  const text = 'Available for new projects · From Lagos to the world · '
  return (
    <motion.div className="badge" animate={{ rotate: 360 }} transition={{ duration: 18, ease: 'linear', repeat: Infinity }}>
      <svg viewBox="0 0 200 200">
        <defs><path id="circ" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" /></defs>
        <text><textPath href="#circ">{text}</textPath></text>
      </svg>
      <motion.span className="badge-star" animate={{ rotate: -360 }} transition={{ duration: 18, ease: 'linear', repeat: Infinity }}>✦</motion.span>
    </motion.div>
  )
}

function Hero({ ready }) {
  const ref = useRef(null)
  const [i, setI] = useState(0)
  useEffect(() => {
    if (!ready) return
    const t = setInterval(() => setI((v) => (v + 1) % ROTATING.length), 2600)
    return () => clearInterval(t)
  }, [ready])

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, -220])
  const opacity = useTransform(scrollYProgress, [0, 0.8], [1, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [1, 0.92])

  const mx = useSpring(50, { stiffness: 50, damping: 20 })
  const my = useSpring(40, { stiffness: 50, damping: 20 })
  const glow = useTransform([mx, my], ([a, b]) => `radial-gradient(600px circle at ${a}% ${b}%, rgba(255,77,0,.16), transparent 60%)`)

  return (
    <section ref={ref} className="hero" id="top"
      onMouseMove={(e) => { const r = ref.current.getBoundingClientRect(); mx.set(((e.clientX - r.left) / r.width) * 100); my.set(((e.clientY - r.top) / r.height) * 100) }}>
      <motion.div className="hero-glow" style={{ background: glow }} />
      <motion.div className="wrap hero-in" style={{ y, opacity, scale }}>
        <motion.div className="eyebrow" initial={{ opacity: 0, y: 20 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 0.8, ease: EASE, delay: 0.1 }}>
          <span className="dot" /> Brand designer &amp; full-stack engineer
        </motion.div>
        <h1>
          <span className="line"><Split text="Designing" play={ready} delay={0.15} /></span>
          <span className="line rot">
            <span className="mask swap">
              <AnimatePresence initial={false}>
                <motion.span key={ready ? ROTATING[i] : 'pre'} className="em accent"
                  initial={{ y: '110%', rotate: 4 }} animate={{ y: ready ? '0%' : '110%', rotate: 0 }} exit={{ y: '-110%', rotate: -4 }}
                  transition={{ duration: 0.75, ease: EASE, delay: ready && i === 0 ? 0.3 : 0.08 }}>
                  {ROTATING[i]}
                </motion.span>
              </AnimatePresence>
            </span>
          </span>
          <span className="line"><Split text="end to end." play={ready} delay={0.4} /></span>
        </h1>
        <div className="hero-foot">
          <motion.p className="lede" initial={{ opacity: 0, y: 24 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, ease: EASE, delay: 0.7 }}>
            I'm Dean. One person owns the brand, the build and the hosting, so nothing gets lost between the idea and the launch.
          </motion.p>
          <motion.div className="cta" initial={{ opacity: 0, y: 24 }} animate={ready ? { opacity: 1, y: 0 } : {}} transition={{ duration: 1, ease: EASE, delay: 0.85 }}>
            <Magnetic><a className="pill big" href="#contact" data-cursor="Hi!">Start a project</a></Magnetic>
            <Magnetic><a className="ghost" href="https://deanogude.xyz/#work" data-cursor="Work">See the work ↗</a></Magnetic>
          </motion.div>
          <motion.div initial={{ opacity: 0, scale: 0.6 }} animate={ready ? { opacity: 1, scale: 1 } : {}} transition={{ duration: 1.2, ease: EASE, delay: 0.9 }}>
            <Badge />
          </motion.div>
        </div>
      </motion.div>
      <motion.a href="#process" className="scroll-hint" data-cursor="" initial={{ opacity: 0 }} animate={ready ? { opacity: 1 } : {}} transition={{ delay: 1.4 }}>
        Scroll <motion.span animate={{ y: [0, 6, 0] }} transition={{ duration: 1.6, repeat: Infinity }}>↓</motion.span>
      </motion.a>
    </section>
  )
}

const TAGS = ['Brand identity', 'UI/UX design', 'Web development', 'Cloud infrastructure', 'WordPress', 'VPS & DNS', 'Lagos', 'Remote']

function Marquee({ base = -3, dark = false }) {
  const baseX = useMotionValue(0)
  const { scrollY } = useScroll()
  const vel = useSpring(useVelocity(scrollY), { damping: 50, stiffness: 400 })
  const factor = useTransform(vel, [0, 1000], [0, 5], { clamp: false })
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`)
  const dir = useRef(1)
  useAnimationFrame((_, delta) => {
    let move = dir.current * base * (delta / 1000)
    const f = factor.get()
    if (f < 0) dir.current = -1
    else if (f > 0) dir.current = 1
    move += dir.current * move * f
    baseX.set(baseX.get() + move)
  })
  const row = TAGS.map((t, i) => <span key={i} className="tag">{t}<i>✦</i></span>)
  return (
    <div className={`marquee ${dark ? 'dark' : ''}`}>
      <motion.div className="marquee-row" style={{ x }}>{row}{row}</motion.div>
    </div>
  )
}

const STEPS = [
  ['Brief', 'We talk through the goals, the audience and what already exists. You get a scope and a timeline.'],
  ['Identity', 'Logo, type, color and tone of voice, gathered into guidelines your team can actually use.'],
  ['Build', 'Interfaces designed in Figma, then built in WordPress or custom code.'],
  ['Launch & host', 'Domain, deployment, backups and security, then ongoing support after handover.'],
]

function StepShape({ i, progress }) {
  const rotate = useTransform(progress, [0, 1], [0, 180 + i * 45])
  const shapes = [
    <circle cx="60" cy="60" r="44" />,
    <rect x="20" y="20" width="80" height="80" rx="6" />,
    <path d="M60 14 L106 96 H14 Z" />,
    <path d="M60 10 L72 48 L110 60 L72 72 L60 110 L48 72 L10 60 L48 48 Z" />,
  ]
  return (
    <motion.svg viewBox="0 0 120 120" className="step-shape" style={{ rotate }}>{shapes[i]}</motion.svg>
  )
}

function Process() {
  const target = useRef(null)
  const track = useRef(null)
  const [dist, setDist] = useState(0)
  useLayoutEffect(() => {
    const m = () => setDist(Math.max(0, track.current.scrollWidth - window.innerWidth))
    m()
    const ro = new ResizeObserver(m); ro.observe(track.current)
    window.addEventListener('resize', m)
    return () => { ro.disconnect(); window.removeEventListener('resize', m) }
  }, [])
  const { scrollYProgress } = useScroll({ target, offset: ['start start', 'end end'] })
  const raw = useTransform(scrollYProgress, [0, 1], [0, -dist])
  const x = useSpring(raw, { stiffness: 200, damping: 40, mass: 0.3 })
  const bar = useSpring(scrollYProgress, { stiffness: 120, damping: 30 })
  return (
    <section ref={target} id="process" className="process">
      <div className="sticky">
        <motion.div ref={track} className="track" style={{ x }}>
          <div className="track-intro">
            <p className="kicker">( Process )</p>
            <h2><Split text="From first call to *live* *site.*" /></h2>
            <Reveal delay={0.3}><p className="sub">Four steps, one point of contact. Keep scrolling →</p></Reveal>
          </div>
          {STEPS.map(([t, d], i) => (
            <motion.article key={t} className="step" data-cursor="" whileHover={{ y: -10 }} transition={{ type: 'spring', stiffness: 300, damping: 20 }}>
              <div className="step-top">
                <span className="num">0{i + 1}</span>
                <StepShape i={i} progress={scrollYProgress} />
              </div>
              <div>
                <h3>{t}</h3>
                <p>{d}</p>
              </div>
            </motion.article>
          ))}
        </motion.div>
        <div className="wrap"><div className="track-bar"><motion.span style={{ scaleX: bar }} /></div></div>
      </div>
    </section>
  )
}

const SERVICES = [
  { t: 'Brand identity', d: 'Logo · type · guidelines', c: '#FF4D00', w: 'Identity' },
  { t: 'UI/UX design', d: 'Figma · prototypes', c: '#f2ede6', w: 'Interfaces', ink: '#111' },
  { t: 'Web development', d: 'WordPress · custom code', c: '#ffffff', w: 'Websites', ink: '#111' },
  { t: 'Cloud & hosting', d: 'Cloudflare · VPS · DNS', c: '#ff9a6b', w: 'Servers' },
]

function Services() {
  const [active, setActive] = useState(null)
  const x = useSpring(0, { stiffness: 200, damping: 25, mass: 0.5 })
  const y = useSpring(0, { stiffness: 200, damping: 25, mass: 0.5 })
  const secRef = useRef(null)
  const inView = useInView(secRef, { margin: '-20% 0px -20% 0px' })
  useEffect(() => { if (!inView) setActive(null) }, [inView])
  const s = active !== null && inView ? SERVICES[active] : null
  return (
    <section ref={secRef} id="services" className="services" onMouseLeave={() => setActive(null)} onMouseMove={(e) => { x.set(e.clientX); y.set(e.clientY) }}>
      <div className="wrap">
        <div className="svc-head">
          <div>
            <p className="kicker light">( Services )</p>
            <h2><Split text="What I *do.*" /></h2>
          </div>
          <Reveal delay={0.2}><p className="sub">For African SMEs competing in a digital-first market — brand to server, under one roof.</p></Reveal>
        </div>
        <div className="svc" onMouseLeave={() => setActive(null)}>
          {SERVICES.map((sv, i) => (
            <motion.a key={sv.t} href="#contact" className="svc-row" data-cursor="Let's talk"
              onMouseEnter={(e) => { if (active === null) { x.jump(e.clientX); y.jump(e.clientY) } setActive(i) }}
              initial={{ opacity: 0, y: 50 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-60px' }}
              transition={{ duration: 0.9, ease: EASE, delay: i * 0.08 }}
              animate={{ opacity: active === null || active === i ? 1 : 0.3 }}>
              <span className="svc-i">0{i + 1}</span>
              <motion.span className="svc-t" animate={{ x: active === i ? 24 : 0 }} transition={{ type: 'spring', stiffness: 300, damping: 25 }}>{sv.t}</motion.span>
              <small>{sv.d}</small>
              <motion.span className="svc-arrow" animate={{ rotate: active === i ? 0 : -45, opacity: active === i ? 1 : 0.4 }}>→</motion.span>
            </motion.a>
          ))}
        </div>
        <div className="stats">
          <Reveal><b><Count to={1} /></b><span>point of contact</span></Reveal>
          <Reveal delay={0.1}><b><Count to={4} /></b><span>disciplines in-house</span></Reveal>
          <Reveal delay={0.2}><b><Count to={0} /></b><span>handoffs lost</span></Reveal>
          <Reveal delay={0.3}><b><Count to={100} suffix="%" /></b><span>yours after launch</span></Reveal>
        </div>
      </div>
      <motion.div className="preview" style={{ x, y }}>
        <AnimatePresence>
          {s && (
            <motion.div key="card" className="preview-card" initial={{ scale: 0, rotate: -8 }} animate={{ scale: 1, rotate: 0 }} exit={{ scale: 0, rotate: 8 }}
              transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
              <AnimatePresence mode="popLayout" initial={false}>
                <motion.div key={active} className="preview-face" style={{ background: s.c, color: s.ink || '#fff' }}
                  initial={{ y: '100%' }} animate={{ y: '0%' }} exit={{ y: '-100%' }} transition={{ duration: 0.5, ease: EASE }}>
                  <span className="em">{s.w}</span>
                  <small>0{active + 1} / 04</small>
                </motion.div>
              </AnimatePresence>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </section>
  )
}

function Word({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.12, 1])
  const y = useTransform(progress, range, [8, 0])
  return <motion.span style={{ opacity, y, display: 'inline-block' }}>{children}&nbsp;</motion.span>
}

function ScrollText({ text }) {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.85', 'end 0.45'] })
  const words = text.split(' ')
  return (
    <p ref={ref} className="scrolltext">
      {words.map((w, i) => (
        <Word key={i} progress={scrollYProgress} range={[i / words.length, (i + 1) / words.length]}>{w}</Word>
      ))}
    </p>
  )
}

function Clock() {
  const fmt = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Africa/Lagos', hour: '2-digit', minute: '2-digit', second: '2-digit' })
  const [t, setT] = useState(fmt)
  useEffect(() => { const i = setInterval(() => setT(fmt()), 1000); return () => clearInterval(i) }, [])
  return <>{t} WAT</>
}

function About() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [80, -80])
  const rotate = useTransform(scrollYProgress, [0, 1], [-6, 6])
  return (
    <section ref={ref} id="about" className="about">
      <div className="wrap">
        <p className="kicker">( About )</p>
        <ScrollText text="Launching a business online shouldn't mean juggling a designer, a developer and a hosting company who never talk to each other. Here the brand, the interface, the website and the server come from one person who understands all of them." />
        <div className="about-grid">
          <motion.div className="about-card" style={{ y, rotate }} data-cursor="">
            <div className="about-mono">D<span className="em">O</span></div>
            <div className="about-card-foot"><span>Dean Ogude</span><span>Founder, Deao Studios</span></div>
          </motion.div>
          <div className="about-copy">
            <Reveal><p>I studied Computer Science at the Federal University of Petroleum Resources, Effurun, and that grounding still shapes how I design: I like to know exactly how something will be built before I draw it.</p></Reveal>
            <Reveal delay={0.1}><p>Before going independent I worked inside agencies, including Branditechture, taking websites live end to end, alongside remote freelance work for small and medium-sized businesses that needed a real digital foundation, not just a logo.</p></Reveal>
            <Reveal delay={0.2}>
              <dl className="facts">
                <div><dt>Studio</dt><dd>Deao Studios</dd></div>
                <div><dt>Based in</dt><dd>Lagos, Nigeria</dd></div>
                <div><dt>Studied</dt><dd>Computer Science, FUPRE</dd></div>
                <div><dt>Local time</dt><dd><Clock /></dd></div>
              </dl>
            </Reveal>
          </div>
        </div>
      </div>
    </section>
  )
}

function Contact() {
  const ref = useRef(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end end'] })
  const scale = useTransform(scrollYProgress, [0, 1], [0.86, 1])
  const radius = useTransform(scrollYProgress, [0, 1], [64, 0])
  const [copied, setCopied] = useState(false)
  const copy = async (e) => {
    try { await navigator.clipboard.writeText(EMAIL); e.preventDefault(); setCopied(true); setTimeout(() => setCopied(false), 1800) } catch { /* fall through to mailto */ }
  }
  return (
    <section ref={ref} id="contact" className="contact-wrap">
      <motion.div className="contact" style={{ scale, borderRadius: radius }}>
        <div className="wrap contact-in">
          <Reveal><p className="kicker light">Have an idea to build?</p></Reveal>
          <h2><Split text="Come and" /><br /><Split text="*say* *hello.*" delay={0.15} /></h2>
          <Reveal delay={0.3}>
            <Magnetic strength={0.2}>
              <a className="mail" href={`mailto:${EMAIL}`} onClick={copy} data-cursor={copied ? 'Copied!' : 'Copy'}>
                <AnimatePresence mode="wait" initial={false}>
                  <motion.span key={copied ? 'c' : 'e'} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -20, opacity: 0 }} transition={{ duration: 0.3 }}>
                    {copied ? 'Copied to clipboard ✓' : EMAIL}
                  </motion.span>
                </AnimatePresence>
              </a>
            </Magnetic>
          </Reveal>
          <div className="social">
            {[['LinkedIn', 'https://www.linkedin.com/in/deanogude'], ['Behance', 'https://www.behance.net/deanogude'], ['Instagram', 'https://www.instagram.com/deanogude'], ['Portfolio', 'https://deanogude.xyz']].map(([t, h], i) => (
              <Reveal key={t} delay={0.4 + i * 0.06}>
                <Magnetic><a href={h} target="_blank" rel="noopener" data-cursor="Open">{t} ↗</a></Magnetic>
              </Reveal>
            ))}
          </div>
        </div>
        <Marquee base={2} dark />
        <footer className="wrap foot"><span>© 2026 Dean Ogude</span><span>Deao Studios, from Lagos to the world.</span></footer>
      </motion.div>
    </section>
  )
}

/* ---------- app ---------- */

export default function App() {
  const [loading, setLoading] = useState(true)
  useEffect(() => { document.body.style.overflow = loading ? 'hidden' : '' }, [loading])
  return (
    <>
      <AnimatePresence>{loading && <Loader key="l" onDone={() => setLoading(false)} />}</AnimatePresence>
      <Cursor />
      <Progress />
      <Nav ready={!loading} />
      <main>
        <Hero ready={!loading} />
        <Marquee />
        <Process />
        <Services />
        <About />
        <Contact />
      </main>
    </>
  )
}
