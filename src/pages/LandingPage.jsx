import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  motion,
  useScroll,
  useTransform,
  useMotionTemplate,
  useSpring,
  useMotionValue,
  animate,
} from 'framer-motion';
import { useNavigate } from 'react-router-dom';

/* ─────────────────────────────────────────────────────────────────────
   EXAM PLATFORM IMAGES  (stored in /public)
───────────────────────────────────────────────────────────────────── */
const IMG1 = '/exam_dashboard.png';
const IMG2 = '/exam.png';
const IMG3 = '/students_exam.png';

const HERO1 = 'https://i.pinimg.com/1200x/72/11/af/7211af4a0cb44d9fcae0d4eea1b8e7d1.jpg';
const HERO2 = 'https://i.pinimg.com/1200x/2c/cc/f4/2cccf4fd7201c9e0f7ab0082dd28baca.jpg';
const HERO3 = 'https://i.pinimg.com/1200x/fa/cd/9b/facd9bd36668cd172d618678b27c13b0.jpg';
const HERO4 = 'https://i.pinimg.com/1200x/5f/9d/30/5f9d30327aaca21289b8d4db75f5b5e1.jpg';

/* ─────────────────────────────────────────────────────────────────────
   CUSTOM MAGNETIC CURSOR
───────────────────────────────────────────────────────────────────── */
function MagneticCursor() {
  const cursorX = useMotionValue(-100);
  const cursorY = useMotionValue(-100);
  const trailX = useMotionValue(-100);
  const trailY = useMotionValue(-100);
  const [isHovering, setIsHovering] = useState(false);

  const springConfig = { damping: 25, stiffness: 700, mass: 0.5 };
  const trailConfig = { damping: 40, stiffness: 200, mass: 1 };

  const smoothX = useSpring(cursorX, springConfig);
  const smoothY = useSpring(cursorY, springConfig);
  const trailSmoothX = useSpring(trailX, trailConfig);
  const trailSmoothY = useSpring(trailY, trailConfig);

  useEffect(() => {
    const handleMove = (e) => {
      cursorX.set(e.clientX);
      cursorY.set(e.clientY);
      trailX.set(e.clientX);
      trailY.set(e.clientY);
    };
    const over = (e) => {
      if (e.target.closest('button, a, [data-hoverable]')) setIsHovering(true);
    };
    const out = () => setIsHovering(false);

    window.addEventListener('mousemove', handleMove);
    window.addEventListener('mouseover', over);
    window.addEventListener('mouseout', out);
    return () => {
      window.removeEventListener('mousemove', handleMove);
      window.removeEventListener('mouseover', over);
      window.removeEventListener('mouseout', out);
    };
  }, []);

  return (
    <>
      {/* Trail */}
      <motion.div
        style={{
          position: 'fixed', top: 0, left: 0, pointerEvents: 'none', zIndex: 9999,
          x: trailSmoothX, y: trailSmoothY,
          translateX: '-50%', translateY: '-50%',
          width: isHovering ? 56 : 32, height: isHovering ? 56 : 32,
          borderRadius: '50%',
          border: '1.5px solid rgba(255,255,255,0.5)',
          transition: 'width 0.25s, height 0.25s',
          mixBlendMode: 'difference',
        }}
      />
      {/* Core dot */}
      <motion.div
        style={{
          position: 'fixed', top: 0, left: 0, pointerEvents: 'none', zIndex: 10000,
          x: smoothX, y: smoothY,
          translateX: '-50%', translateY: '-50%',
          width: 8, height: 8, borderRadius: '50%',
          background: '#fff',
          mixBlendMode: 'difference',
        }}
      />
    </>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   FLOATING PARTICLES
───────────────────────────────────────────────────────────────────── */
function Particles({ count = 28 }) {
  const particles = Array.from({ length: count }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 3 + 1,
    duration: Math.random() * 12 + 8,
    delay: Math.random() * 6,
    driftX: (Math.random() - 0.5) * 120,
    driftY: (Math.random() - 0.5) * 80,
  }));

  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 3 }}>
      {particles.map((p) => (
        <motion.div
          key={p.id}
          style={{
            position: 'absolute',
            left: `${p.x}%`, top: `${p.y}%`,
            width: p.size, height: p.size,
            borderRadius: '50%',
            background: `rgba(255,255,255,${Math.random() * 0.5 + 0.1})`,
          }}
          animate={{
            x: [0, p.driftX, 0],
            y: [0, p.driftY, 0],
            opacity: [0, 0.8, 0],
            scale: [0, 1, 0],
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
        />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   GLOWING ORBS (animated background blobs)
───────────────────────────────────────────────────────────────────── */
function GlowOrbs() {
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none', zIndex: 2 }}>
      {[
        { x: '15%', y: '20%', color: 'rgba(139,0,0,0.35)', size: 500, dur: 18 },
        { x: '75%', y: '65%', color: 'rgba(90,10,5,0.4)', size: 400, dur: 22 },
        { x: '50%', y: '10%', color: 'rgba(180,40,20,0.2)', size: 350, dur: 15 },
      ].map((o, i) => (
        <motion.div
          key={i}
          style={{
            position: 'absolute', left: o.x, top: o.y,
            width: o.size, height: o.size,
            borderRadius: '50%',
            background: o.color,
            filter: 'blur(80px)',
            translateX: '-50%', translateY: '-50%',
          }}
          animate={{
            scale: [1, 1.3, 0.9, 1.1, 1],
            x: [0, 40, -30, 20, 0],
            y: [0, -30, 40, -20, 0],
          }}
          transition={{ duration: o.dur, repeat: Infinity, ease: 'easeInOut' }}
        />
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   ANIMATED TEXT (character stagger reveal)
───────────────────────────────────────────────────────────────────── */
function SplitText({ text, style, delay = 0, stagger = 0.03 }) {
  const words = text.split(' ');
  return (
    <motion.span
      style={{ display: 'inline-block', ...style }}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: '-60px' }}
    >
      {words.map((word, wi) => (
        <span key={wi} style={{ display: 'inline-block', overflow: 'hidden', marginRight: '0.25em' }}>
          {word.split('').map((char, ci) => (
            <motion.span
              key={ci}
              style={{ display: 'inline-block' }}
              variants={{
                hidden: { y: '110%', opacity: 0 },
                visible: {
                  y: 0, opacity: 1,
                  transition: {
                    duration: 0.55,
                    ease: [0.22, 1, 0.36, 1],
                    delay: delay + (wi * word.length + ci) * stagger,
                  },
                },
              }}
            >
              {char}
            </motion.span>
          ))}
        </span>
      ))}
    </motion.span>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   STATS COUNTER
───────────────────────────────────────────────────────────────────── */
function CountUp({ target, suffix = '', duration = 2 }) {
  const [value, setValue] = useState(0);
  const ref = useRef(null);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    const obs = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !started) {
        setStarted(true);
        const controls = animate(0, target, {
          duration,
          ease: 'easeOut',
          onUpdate: (v) => setValue(Math.round(v)),
        });
        return () => controls.stop();
      }
    }, { threshold: 0.5 });
    if (ref.current) obs.observe(ref.current);
    return () => obs.disconnect();
  }, [target, duration, started]);

  return <span ref={ref}>{value.toLocaleString()}{suffix}</span>;
}

/* ─────────────────────────────────────────────────────────────────────
   INFINITE MARQUEE
───────────────────────────────────────────────────────────────────── */
const MARQUEE_ITEMS = [
  '⚡ AI Question Generation', '🧠 Intelligent Parsing', '📄 PDF Analysis',
  '🎯 Zero Duplication', '📊 Automated Sets', '🔒 Exam Security',
  '✅ MCQ · True/False · Fill-in', '🚀 Instant Paper Delivery',
];

function InfiniteMarquee() {
  const doubled = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];
  return (
    <div style={{
      overflow: 'hidden', whiteSpace: 'nowrap',
      background: '#1A0501', padding: '18px 0',
      borderTop: '1px solid rgba(255,255,255,0.08)',
      borderBottom: '1px solid rgba(255,255,255,0.08)',
    }}>
      <motion.div
        style={{ display: 'inline-flex', gap: 72 }}
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'linear' }}
      >
        {doubled.map((item, i) => (
          <span key={i} style={{
            fontSize: 13, fontWeight: 600, letterSpacing: 1.5,
            color: 'rgba(255,255,255,0.55)', textTransform: 'uppercase',
            flexShrink: 0,
          }}>
            {item}
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   3-D TILT CARD
───────────────────────────────────────────────────────────────────── */
function TiltCard({ children, style }) {
  const cardRef = useRef(null);
  const rotX = useMotionValue(0);
  const rotY = useMotionValue(0);
  const sX = useSpring(rotX, { stiffness: 300, damping: 30 });
  const sY = useSpring(rotY, { stiffness: 300, damping: 30 });

  const handleMove = (e) => {
    const rect = cardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    rotY.set(((e.clientX - cx) / rect.width) * 14);
    rotX.set(-((e.clientY - cy) / rect.height) * 14);
  };
  const handleLeave = () => { rotX.set(0); rotY.set(0); };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMove}
      onMouseLeave={handleLeave}
      style={{
        rotateX: sX, rotateY: sY,
        transformStyle: 'preserve-3d',
        transformPerspective: 800,
        ...style,
      }}
    >
      {children}
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   FLOATING PILL NAVBAR
───────────────────────────────────────────────────────────────────── */
function Nav({ navigate }) {
  const [scrolled, setScrolled] = useState(false);
  const [hovLink, setHovLink] = useState(null);
  const [hovBtn, setHovBtn] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navLinks = [];

  return (
    <motion.div
      initial={{ y: -100, opacity: 0 }}
      animate={{ y: 0, opacity: 1 }}
      transition={{ duration: 1, ease: [0.22, 1, 0.36, 1], delay: 1.8 }}
      style={{
        position: 'fixed', top: 20, right: 48,
        zIndex: 100, pointerEvents: 'auto',
      }}
    >
      <motion.nav
        animate={{
          background: scrolled
            ? 'rgba(15, 4, 1, 0.82)'
            : 'rgba(255, 255, 255, 0.08)',
          borderColor: scrolled
            ? 'rgba(255,255,255,0.1)'
            : 'rgba(255,255,255,0.18)',
          boxShadow: scrolled
            ? '0 8px 40px rgba(0,0,0,0.5), 0 1px 0 rgba(255,255,255,0.05) inset'
            : '0 4px 24px rgba(0,0,0,0.25)',
        }}
        transition={{ duration: 0.4, ease: 'easeInOut' }}
        style={{
          display: 'flex', alignItems: 'center', gap: 4,
          padding: '8px 8px 8px 20px',
          borderRadius: 9999,
          border: '1px solid rgba(255,255,255,0.18)',
          backdropFilter: 'blur(24px)',
          WebkitBackdropFilter: 'blur(24px)',
        }}
      >
        {/* Logo mark */}
        <motion.div
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.94 }}
          data-hoverable
          style={{
            width: 34, height: 34, borderRadius: '50%',
            background: 'linear-gradient(135deg, #fff 0%, rgba(255,220,210,0.9) 100%)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontWeight: 900, fontSize: 11, letterSpacing: 1.5,
            color: '#1A0501', cursor: 'none', flexShrink: 0,
            boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
          }}
        >
          MR
        </motion.div>

        {/* Divider */}
        <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.15)', margin: '0 8px', flexShrink: 0 }} />

        {/* Nav links */}
        {navLinks.map((link, i) => (
          <motion.button
            key={i}
            onMouseEnter={() => setHovLink(i)}
            onMouseLeave={() => setHovLink(null)}
            data-hoverable
            style={{
              background: hovLink === i ? 'rgba(255,255,255,0.1)' : 'transparent',
              border: 'none',
              color: hovLink === i ? '#fff' : 'rgba(255,255,255,0.65)',
              fontSize: 13, fontWeight: 500, letterSpacing: 0.3,
              padding: '8px 16px', borderRadius: 9999,
              cursor: 'none', transition: 'background 0.2s, color 0.2s',
              whiteSpace: 'nowrap',
            }}
          >
            {link}
          </motion.button>
        ))}

        {/* Divider */}
        <div style={{ width: 1, height: 20, background: 'rgba(255,255,255,0.15)', margin: '0 4px', flexShrink: 0 }} />

        {/* CTA Login button */}
        <motion.button
          onClick={() => navigate('/login')}
          onMouseEnter={() => setHovBtn(true)}
          onMouseLeave={() => setHovBtn(false)}
          whileHover={{ scale: 1.03 }}
          whileTap={{ scale: 0.97 }}
          data-hoverable
          style={{
            background: hovBtn
              ? '#fff'
              : 'rgba(255,255,255,0.92)',
            color: '#1A0501',
            border: 'none',
            padding: '9px 22px', borderRadius: 9999,
            fontSize: 13, fontWeight: 700, letterSpacing: 0.4,
            cursor: 'none',
            boxShadow: hovBtn
              ? '0 4px 20px rgba(255,255,255,0.3)'
              : '0 2px 8px rgba(0,0,0,0.2)',
            transition: 'box-shadow 0.2s, background 0.2s',
            flexShrink: 0,
          }}
        >
          Log In →
        </motion.button>
      </motion.nav>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   CINEMATIC INTRO OVERLAY
───────────────────────────────────────────────────────────────────── */
function CinematicIntro() {
  const [done, setDone] = useState(false);
  useEffect(() => { setTimeout(() => setDone(true), 2400); }, []);
  if (done) return null;

  return (
    <motion.div
      initial={{ opacity: 1 }}
      animate={{ opacity: 0 }}
      transition={{ duration: 0.7, delay: 1.7 }}
      style={{
        position: 'fixed', inset: 0, background: '#0E0200', zIndex: 99999,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        flexDirection: 'column', gap: 24, pointerEvents: 'none',
      }}
    >
      <motion.div
        initial={{ scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        style={{
          width: 160, height: 3, background: 'linear-gradient(90deg, transparent, #fff, transparent)',
          transformOrigin: 'left',
        }}
      />
      <motion.p
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5, duration: 0.6 }}
        style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, letterSpacing: 4, textTransform: 'uppercase', fontFamily: 'Inter, sans-serif' }}
      >
        Examination Intelligence
      </motion.p>
    </motion.div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   STATS STRIP
───────────────────────────────────────────────────────────────────── */
function StatsStrip() {
  const stats = [
    { label: 'Questions Generated', value: 2800000, suffix: '+' },
    { label: 'Unique Paper Sets', value: 95000, suffix: '+' },
    { label: 'Exam Sessions', value: 18000, suffix: '+' },
    { label: 'Accuracy Rate', value: 99, suffix: '%' },
  ];
  return (
    <div style={{
      background: '#FAEEEB', padding: '80px 24px',
      display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
      gap: 40, maxWidth: 1200, margin: '0 auto',
    }}>
      {stats.map((s, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-60px' }}
          transition={{ duration: 0.7, delay: i * 0.12, ease: [0.22, 1, 0.36, 1] }}
          style={{ textAlign: 'center' }}
        >
          <div style={{
            fontSize: 'clamp(36px, 5vw, 64px)', fontWeight: 800,
            color: '#1A0501', letterSpacing: '-0.03em', lineHeight: 1,
          }}>
            <CountUp target={s.value} suffix={s.suffix} duration={2.2} />
          </div>
          <div style={{
            fontSize: 13, color: '#888', fontWeight: 500, letterSpacing: 1,
            textTransform: 'uppercase', marginTop: 8,
          }}>
            {s.label}
          </div>
        </motion.div>
      ))}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   ROOT
───────────────────────────────────────────────────────────────────── */
export default function LandingPage() {
  const navigate = useNavigate();
  const heroRef = useRef(null);

  const { scrollYProgress: hp } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });

  const heroScale = useTransform(hp, [0, 0.85, 1], [1, 1, 0.90]);
  const heroBR = useTransform(hp, [0.85, 1], [40, 100]);
  const heroOp = useTransform(hp, [0.95, 1], [1, 0.8]);

  const s1 = useTransform(hp, [0, 0.28], [1, 1.1]);
  const s2 = useTransform(hp, [0.28, 0.63], [1, 1.1]);
  const s3 = useTransform(hp, [0.63, 0.93], [1, 1.1]);
  const s4 = useTransform(hp, [0.93, 1], [1, 1.1]);

  const op1 = useTransform(hp, [0, 0.18, 0.28], [1, 1, 0]);
  const op2 = useTransform(hp, [0.28, 0.38, 0.53, 0.63], [0, 1, 1, 0]);
  const op3 = useTransform(hp, [0.63, 0.73, 0.88, 0.93], [0, 1, 1, 0]);
  const op4 = useTransform(hp, [0.93, 0.98, 1], [0, 1, 1]);
  const lineH = useTransform(hp, [0, 1], ['0%', '100%']);

  const heroTexts = [
    ['Upload your syllabus.', 'Let AI do the rest.'],
    ['Intelligent Analysis.', 'Deep learning at work.'],
    ['Question paper out.', 'Instantly.'],
    ['Unique student sets.', 'Zero duplication.'],
  ];

  return (
    <div style={{ background: '#1A0501', minHeight: '100vh', fontFamily: 'Inter, system-ui, sans-serif', cursor: 'none' }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        * { box-sizing: border-box; }
        ::selection { background: rgba(139,0,0,0.4); color: #fff; }
        body { cursor: none !important; }
        a, button { cursor: none !important; }
        @keyframes shimmer {
          0% { background-position: -200% center; }
          100% { background-position: 200% center; }
        }
        @keyframes pulse-ring {
          0% { transform: scale(0.8); opacity: 0.8; }
          100% { transform: scale(2.2); opacity: 0; }
        }
      `}</style>

      <MagneticCursor />
      <CinematicIntro />
      <Nav navigate={navigate} />

      {/* HERO  300vh sticky */}
      <div ref={heroRef} style={{ position: 'relative', height: '300vh', background: '#1A0501', zIndex: 10 }}>
        <motion.div style={{
          position: 'sticky', top: 0, width: '100%', height: '100vh',
          overflow: 'hidden',
          borderRadius: heroBR,
          opacity: heroOp,
          boxShadow: '0 24px 80px rgba(0,0,0,0.5)',
          scale: heroScale,
        }}>
          {/* Dark overlay */}
          <div style={{ position: 'absolute', inset: 0, background: 'rgba(0,0,0,0.42)', zIndex: 5 }} />

          {/* Glowing orbs */}
          <GlowOrbs />

          {/* Floating particles */}
          <Particles count={30} />

          {/* Hero images */}
          {[HERO1, HERO2, HERO3, HERO4].map((src, i) => (
            <motion.img
              key={i}
              src={src}
              style={{
                position: 'absolute', inset: 0, width: '100%', height: '100%',
                objectFit: 'cover', zIndex: 1,
                opacity: [op1, op2, op3, op4][i],
                scale: [s1, s2, s3, s4][i],
              }}
            />
          ))}

          {/* Progress line + animated headlines */}
          <div style={{
            position: 'absolute', zIndex: 20, bottom: 80, left: 80,
            display: 'flex', alignItems: 'center', height: 150, color: '#fff',
          }}>
            {/* Animated progress line */}
            <div style={{
              position: 'relative', width: 3, height: '100%',
              background: 'rgba(255,255,255,0.15)', borderRadius: 9999,
              marginRight: 36, overflow: 'hidden',
            }}>
              <motion.div style={{
                height: lineH, background: 'linear-gradient(180deg, #fff 0%, rgba(255,180,160,0.8) 100%)',
                position: 'absolute', top: 0, left: 0, width: '100%',
                borderRadius: 9999, transformOrigin: 'top',
                boxShadow: '0 0 12px rgba(255,255,255,0.6)',
              }} />
            </div>

            {/* Headlines with clip reveal */}
            <div style={{ position: 'relative', height: '100%', display: 'flex', alignItems: 'center', width: 700 }}>
              {[[op1, 0], [op2, 1], [op3, 2], [op4, 3]].map(([op, i]) => (
                <motion.h1
                  key={i}
                  style={{
                    opacity: op, position: 'absolute', left: 0,
                    fontSize: 'clamp(32px, 4.5vw, 68px)',
                    fontWeight: 900, letterSpacing: '-0.04em', lineHeight: 1.1,
                    textShadow: '0 2px 30px rgba(0,0,0,0.5)',
                    margin: 0,
                  }}
                >
                  <span style={{
                    background: 'linear-gradient(135deg, #fff 0%, rgba(255,220,210,0.9) 100%)',
                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                    backgroundClip: 'text',
                  }}>
                    {heroTexts[i][0]}
                  </span>
                  <br />
                  <span style={{ color: 'rgba(255,255,255,0.65)', fontWeight: 400 }}>
                    {heroTexts[i][1]}
                  </span>
                </motion.h1>
              ))}
            </div>
          </div>

          {/* Scroll hint */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 2.5, duration: 1 }}
            style={{
              position: 'absolute', bottom: 36, right: 48, zIndex: 20,
              display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10,
            }}
          >
            <span style={{ fontSize: 10, letterSpacing: 3, color: 'rgba(255,255,255,0.45)', textTransform: 'uppercase' }}>Scroll</span>
            <motion.div
              style={{ width: 1, height: 40, background: 'rgba(255,255,255,0.3)', transformOrigin: 'top' }}
              animate={{ scaleY: [0, 1, 0] }}
              transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.div>

          {/* Subtle bottom-right stat badge */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 2.8, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            style={{
              position: 'absolute', bottom: 88, right: 52, zIndex: 20,
              background: 'rgba(255,255,255,0.07)', backdropFilter: 'blur(20px)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 18, padding: '14px 22px',
              display: 'flex', flexDirection: 'column', gap: 4,
            }}
          >
            <span style={{ fontSize: 22, fontWeight: 800, color: '#fff', letterSpacing: '-0.03em', lineHeight: 1 }}>2.8M+</span>
            <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontWeight: 500, letterSpacing: 0.8, textTransform: 'uppercase' }}>Questions Generated</span>
          </motion.div>
        </motion.div>
      </div>

      {/* MARQUEE TICKER */}
      <InfiniteMarquee />

      {/* EXPERIENCE HIGHLIGHTS */}
      <ExperienceHighlights navigate={navigate} />

      {/* STATS STRIP */}
      <StatsStrip />

      {/* PINNED STORYTELLING */}
      <PartnershipStorytelling />

      {/* FINAL CTA */}
      <FinalCTA navigate={navigate} />
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   PARTNERSHIP STORYTELLING
───────────────────────────────────────────────────────────────────── */
function PartnershipStorytelling() {
  const sectionRef = useRef(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const steps = [
    {
      category: "Content Ingestion",
      title: "Syllabus Parsing",
      desc: "We're partnering with leading document engineers to transform static PDFs into dynamic curriculum nodes, ready for evaluation.",
      partners: ["Adobe", "DocuSign", "OpenAI"],
      img: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=2070&auto=format&fit=crop'
    },
    {
      category: "Intelligence",
      title: "AI Question Generation",
      desc: "Taking automated assessment to new heights with deep learning architectures that generate high-fidelity, peer-reviewed caliber questions.",
      partners: ["Anthropic", "Mistral", "Cohere"],
      img: 'https://images.unsplash.com/photo-1677442136019-21780ecad995?q=80&w=2070&auto=format&fit=crop'
    },
    {
      category: "Organization",
      title: "Paper Set Scaling",
      desc: "Building the infrastructure to support millions of unique paper sets simultaneously, ensuring zero duplication across global locations.",
      partners: ["AWS", "Google Cloud", "Azure"],
      img: 'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?q=80&w=2068&auto=format&fit=crop'
    },
    {
      category: "Analytics",
      title: "Predictive Outcomes",
      desc: "Researching the future of student success by identifying knowledge gaps before they impact high-stakes examination results.",
      partners: ["Tableau", "Snowflake", "SAS"],
      img: 'https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=2070&auto=format&fit=crop'
    },
    {
      category: "Technology",
      title: "Examination Core",
      desc: "Our technology stack enables instant paper delivery with robust offline-first capabilities for low-connectivity environments.",
      partners: ["MongoDB", "Redis", "Cloudflare"],
      img: 'https://images.unsplash.com/photo-1518770660439-4636190af475?q=80&w=2070&auto=format&fit=crop'
    },
    {
      category: "Regulation",
      title: "Compliance Shield",
      desc: "Partnering with educational boards to ensure every AI-generated paper meets regional standards and strict data privacy mandates.",
      partners: ["UNESCO", "CollegeBoard", "GDPR"],
      img: 'https://images.unsplash.com/photo-1550751827-4bd374c3f58b?q=80&w=2070&auto=format&fit=crop'
    }
  ];

  // ── All hooks at top level — never inside .map() ──
  const a0 = useTransform(scrollYProgress, [0, 0.16], [1, 0]);
  const a1 = useTransform(scrollYProgress, [0.11, 0.16, 0.32, 0.37], [0, 1, 1, 0]);
  const a2 = useTransform(scrollYProgress, [0.27, 0.33, 0.49, 0.54], [0, 1, 1, 0]);
  const a3 = useTransform(scrollYProgress, [0.44, 0.50, 0.66, 0.71], [0, 1, 1, 0]);
  const a4 = useTransform(scrollYProgress, [0.61, 0.67, 0.78, 0.83], [0, 1, 1, 0]);
  const a5 = useTransform(scrollYProgress, [0.83, 1], [0, 1]);
  const dotOpacities = [a0, a1, a2, a3, a4, a5];

  const c0 = useTransform(scrollYProgress, [0, 0.16], ['#1A0501', '#aaa']);
  const c1 = useTransform(scrollYProgress, [0.11, 0.16, 0.32, 0.37], ['#aaa', '#1A0501', '#1A0501', '#aaa']);
  const c2 = useTransform(scrollYProgress, [0.27, 0.33, 0.49, 0.54], ['#aaa', '#1A0501', '#1A0501', '#aaa']);
  const c3 = useTransform(scrollYProgress, [0.44, 0.50, 0.66, 0.71], ['#aaa', '#1A0501', '#1A0501', '#aaa']);
  const c4 = useTransform(scrollYProgress, [0.61, 0.67, 0.78, 0.83], ['#aaa', '#1A0501', '#1A0501', '#aaa']);
  const c5 = useTransform(scrollYProgress, [0.83, 1], ['#aaa', '#1A0501']);
  const stepColors = [c0, c1, c2, c3, c4, c5];

  const io0 = useTransform(scrollYProgress, [0, 0.16], [1, 0]);
  const io1 = useTransform(scrollYProgress, [0.11, 0.16, 0.32, 0.37], [0, 1, 1, 0]);
  const io2 = useTransform(scrollYProgress, [0.27, 0.33, 0.49, 0.54], [0, 1, 1, 0]);
  const io3 = useTransform(scrollYProgress, [0.44, 0.50, 0.66, 0.71], [0, 1, 1, 0]);
  const io4 = useTransform(scrollYProgress, [0.61, 0.67, 0.78, 0.83], [0, 1, 1, 0]);
  const io5 = useTransform(scrollYProgress, [0.83, 0.95], [0, 1]);
  const imgOpacities = [io0, io1, io2, io3, io4, io5];

  const is0 = useTransform(scrollYProgress, [0, 0.16], [1, 1.06]);
  const is1 = useTransform(scrollYProgress, [0.11, 0.16, 0.32, 0.37], [1.06, 1, 1, 1.06]);
  const is2 = useTransform(scrollYProgress, [0.27, 0.33, 0.49, 0.54], [1.06, 1, 1, 1.06]);
  const is3 = useTransform(scrollYProgress, [0.44, 0.50, 0.66, 0.71], [1.06, 1, 1, 1.06]);
  const is4 = useTransform(scrollYProgress, [0.61, 0.67, 0.78, 0.83], [1.06, 1, 1, 1.06]);
  const is5 = useTransform(scrollYProgress, [0.83, 1], [1.06, 1]);
  const imgScales = [is0, is1, is2, is3, is4, is5];

  const to0 = useTransform(scrollYProgress, [0, 0.16], [1, 0]);
  const to1 = useTransform(scrollYProgress, [0.11, 0.16, 0.32, 0.37], [0, 1, 1, 0]);
  const to2 = useTransform(scrollYProgress, [0.27, 0.33, 0.49, 0.54], [0, 1, 1, 0]);
  const to3 = useTransform(scrollYProgress, [0.44, 0.50, 0.66, 0.71], [0, 1, 1, 0]);
  const to4 = useTransform(scrollYProgress, [0.61, 0.67, 0.78, 0.83], [0, 1, 1, 0]);
  const to5 = useTransform(scrollYProgress, [0.83, 0.95], [0, 1]);
  const txtOpacities = [to0, to1, to2, to3, to4, to5];

  const ty0 = useTransform(scrollYProgress, [0, 0.16], [0, -24]);
  const ty1 = useTransform(scrollYProgress, [0.11, 0.16, 0.32, 0.37], [24, 0, 0, -24]);
  const ty2 = useTransform(scrollYProgress, [0.27, 0.33, 0.49, 0.54], [24, 0, 0, -24]);
  const ty3 = useTransform(scrollYProgress, [0.44, 0.50, 0.66, 0.71], [24, 0, 0, -24]);
  const ty4 = useTransform(scrollYProgress, [0.61, 0.67, 0.78, 0.83], [24, 0, 0, -24]);
  const ty5 = useTransform(scrollYProgress, [0.83, 0.95], [24, 0]);
  const txtYOffsets = [ty0, ty1, ty2, ty3, ty4, ty5];

  return (
    <div ref={sectionRef} style={{ height: '600vh', background: '#FAEEEB', position: 'relative' }}>
      <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>

        {/* Section header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          style={{
            position: 'absolute', top: 44, left: '50%', translateX: '-50%',
            fontSize: 11, letterSpacing: 3, color: '#888', textTransform: 'uppercase',
            fontWeight: 700,
          }}
        >
          Technology Partnerships
        </motion.div>

        <div style={{ width: '90%', maxWidth: 1400, display: 'grid', gridTemplateColumns: '1fr 2fr 1fr', gap: 60, alignItems: 'center' }}>

          {/* Left Column: Nav */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
            {steps.map((step, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <motion.div style={{
                  width: 8, height: 8, borderRadius: '50%', background: '#1A0501',
                  flexShrink: 0, opacity: dotOpacities[i],
                  boxShadow: '0 0 8px rgba(26,5,1,0.5)',
                }} />
                <motion.span style={{
                  fontSize: 15, fontWeight: 600, color: stepColors[i], lineHeight: 1.2,
                }}>
                  {step.title}
                </motion.span>
              </div>
            ))}
          </div>

          {/* Center Column: 3D Tilt Image Container */}
          <TiltCard style={{ position: 'relative', width: '100%', aspectRatio: '16/10', borderRadius: 28, overflow: 'hidden', boxShadow: '0 40px 100px rgba(0,0,0,0.18)' }}>
            {steps.map((step, i) => (
              <motion.img
                key={i}
                src={step.img}
                style={{
                  position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover',
                  opacity: imgOpacities[i],
                  scale: imgScales[i],
                }}
              />
            ))}
            {/* Gloss overlay for 3D depth */}
            <div style={{
              position: 'absolute', inset: 0, zIndex: 10,
              background: 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, transparent 60%)',
              borderRadius: 28, pointerEvents: 'none',
            }} />
          </TiltCard>

          {/* Right Column: Text & Partners */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 40, position: 'relative' }}>
            {steps.map((step, i) => (
              <motion.div
                key={i}
                style={{
                  position: 'absolute', width: '100%',
                  opacity: txtOpacities[i],
                  y: txtYOffsets[i],
                }}
              >
                <div style={{
                  fontSize: 11, fontWeight: 700, letterSpacing: 2.5, color: '#1A0501',
                  textTransform: 'uppercase', marginBottom: 14, opacity: 0.7,
                }}>
                  {step.category}
                </div>
                <p style={{ fontSize: 17, color: '#333', lineHeight: 1.7, marginBottom: 28, fontWeight: 400 }}>
                  {step.desc}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                  {step.partners.map((partner, pi) => (
                    <motion.div
                      key={pi}
                      whileHover={{ scale: 1.06, background: '#1A0501', color: '#fff' }}
                      style={{
                        padding: '7px 18px', borderRadius: 999,
                        border: '1px solid #1A0501',
                        fontSize: 12, fontWeight: 600, color: '#1A0501',
                        transition: 'background 0.2s, color 0.2s',
                        cursor: 'default',
                      }}
                      data-hoverable
                    >
                      {partner}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            ))}
            <div style={{ height: 300 }} />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   EXPERIENCE HIGHLIGHTS
───────────────────────────────────────────────────────────────────── */
function ExperienceHighlights({ navigate }) {
  const ref = useRef(null);
  const { scrollYProgress: p } = useScroll({
    target: ref,
    offset: ['start start', 'end end'],
  });

  const bgR = useTransform(p, [0.0, 0.3], [26, 250]);
  const bgG = useTransform(p, [0.0, 0.3], [5, 238]);
  const bgB = useTransform(p, [0.0, 0.3], [1, 235]);
  const bg = useMotionTemplate`rgb(${bgR},${bgG},${bgB})`;

  const hSz = useTransform(p, [0, 0.45], [9.5, 2.2]);
  const hSzV = useMotionTemplate`${hSz}vw`;
  const hYn = useTransform(p, [0, 0.45], [44, 3]);
  const hYV = useMotionTemplate`${hYn}vh`;
  const hOp = useTransform(p, [0, 0.05, 0.97, 1], [0, 1, 1, 1]);
  const hCn = useTransform(p, [0.1, 0.4], [245, 17]);
  const hCol = useMotionTemplate`rgb(${hCn},${hCn},${hCn})`;
  const lblO = useTransform(p, [0.08, 0.18], [0, 1]);

  const i1O = useTransform(p, [0.20, 0.32, 0.88, 0.96], [0, 1, 1, 0]);
  const i1S = useTransform(p, [0.22, 0.44, 0.52, 0.72], [0.06, 1, 1, 0.22]);
  const i1X = useTransform(p, [0.22, 0.44, 0.52, 0.72], [290, 290, 290, 28]);
  const i1Y = useTransform(p, [0.22, 0.44, 0.52, 0.72], [520, 103, 103, 80]);

  const i2O = useTransform(p, [0.58, 0.70, 0.92, 1.0], [0, 1, 1, 0]);
  const i2S = useTransform(p, [0.60, 0.76, 0.78, 0.90], [0.06, 1, 1, 0.22]);
  const i2X = useTransform(p, [0.60, 0.76, 0.78, 0.90], [680, 290, 290, 28]);
  const i2Y = useTransform(p, [0.60, 0.76, 0.78, 0.90], [470, 103, 103, 80]);

  const i3O = useTransform(p, [0.80, 0.92], [0, 1]);
  const i3S = useTransform(p, [0.82, 0.96], [0.06, 1]);
  const i3X = useTransform(p, [0.82, 0.96], [680, 290]);
  const i3Y = useTransform(p, [0.82, 0.96], [470, 103]);

  const t1O = useTransform(p, [0.44, 0.52, 0.55, 0.63], [0, 1, 1, 0]);
  const t2O = useTransform(p, [0.70, 0.78, 0.80, 0.88], [0, 1, 1, 0]);
  const t3O = useTransform(p, [0.88, 0.96], [0, 1]);

  const t1Y = useTransform(p, [0.44, 0.52, 0.55, 0.63], [20, 0, 0, -20]);
  const t2Y = useTransform(p, [0.70, 0.78, 0.80, 0.88], [20, 0, 0, -20]);
  const t3Y = useTransform(p, [0.88, 0.96], [20, 0]);

  const pCn = useTransform(p, [0.88, 1.0], [165, 17]);
  const pC = useMotionTemplate`rgb(${pCn},${pCn},${pCn})`;
  const pO = useTransform(p, [0.88, 1.0], [0, 1]);

  const img = {
    width: 480, height: 360, objectFit: 'cover',
    borderRadius: 22, display: 'block',
    boxShadow: '0 18px 56px rgba(0,0,0,0.22)',
  };

  const txtBase = {
    position: 'absolute', left: '65%', top: '50%', translateY: '-50%',
    width: 'calc(33% - 24px)', zIndex: 50,
    display: 'flex', flexDirection: 'column', gap: 16, pointerEvents: 'none',
  };

  return (
    <div ref={ref} style={{ position: 'relative', height: '520vh', width: '100%' }}>
      <motion.div style={{
        backgroundColor: bg,
        position: 'sticky', top: 0, left: 0, width: '100%', height: '100vh', overflow: 'hidden',
      }}>
        <motion.p style={{
          opacity: lblO, position: 'absolute', bottom: 28, left: 36, zIndex: 50,
          fontSize: 11, fontWeight: 700, letterSpacing: 2, color: '#888', textTransform: 'uppercase',
        }} />

        {/* Headline with shimmer gradient */}
        <motion.h2 style={{
          fontSize: hSzV, color: hCol, opacity: hOp,
          position: 'absolute', left: '50%', top: 0,
          translateX: '-50%', translateY: hYV,
          whiteSpace: 'nowrap', fontWeight: 800,
          letterSpacing: '-0.04em', lineHeight: 1,
          transformOrigin: 'top center', zIndex: 30, margin: 0,
        }}>
          Smarter Exams, Zero Effort.
        </motion.h2>

        {/* IMG 1 */}
        <motion.div style={{
          position: 'absolute', left: 0, top: 0,
          x: i1X, y: i1Y, scale: i1S, opacity: i1O,
          transformOrigin: 'top left', zIndex: 10,
        }}>
          <img src={IMG1} alt="Exam dashboard" style={img} />
        </motion.div>

        {/* IMG 2 */}
        <motion.div style={{
          position: 'absolute', left: 0, top: 0,
          x: i2X, y: i2Y, scale: i2S, opacity: i2O,
          transformOrigin: 'top left', zIndex: 12,
        }}>
          <img src={IMG2} alt="AI PDF analysis" style={img} />
        </motion.div>

        {/* IMG 3 */}
        <motion.div style={{
          position: 'absolute', left: 0, top: 0,
          x: i3X, y: i3Y, scale: i3S, opacity: i3O,
          transformOrigin: 'top left', zIndex: 14,
        }}>
          <img src={IMG3} alt="Students taking exam" style={img} />
        </motion.div>

        {/* TEXT PANELS */}
        <motion.div style={{ ...txtBase, opacity: t1O, y: t1Y }}>
          <span style={stepLabel}>Step 01</span>
          <p style={stepText}>
            Instructors upload class PDFs. Our AI reads every page and identifies key topics automatically.
          </p>
          <AnimatedLink href="#">Learn How It Works</AnimatedLink>
        </motion.div>

        <motion.div style={{ ...txtBase, opacity: t2O, y: t2Y }}>
          <span style={stepLabel}>Step 02</span>
          <p style={stepText}>
            AI generates a complete question paper — MCQs, True/False, and Fill-in-the-blanks — in seconds.
          </p>
          <AnimatedLink href="#">See Question Types</AnimatedLink>
        </motion.div>

        <motion.div style={{ ...txtBase, opacity: t3O, y: t3Y }}>
          <span style={stepLabel}>Step 03</span>
          <p style={stepText}>
            Students are split into unique sets automatically. Same difficulty, zero duplication.
          </p>
          <AnimatedLink href="#">Explore Student Sets</AnimatedLink>
        </motion.div>

        <motion.p style={{
          color: pC, opacity: pO,
          position: 'absolute', bottom: 52, left: '50%',
          translateX: '-50%', zIndex: 40,
          fontSize: 14, fontWeight: 400, lineHeight: 1.8,
          maxWidth: 520, textAlign: 'center', width: '88%', margin: 0,
        }} />
      </motion.div>
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────────────
   ANIMATED UNDERLINE LINK
───────────────────────────────────────────────────────────────────── */
function AnimatedLink({ href, children }) {
  const [hov, setHov] = useState(false);
  return (
    <a
      href={href}
      onMouseEnter={() => setHov(true)}
      onMouseLeave={() => setHov(false)}
      data-hoverable
      style={{
        color: '#111', fontSize: 13, fontWeight: 600,
        textDecoration: 'none', display: 'inline-flex',
        flexDirection: 'column', width: 'fit-content',
      }}
    >
      {children}
      <motion.span
        style={{
          display: 'block', height: 2, background: '#111',
          transformOrigin: 'left',
        }}
        animate={{ scaleX: hov ? 1 : 0.3 }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      />
    </a>
  );
}

/* shared text panel sub-styles */
const stepLabel = {
  fontSize: 11, fontWeight: 700, letterSpacing: 2.5,
  color: '#1A0501', textTransform: 'uppercase',
};
const stepText = {
  color: '#111', fontSize: 20, fontWeight: 600,
  lineHeight: 1.6, letterSpacing: '-0.01em', margin: 0,
};

/* ─────────────────────────────────────────────────────────────────────
   FINAL CTA
───────────────────────────────────────────────────────────────────── */
function FinalCTA({ navigate }) {
  const [hov, setHov] = useState(false);

  return (
    <div style={{
      background: '#FAEEEB', width: '100%',
      padding: '128px 24px 192px',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center', textAlign: 'center',
      overflow: 'hidden', position: 'relative',
    }}>
      {/* Decorative noise blur orbs */}
      {[
        { left: '10%', top: '30%', color: 'rgba(139,0,0,0.07)' },
        { left: '80%', top: '60%', color: 'rgba(139,0,0,0.05)' },
      ].map((o, i) => (
        <motion.div
          key={i}
          style={{
            position: 'absolute', left: o.left, top: o.top,
            width: 400, height: 400, borderRadius: '50%',
            background: o.color, filter: 'blur(80px)', pointerEvents: 'none',
          }}
          animate={{ scale: [1, 1.4, 1], rotate: [0, 90, 0] }}
          transition={{ duration: 20, repeat: Infinity, ease: 'linear' }}
        />
      ))}

      <motion.div
        initial={{ opacity: 0, y: 50, scale: 0.97 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, margin: '-100px' }}
        transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
        style={{ maxWidth: 900, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 56, position: 'relative', zIndex: 1 }}
      >
        {/* Eyebrow */}
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.2 }}
          style={{ margin: 0, fontSize: 11, fontWeight: 700, letterSpacing: 3, color: '#888', textTransform: 'uppercase' }}
        >
          Ready to transform your exams?
        </motion.p>

        <div style={{
          fontSize: 'clamp(28px, 4.8vw, 52px)',
          fontWeight: 800, letterSpacing: '-0.03em',
          color: '#111', lineHeight: 1.1, margin: 0,
        }}>
          <SplitText
            text="Imagine never writing a question paper by hand again."
            delay={0.1}
            stagger={0.018}
          />
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.5, duration: 0.8 }}
          style={{ margin: 0, fontSize: 18, color: '#555', fontWeight: 400, lineHeight: 1.7, maxWidth: 600 }}
        >
          Upload your class material, let AI generate the exam, assign unique sets to every student, and track results — all in one place.
        </motion.p>

        {/* CTA Button with animated border */}
        <motion.button
          onClick={() => navigate('/login')}
          onMouseEnter={() => setHov(true)}
          onMouseLeave={() => setHov(false)}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          data-hoverable
          style={{
            position: 'relative', overflow: 'hidden',
            background: '#1A0501',
            color: '#fff', padding: '22px 64px',
            borderRadius: 9999, fontSize: 16,
            fontWeight: 700, letterSpacing: 0.8,
            border: 'none', cursor: 'none',
            boxShadow: hov
              ? '0 20px 60px rgba(26,5,1,0.35), 0 0 0 1px rgba(255,255,255,0.1) inset'
              : '0 8px 30px rgba(26,5,1,0.2)',
            transition: 'box-shadow 0.3s',
          }}
        >
          {/* Shimmer on hover */}
          <motion.span
            style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(105deg, transparent 40%, rgba(255,255,255,0.12) 50%, transparent 60%)',
              backgroundSize: '200% 100%',
            }}
            animate={hov ? { backgroundPosition: ['200% center', '-200% center'] } : {}}
            transition={{ duration: 0.7, ease: 'linear' }}
          />
          <span style={{ position: 'relative', zIndex: 1 }}>Get Started as Instructor →</span>
        </motion.button>

        {/* Social proof */}
        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.8, duration: 0.7 }}
          style={{ display: 'flex', alignItems: 'center', gap: 16 }}
        >
          <div style={{ display: 'flex' }}>
            {['#E8A89C', '#D4917F', '#C07A65', '#A86350'].map((c, i) => (
              <div key={i} style={{
                width: 32, height: 32, borderRadius: '50%',
                background: c, border: '2px solid #FAEEEB',
                marginLeft: i === 0 ? 0 : -10,
              }} />
            ))}
          </div>
          <p style={{ margin: 0, fontSize: 13, color: '#888', fontWeight: 500 }}>
            Trusted by <strong style={{ color: '#333' }}>2,000+</strong> educators worldwide
          </p>
        </motion.div>
      </motion.div>
    </div>
  );
}


