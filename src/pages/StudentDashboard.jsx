import React, { useEffect, useState, useRef } from "react";
import { classAPI } from "../entities/class";
import testAPI from "../entities/test";
import { useNavigate } from "react-router-dom";
import { motion, useScroll, useTransform, AnimatePresence, useSpring } from "framer-motion";
import {
  FiBook, FiClipboard, FiArrowRight, FiClock, FiCheckCircle,
  FiAlertCircle, FiFileText, FiDownload, FiEye, FiRefreshCcw,
  FiLogOut, FiChevronDown, FiActivity, FiStar,
} from "react-icons/fi";
import progressAPI from "../entities/progress";
import retestAPI from "../entities/retest";
import { useAuth } from "../context/AuthContext";

export default function StudentDashboard() {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [classes, setClasses] = useState([]);
  const [classesProgress, setClassesProgress] = useState([]);
  const [tests, setTests] = useState([]);
  const [filter, setFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [retestRequests, setRetestRequests] = useState([]);
  const [requestingId, setRequestingId] = useState(null);
  const [navSolid, setNavSolid] = useState(false);
  const studentId = localStorage.getItem("id");
  const studentName = localStorage.getItem("name");
  const userRole = localStorage.getItem("role") || "User";

  const containerRef = useRef(null);
  const heroRef = useRef(null);
  const classesRef = useRef(null);
  const testsRef = useRef(null);

  const { scrollY } = useScroll({ container: containerRef });
  const heroY = useTransform(scrollY, [0, 500], [0, 200]);
  const heroOp = useTransform(scrollY, [0, 400], [1, 0]);
  const heroScale = useTransform(scrollY, [0, 400], [1, 0.9]);

  useEffect(() => { loadData(); }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const onScroll = () => setNavSolid(el.scrollTop > 80);
    el.addEventListener("scroll", onScroll);
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const cd = await classAPI.getAllClasses(studentId, userRole);
      setClasses(cd || []);
      const pr = await progressAPI.getStudentAllClassesProgress(studentId);
      if (pr.data.success) setClassesProgress(pr.data.data);
      const td = await testAPI.getAllTests(studentId, userRole);
      const rr = await retestAPI.getStudentRequests(studentId);
      setRetestRequests(rr.data || []);
      setTests((td || []).map(t => ({
        id: t.id, test_set_id: t.test_set_id, test_id: t.test_id,
        title: t.title || t.test_title,
        status: t.score !== null ? "completed" : "available",
        score: t.score, total_questions: t.total_questions || 0,
        exam_type: t.exam_type, duration: t.duration_minutes,
        class_id: t.class_id, submitted_at: t.submitted_at,
      })));
    } catch (e) { console.error(e); setTests([]); }
    finally { setLoading(false); }
  };

  const goClass = (id) => navigate(`/${id}/docs`);
  const goTest = (id, tsid, st) => {
    if (st === "available" || st === "in-progress") navigate(`/${tsid || id}/questions`);
  };
  const handleRetest = async (test) => {
    try {
      setRequestingId(test.id);
      await retestAPI.requestRetest({ student_id: studentId, class_id: test.class_id, test_id: test.test_id, score: test.score, total_questions: test.total_questions, attempted_at: test.submitted_at });
      await loadData();
      alert("✅ Retest request submitted!");
    } catch (e) { alert(`❌ ${e.response?.data?.message || "Failed"}`); }
    finally { setRequestingId(null); }
  };

  const scrollTo = (ref) => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  const done = tests.filter(t => t.status === "completed");
  const open = tests.filter(t => t.status !== "completed");
  const avg = done.length ? Math.round(done.reduce((a, t) => a + (t.score / t.total_questions) * 100, 0) / done.length) : 0;
  const filtered = tests.filter(t => filter === "completed" ? t.status === "completed" : filter === "unattempted" ? t.status !== "completed" : true);

  if (loading) return (
    <div style={{ height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#1A0501" }}>
      <style>{`@import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        @keyframes sp{to{transform:rotate(360deg)}}`}</style>
      <div style={{ textAlign: "center" }}>
        <div style={{ width: 36, height: 36, margin: "0 auto 14px", borderRadius: "50%", border: "2.5px solid rgba(255,255,255,.15)", borderTopColor: "#fff", animation: "sp .7s linear infinite" }} />
        <p style={{ fontSize: 13, color: "rgba(255,255,255,.5)", fontFamily: "Inter,sans-serif" }}>Preparing your space...</p>
      </div>
    </div>
  );

  return (
    <div ref={containerRef} style={{ height: "100vh", overflowY: "auto", overflowX: "hidden", background: "#fdfcfb", fontFamily: "Inter,system-ui,sans-serif", scrollBehavior: "smooth" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        *{box-sizing:border-box;margin:0;padding:0}
        ::selection{background:rgba(26,5,1,.12)}
        .glass-nav{backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px)}
        .premium-card{background:#fff;border:1px solid #f0ebe8;border-radius:24px;transition:all .4s cubic-bezier(.22,1,.36,1)}
        .premium-card:hover{border-color:#1A0501;box-shadow:0 15px 40px rgba(26,5,1,.08);transform:translateY(-5px)}
        .stat-glass{background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.1);backdrop-filter:blur(10px);border-radius:20px;padding:20px 24px;transition:all .3s}
        .stat-glass:hover{background:rgba(255,255,255,.1);border-color:rgba(255,255,255,.2);transform:scale(1.05)}
        .circle-progress{transition:stroke-dashoffset 1.5s cubic-bezier(.22,1,.36,1)}
        @keyframes float{0%,100%{transform:translateY(0)}50%{transform:translateY(-10px)}}
      `}</style>

      {/* ═══ FLOATING SMART NAVBAR ═══ */}
      <div style={{
        position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)",
        zIndex: 1000, width: "min(94%, 1200px)",
      }}>
        <motion.nav
          initial={{ y: -50, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: .8, ease: [.22, 1, .36, 1] }}
          className="glass-nav"
          style={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            padding: "8px 24px", borderRadius: 24,
            background: navSolid ? "rgba(26,5,1,.95)" : "rgba(26,5,1,.75)",
            border: "1px solid rgba(255,255,255,.15)",
            boxShadow: navSolid ? "0 15px 40px rgba(0,0,0,.3)" : "0 10px 30px rgba(0,0,0,.1)",
            transition: "all .4s ease",
          }}
        >
          {/* Brand */}
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 34, height: 34, borderRadius: 10,
              background: "linear-gradient(135deg, #fff, #ddd)",
              display: "flex", alignItems: "center", justifyContent: "center",
              boxShadow: "0 4px 12px rgba(255,255,255,.2)",
            }}>
              <span style={{ color: "#1A0501", fontWeight: 900, fontSize: 13, letterSpacing: 1 }}>M</span>
            </div>
            <span style={{ fontSize: 14, fontWeight: 800, color: "#fff", letterSpacing: "-.02em" }}>Exam Portal</span>
          </div>

          {/* Quick Links */}
          <div style={{ display: "flex", gap: 4, background: "rgba(255,255,255,.05)", padding: 4, borderRadius: 12 }}>
            {[
              { label: "Overview", ref: heroRef },
              { label: "Classes", ref: classesRef },
              { label: "Tests", ref: testsRef },
            ].map(n => (
              <button key={n.label} onClick={() => scrollTo(n.ref)}
                style={{
                  padding: "6px 16px", borderRadius: 10, border: "none",
                  background: "transparent", color: "rgba(255,255,255,.6)",
                  fontSize: 12, fontWeight: 600, cursor: "pointer",
                  transition: "all .2s",
                }}
                onMouseEnter={e => { e.currentTarget.style.color = "#fff"; e.currentTarget.style.background = "rgba(255,255,255,.1)"; }}
                onMouseLeave={e => { e.currentTarget.style.color = "rgba(255,255,255,.6)"; e.currentTarget.style.background = "transparent"; }}
              >{n.label}</button>
            ))}
          </div>

          {/* User Profile */}
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <button onClick={logout}
              style={{
                display: "flex", alignItems: "center", gap: 6, padding: "6px 14px",
                borderRadius: 12, border: "1px solid rgba(255,255,255,.2)",
                background: "rgba(255,255,255,.1)", color: "#fff",
                fontSize: 11, fontWeight: 600, cursor: "pointer", transition: "all .3s",
              }}
              onMouseEnter={e => { e.currentTarget.style.background = "#fff"; e.currentTarget.style.color = "#1A0501"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,.1)"; e.currentTarget.style.color = "#fff"; }}
            ><FiLogOut size={12} />Sign Out</button>
          </div>
        </motion.nav>
      </div>

      {/* ═══ PARALLAX HERO SECTION ═══ */}
      <section ref={heroRef} style={{
        position: "relative", height: "100vh", background: "#1A0501",
        display: "flex", alignItems: "center", justifyContent: "center",
        overflow: "hidden",
      }}>
        {/* Parallax Content Container */}
        <motion.div style={{
          position: "relative", zIndex: 10, textAlign: "center",
          y: heroY, opacity: heroOp, scale: heroScale,
          maxWidth: 900, padding: "0 40px",
        }}>
          <motion.div initial={{ scale: 0, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", damping: 15, delay: .2 }}
            style={{ width: 80, height: 80, borderRadius: 24, background: "rgba(255,255,255,.05)", border: "1px solid rgba(255,255,255,0.1)", margin: "0 auto 24px", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <FiActivity size={32} color="#fff" style={{ animation: "float 3s ease-in-out infinite" }} />
          </motion.div>

          <motion.h1
            initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            transition={{ delay: .4, duration: 1 }}
            style={{ fontSize: "clamp(32px, 5vw, 44px)", fontWeight: 800, color: "#fff", letterSpacing: "-.03em", lineHeight: 1.1, marginBottom: 16 }}>
            Excellence in <br />
            <span style={{ color: "rgba(255,255,255,.4)" }}>Map Reading.</span>
          </motion.h1>

          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: .6, duration: 1 }}
            style={{ fontSize: 13, color: "rgba(255,255,255,.3)", maxWidth: 500, margin: "0 auto 40px", lineHeight: 1.6 }}>
            Welcome back, {studentName}. You have <span style={{ color: "#fff", fontWeight: 700 }}>{open.length} tests</span> waiting for completion.
          </motion.p>

          {/* Floating Stats Grid */}
          <motion.div initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
            transition={{ delay: .8, duration: .8 }}
            style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, width: "100%", maxWidth: 640, margin: "0 auto" }}>
            {[
              { val: classes.length, lab: "Active Classes", icon: FiBook },
              { val: open.length, lab: "Pending Tests", icon: FiClock },
              { val: done.length, lab: "Completed", icon: FiCheckCircle },
              { val: `${avg}%`, lab: "Avg. Accuracy", icon: FiStar },
            ].map((s, i) => (
              <div key={i} className="stat-glass" style={{ padding: "16px 20px" }}>
                <s.icon size={14} color="rgba(255,255,255,.3)" style={{ marginBottom: 10 }} />
                <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", letterSpacing: "-.01em" }}>{s.val}</div>
                <div style={{ fontSize: 9, color: "rgba(255,255,255,.3)", textTransform: "uppercase", fontWeight: 700, letterSpacing: .5, marginTop: 2 }}>{s.lab}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>

        {/* Ambient background particles */}
        <div style={{ position: "absolute", inset: 0, zIndex: 1 }}>
          {[...Array(15)].map((_, i) => (
            <motion.div key={i} style={{
              position: "absolute", width: 2 + Math.random() * 4, height: 2 + Math.random() * 4,
              borderRadius: "50%", background: "#fff", opacity: 0.1,
              left: `${Math.random() * 100}%`, top: `${Math.random() * 100}%`,
            }}
              animate={{ y: [-20, 20, -20], opacity: [0.1, 0.4, 0.1] }}
              transition={{ duration: 4 + Math.random() * 4, repeat: Infinity, ease: "easeInOut", delay: Math.random() * 5 }}
            />
          ))}
        </div>

        <motion.div style={{ position: "absolute", bottom: 40, left: "50%", x: "-50%", zIndex: 10 }}
          animate={{ y: [0, 10, 0] }} transition={{ duration: 2, repeat: Infinity }}>
          <FiChevronDown size={32} color="rgba(255,255,255,.2)" cursor="pointer" onClick={() => scrollTo(classesRef)} />
        </motion.div>
      </section>

      {/* ═══ CONTENT SECTION ═══ */}
      <div style={{ position: "relative", zIndex: 20, background: "#fdfcfb", borderRadius: "40px 40px 0 0", marginTop: -40, paddingBottom: 100 }}>

        {/* Classes Section */}
        <section ref={classesRef} style={{ maxWidth: 1100, margin: "0 auto", padding: "80px 40px 40px" }}>
          <div style={{ marginBottom: 32, display: "flex", justifyContent: "space-between", alignItems: "flex-end" }}>
            <div>
              <p style={{ fontSize: 10, fontWeight: 700, color: "#1A0501", opacity: 0.3, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 4 }}>My Workspace</p>
              <h2 style={{ fontSize: 26, fontWeight: 800, color: "#1A0501", letterSpacing: "-.02em" }}>Enrolled Classes</h2>
            </div>
          </div>

          {classes.length === 0 ? (
            <div className="premium-card" style={{ padding: "60px 40px", textAlign: "center" }}>
              <FiBook size={32} color="#f0ebe8" style={{ marginBottom: 12 }} />
              <h3 style={{ fontSize: 16, fontWeight: 800, color: "#1A0501" }}>Your desk is clean.</h3>
              <p style={{ fontSize: 13, color: "#9a8e88", marginTop: 4 }}>You haven't been assigned to any classes yet.</p>
            </div>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16 }}>
              {classes.map((c, i) => {
                const p = classesProgress.find(p => p.class_id === c.id);
                const pct = parseFloat(p?.overall_completion_percentage || 0);

                return (
                  <motion.div key={c.id}
                    initial={{ opacity: 0, scale: 0.98 }} whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }} transition={{ delay: i * .05 }}
                    className="premium-card" onClick={() => goClass(c.id)}
                    style={{ padding: "18px 24px", cursor: "pointer", display: "flex", gap: 20, alignItems: "center", borderRadius: 16 }}>

                    {/* Radial Progress */}
                    <div style={{ position: "relative", width: 52, height: 52, flexShrink: 0 }}>
                      <svg width="52" height="52" viewBox="0 0 52 52">
                        <circle cx="26" cy="26" r="22" fill="none" stroke="#f5f0ee" strokeWidth="4.5" />
                        <motion.circle cx="26" cy="26" r="22" fill="none"
                          stroke={pct >= 100 ? "#16A34A" : "#1A0501"}
                          strokeWidth="4.5" strokeLinecap="round" strokeDasharray="138.2"
                          initial={{ strokeDashoffset: 138.2 }}
                          whileInView={{ strokeDashoffset: 138.2 - (pct / 100) * 138.2 }}
                          transition={{ duration: 1.2, delay: .3 }}
                          style={{ transform: "rotate(-90deg)", transformOrigin: "50% 50%" }}
                        />
                      </svg>
                      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 900, color: "#1A0501" }}>
                        {pct.toFixed(0)}%
                      </div>
                    </div>

                    <div style={{ flex: 1 }}>
                      <h4 style={{ fontSize: 15, fontWeight: 700, color: "#1A0501", marginBottom: 2 }}>{c.class_name}</h4>
                      <p style={{ fontSize: 11, color: "#9a8e88" }}>{p?.completed_documents || 0} / {p?.total_documents || 0} units</p>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          )}
        </section>

        {/* Tests Section */}
        <section ref={testsRef} style={{ maxWidth: 1100, margin: "0 auto", padding: "20px 40px 100px" }}>
          <div style={{ marginBottom: 32, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <h2 style={{ fontSize: 26, fontWeight: 800, color: "#1A0501", letterSpacing: "-.02em" }}>Assessments</h2>
            <div style={{ display: "flex", background: "#f5f0ee", padding: 3, borderRadius: 12 }}>
              {["all", "unattempted", "completed"].map(f => (
                <button key={f} onClick={() => setFilter(f)}
                  style={{
                    padding: "6px 16px", borderRadius: 9, border: "none", fontSize: 11, fontWeight: 700,
                    background: filter === f ? "#fff" : "transparent",
                    color: filter === f ? "#1A0501" : "#9a8e88",
                    cursor: "pointer", transition: "all .2s",
                  }}>{f.charAt(0).toUpperCase() + f.slice(1)}</button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <AnimatePresence mode="popLayout">
              {filtered.map((t, i) => {
                const sp = t.status === "completed" ? Math.round((t.score / t.total_questions) * 100) : null;
                const er = retestRequests.find(r => r.test_id === t.test_id);
                const cp = classesProgress.find(p => p.class_id === t.class_id);
                const isProgressDone = parseFloat(cp?.overall_completion_percentage || 0) >= 99.9;

                return (
                  <motion.div key={t.id}
                    layout initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="premium-card"
                    onClick={() => goTest(t.id, t.test_set_id, t.status)}
                    style={{ padding: "16px 24px", cursor: t.status !== "completed" ? "pointer" : "default", borderRadius: 16 }}>

                    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                      <div style={{ width: 40, height: 40, borderRadius: 12, background: t.status === "completed" ? (sp >= 50 ? "#F0FDF4" : "#FEF2F2") : "#1A0501", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                        {t.status === "completed"
                          ? (sp >= 50 ? <FiCheckCircle size={18} color="#16A34A" /> : <FiAlertCircle size={18} color="#DC2626" />)
                          : <FiFileText size={18} color="#fff" />
                        }
                      </div>

                      <div style={{ flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 2 }}>
                          <h4 style={{ fontSize: 15, fontWeight: 700, color: "#1A0501" }}>{t.title}</h4>
                          {t.status === "completed" && (
                            <span style={{ fontSize: 11, fontWeight: 800, color: sp >= 50 ? "#16A34A" : "#DC2626" }}>{sp}% Correct</span>
                          )}
                        </div>
                        <div style={{ display: "flex", gap: 8, fontSize: 11, color: "#9a8e88", fontWeight: 500, alignItems: "center", flexWrap: "wrap" }}>
                          <span style={{ display: "flex", alignItems: "center", gap: 4 }}><FiClipboard size={12} />{t.total_questions} Questions</span>
                          {t.exam_type === "TIMED" ? (
                            <span style={{
                              display: "inline-flex", alignItems: "center", gap: 5,
                              padding: "3px 10px", borderRadius: 20,
                              background: "linear-gradient(135deg,#fff8e1,#fff3cd)",
                              border: "1px solid #f59e0b",
                              fontSize: 10, fontWeight: 800, color: "#b45309",
                              letterSpacing: ".04em",
                            }}>
                              <FiClock size={10} style={{ color: "#f59e0b" }} />
                              TIMED{t.duration ? ` · ${t.duration} min` : ""}
                            </span>
                          ) : (
                            <span style={{
                              display: "inline-flex", alignItems: "center", gap: 5,
                              padding: "3px 10px", borderRadius: 20,
                              background: "#f0fdf4", border: "1px solid #86efac",
                              fontSize: 10, fontWeight: 800, color: "#15803d",
                              letterSpacing: ".04em",
                            }}>
                              ✓ UNTIMED
                            </span>
                          )}
                        </div>
                      </div>

                      <div style={{ display: "flex", gap: 8 }}>
                        {t.status === "completed" ? (
                          <>
                            <button onClick={e => { e.stopPropagation(); navigate(`/review/${t.test_set_id}/${studentId}`); }}
                              style={{ padding: "8px 16px", borderRadius: 10, border: "1px solid #f0ebe8", background: "none", color: "#1A0501", fontSize: 11, fontWeight: 700, cursor: "pointer", transition: "all .2s" }}
                              onMouseEnter={e => e.currentTarget.style.borderColor = "#1A0501"}
                              onMouseLeave={e => e.currentTarget.style.borderColor = "#f0ebe8"}
                            >Review</button>
                            <button onClick={e => { e.stopPropagation(); window.open(`${import.meta.env.VITE_API_URL || "http://localhost:5000"}/score/download/${t.test_set_id}/${studentId}`, "_blank"); }}
                              style={{ width: 34, height: 34, borderRadius: 10, border: "1px solid #f0ebe8", background: "none", display: "flex", alignItems: "center", justifyContent: "center", cursor: "pointer", transition: "all .2s" }}
                              onMouseEnter={e => e.currentTarget.style.borderColor = "#1A0501"}
                              onMouseLeave={e => e.currentTarget.style.borderColor = "#f0ebe8"}
                            ><FiDownload size={14} /></button>
                          </>
                        ) : (
                          <button style={{ padding: "8px 20px", borderRadius: 10, background: "#1A0501", color: "#fff", border: "none", fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 6, boxShadow: "0 6px 20px rgba(26,5,1,0.15)" }}>
                            Start Assessment <FiArrowRight size={14} />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Retest Row */}
                    {t.status === "completed" && sp < 50 && (
                      <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid #f0ebe8", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                        <div style={{ fontSize: 11, color: "#9a8e88", fontWeight: 500 }}>
                          {isProgressDone
                            ? "Score below benchmark. You may request a retest."
                            : "Complete resources to unlock retest."}
                        </div>
                        {er ? (
                          <div style={{ fontSize: 11, fontWeight: 800, color: er.status === "Pending" ? "#1D4ED8" : "#16A34A", padding: "6px 14px", borderRadius: 8, background: er.status === "Pending" ? "#EFF6FF" : "#F0FDF4" }}>
                            Status: {er.status}
                          </div>
                        ) : (
                          <button
                            onClick={e => { e.stopPropagation(); if (isProgressDone) handleRetest(t); }}
                            disabled={!isProgressDone || requestingId === t.id}
                            style={{
                              padding: "8px 16px", borderRadius: 10, fontSize: 11, fontWeight: 800,
                              background: isProgressDone ? "#DC2626" : "#f0ebe8",
                              color: isProgressDone ? "#fff" : "#9a8e88",
                              border: "none", cursor: isProgressDone ? "pointer" : "not-allowed"
                            }}
                          >
                            {requestingId === t.id ? "..." : "Request Retest"}
                          </button>
                        )}
                      </div>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </section>
      </div>


    </div>
  );
}