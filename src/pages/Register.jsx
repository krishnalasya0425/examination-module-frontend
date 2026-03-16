import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import api from "../entities/axios";
import { useNavigate, Link } from "react-router-dom";
import InfoModal from "../components/InfoModal";
import { FiEye, FiEyeOff, FiCheck, FiChevronRight, FiChevronLeft, FiArrowRight, FiUser, FiBookOpen, FiFileText } from "react-icons/fi";

const REGISTERABLE_ROLES = [
  { value: "User", label: "Student", desc: "Take exams and view results", icon: FiUser },
  { value: "Instructor", label: "Instructor", desc: "Manage classes and curriculum", icon: FiBookOpen },
  { value: "Examiner", label: "Examiner", desc: "Create and manage exam papers", icon: FiFileText },
];

const RANKS = [
  "Sepoy (Sep)", "Rifleman (RFN)", "Lance Naik (L/Nk)", "Naik (Nk)",
  "Havildar (Hav)", "Naib Subedar (Nb Sub)", "Subedar (Sub)",
  "Subedar Major (Sub Maj)", "Lieutenant (Lt)", "Captain (Capt)",
  "Major (Maj)", "Lieutenant Colonel (Lt Col)", "Colonel (Col)", "Others",
];

export default function Register() {
  const navigate = useNavigate();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState({
    name: "",
    rank: "",
    unit: "",
    course_no: "",
    army_no: "",
    role: "",
    password: "",
  });

  const [showPassword, setShowPassword] = useState(false);
  const [isOtherRank, setIsOtherRank] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const [modal, setModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "info",
  });

  const closeModal = () => {
    setModal((prev) => ({ ...prev, isOpen: false }));
    if (modal.type === "success") navigate("/login");
  };

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleRankChange = (e) => {
    const value = e.target.value;
    if (value === "Others") {
      setIsOtherRank(true);
      setForm({ ...form, rank: "" });
    } else {
      setIsOtherRank(false);
      setForm({ ...form, rank: value });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const response = await api.post("/auth/register", form);
      setModal({
        isOpen: true,
        title: "Success",
        message: response.data.message || "Registration submitted.",
        type: "success",
      });
    } catch (err) {
      let errorMessage = "Registration failed";
      if (err.response?.data?.message) errorMessage = err.response.data.message;
      setModal({
        isOpen: true,
        title: "Error",
        message: errorMessage,
        type: "error",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap');
        .auth-page * { box-sizing: border-box; font-family: 'Inter', system-ui, -apple-system, sans-serif; }
        .auth-page { margin: 0; padding: 0; }

        .auth-input {
          width: 100%;
          padding: 11px 14px;
          font-size: 13px;
          font-weight: 400;
          color: #1A0501;
          background: #fff;
          border: 1.5px solid #e5ddd9;
          border-radius: 10px;
          outline: none;
          transition: border-color 0.25s ease, box-shadow 0.25s ease;
        }
        .auth-input::placeholder { color: #c4b8b2; font-weight: 400; }
        .auth-input:focus {
          border-color: #1A0501;
          box-shadow: 0 0 0 3px rgba(26, 5, 1, 0.06);
        }
        .auth-select {
          width: 100%;
          padding: 11px 14px;
          font-size: 13px;
          font-weight: 400;
          color: #1A0501;
          background: #fff;
          border: 1.5px solid #e5ddd9;
          border-radius: 10px;
          outline: none;
          transition: border-color 0.25s ease, box-shadow 0.25s ease;
          cursor: pointer;
          appearance: none;
          -webkit-appearance: none;
          background-image: url("data:image/svg+xml,%3Csvg width='12' height='8' viewBox='0 0 12 8' fill='none' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M1 1.5L6 6.5L11 1.5' stroke='%23b0a39d' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
          background-repeat: no-repeat;
          background-position: right 16px center;
          padding-right: 40px;
        }
        .auth-select:focus {
          border-color: #1A0501;
          box-shadow: 0 0 0 3px rgba(26, 5, 1, 0.06);
        }

        .auth-btn-primary {
          padding: 12px 20px;
          font-size: 13px;
          font-weight: 600;
          letter-spacing: 0.01em;
          color: #fff;
          background: #1A0501;
          border: none;
          border-radius: 10px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 0.2s ease;
        }
        .auth-btn-primary:hover { background: #2d0d06; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(26,5,1,0.2); }
        .auth-btn-primary:active { transform: translateY(0); }
        .auth-btn-primary:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

        .auth-btn-secondary {
          padding: 12px 20px;
          font-size: 13px;
          font-weight: 500;
          color: #9a8e88;
          background: transparent;
          border: 1.5px solid #e5ddd9;
          border-radius: 10px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          transition: all 0.2s ease;
        }
        .auth-btn-secondary:hover { border-color: #1A0501; color: #1A0501; }

        .brand-panel {
          background: #1A0501;
          position: relative;
          overflow: hidden;
          display: flex;
          flex-direction: column;
          justify-content: flex-end;
          padding: 40px;
        }
        .brand-panel::before {
          content: '';
          position: absolute;
          inset: 0;
          background:
            radial-gradient(ellipse at 20% 80%, rgba(139,30,10,0.35) 0%, transparent 60%),
            radial-gradient(ellipse at 80% 20%, rgba(90,15,5,0.25) 0%, transparent 55%);
        }

        .grid-overlay {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
          background-size: 44px 44px;
        }

        .brand-circle {
          position: absolute;
          border-radius: 50%;
          border: 1px solid rgba(255,255,255,0.06);
        }

        .role-card {
          display: flex;
          align-items: center;
          gap: 12px;
          padding: 14px 16px;
          border-radius: 12px;
          border: 1.5px solid #e5ddd9;
          background: #fff;
          cursor: pointer;
          transition: all 0.25s ease;
          text-align: left;
          width: 100%;
        }
        .role-card:hover {
          border-color: #b0a39d;
          box-shadow: 0 2px 8px rgba(26,5,1,0.06);
        }
        .role-card.selected {
          border-color: #1A0501;
          background: #1A0501;
          box-shadow: 0 4px 16px rgba(26,5,1,0.15);
        }

        @media (max-width: 900px) {
          .auth-split { flex-direction: column !important; }
          .brand-panel { min-height: 180px !important; padding: 32px !important; }
          .form-panel { padding: 32px 20px !important; }
        }
      `}</style>

      <InfoModal
        isOpen={modal.isOpen}
        onClose={closeModal}
        title={modal.title}
        message={modal.message}
        type={modal.type}
      />

      <div className="auth-page" style={{ height: '100vh', display: 'flex', overflow: 'hidden' }}>
        <div className="auth-split" style={{ display: 'flex', width: '100%', height: '100vh' }}>

          {/* ── LEFT: Brand Panel ── */}
          <motion.div
            className="brand-panel"
            style={{ flex: '0 0 42%', height: '100vh' }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.8 }}
          >
            <div className="grid-overlay" />

            {/* Decorative circles */}
            <div className="brand-circle" style={{ width: 400, height: 400, top: -80, right: -100 }} />
            <div className="brand-circle" style={{ width: 240, height: 240, bottom: 120, left: -60 }} />
            <div className="brand-circle" style={{ width: 160, height: 160, top: '40%', left: '50%' }} />

            {/* Floating dots */}
            {[...Array(6)].map((_, i) => (
              <motion.div
                key={i}
                style={{
                  position: 'absolute',
                  width: 4, height: 4, borderRadius: '50%',
                  background: `rgba(255,255,255,${0.08 + Math.random() * 0.12})`,
                  left: `${15 + Math.random() * 70}%`,
                  top: `${10 + Math.random() * 80}%`,
                }}
                animate={{
                  y: [0, -20, 0],
                  opacity: [0.3, 0.8, 0.3],
                }}
                transition={{
                  duration: 4 + Math.random() * 3,
                  repeat: Infinity,
                  delay: Math.random() * 2,
                  ease: 'easeInOut',
                }}
              />
            ))}

            {/* Brand content */}
            <div style={{ position: 'relative', zIndex: 2 }}>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              >
                {/* <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 8, padding: '5px 12px', marginBottom: 20,
                }}>
                  <div style={{
                    width: 5, height: 5, borderRadius: '50%',
                    background: '#4ade80',
                    boxShadow: '0 0 8px rgba(74,222,128,0.5)',
                  }} />
                  <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 500, letterSpacing: 0.5 }}>
                    Registration Open
                  </span>
                </div> */}
              </motion.div>

              <motion.h2
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.45, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  fontSize: 'clamp(22px, 2.5vw, 32px)',
                  fontWeight: 800,
                  color: '#fff',
                  lineHeight: 1.15,
                  letterSpacing: '-0.03em',
                  margin: '0 0 12px 0',
                }}
              >
                Join the
                <br />
                Platform
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  fontSize: 12, color: 'rgba(255,255,255,0.4)',
                  lineHeight: 1.6, maxWidth: 320, margin: '0 0 24px 0',
                  fontWeight: 400,
                }}
              >
                Create your profile to access AI-powered examination tools, automated paper generation, and student management.
              </motion.p>

              {/* Step indicator */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.75, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{ display: 'flex', alignItems: 'center', gap: 10 }}
              >
                {[1, 2].map((s) => (
                  <div key={s} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10, fontWeight: 700,
                      background: step >= s ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.04)',
                      color: step >= s ? '#fff' : 'rgba(255,255,255,0.25)',
                      border: `1px solid ${step >= s ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)'}`,
                      transition: 'all 0.3s ease',
                    }}>
                      {step > s ? <FiCheck size={11} /> : s}
                    </div>
                    {s < 2 && (
                      <div style={{
                        width: 32, height: 2, borderRadius: 1,
                        background: step > 1 ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)',
                        transition: 'background 0.3s ease',
                      }} />
                    )}
                  </div>
                ))}
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', fontWeight: 500, marginLeft: 8 }}>
                  {step === 1 ? 'Select role' : 'Your details'}
                </span>
              </motion.div>
            </div>
          </motion.div>

          {/* ── RIGHT: Form Panel ── */}
          <div className="form-panel" style={{
            flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: '#FAFAF8', padding: '32px 56px', overflow: 'hidden',
          }}>
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
              style={{ width: '100%', maxWidth: 420 }}
            >
              {/* Header */}
              <div style={{ marginBottom: 24 }}>
                <Link to="/" style={{ textDecoration: 'none', display: 'inline-block', marginBottom: 20 }}>
                  {/* <div style={{
                    width: 34, height: 34, borderRadius: 8,
                    background: '#1A0501', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <span style={{ color: '#fff', fontWeight: 800, fontSize: 11, letterSpacing: 1 }}>MR</span>
                  </div> */}
                </Link>
                <h1 style={{
                  fontSize: 22, fontWeight: 700, color: '#1A0501',
                  margin: '0 0 4px 0', letterSpacing: '-0.02em',
                }}>
                  Create your account
                </h1>
                <p style={{
                  fontSize: 12, color: '#9a8e88', margin: 0, fontWeight: 400,
                }}>
                  {step === 1 ? 'Choose your role to get started' : 'Fill in your personal details'}
                </p>
              </div>

              <form onSubmit={handleSubmit}>
                <AnimatePresence mode="wait">
                  {step === 1 ? (
                    <motion.div
                      key="step1"
                      initial={{ opacity: 0, x: -16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      {/* Role cards */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
                        {REGISTERABLE_ROLES.map((role) => {
                          const Icon = role.icon;
                          const isSelected = form.role === role.value;
                          return (
                            <button
                              key={role.value}
                              type="button"
                              onClick={() => setForm({ ...form, role: role.value })}
                              className={`role-card ${isSelected ? 'selected' : ''}`}
                            >
                              <div style={{
                                width: 34, height: 34, borderRadius: 8,
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                background: isSelected ? 'rgba(255,255,255,0.12)' : '#faf6f4',
                                transition: 'all 0.25s ease',
                                flexShrink: 0,
                              }}>
                                <Icon size={15} style={{
                                  color: isSelected ? '#fff' : '#1A0501',
                                  transition: 'color 0.25s ease',
                                }} />
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{
                                  fontSize: 13, fontWeight: 600,
                                  color: isSelected ? '#fff' : '#1A0501',
                                  marginBottom: 1, transition: 'color 0.25s ease',
                                }}>
                                  {role.label}
                                </div>
                                <div style={{
                                  fontSize: 11,
                                  color: isSelected ? 'rgba(255,255,255,0.55)' : '#b0a39d',
                                  transition: 'color 0.25s ease',
                                }}>
                                  {role.desc}
                                </div>
                              </div>
                              {isSelected && (
                                <motion.div
                                  initial={{ scale: 0 }}
                                  animate={{ scale: 1 }}
                                  transition={{ type: 'spring', stiffness: 500, damping: 25 }}
                                  style={{
                                    width: 20, height: 20, borderRadius: '50%',
                                    background: 'rgba(255,255,255,0.2)',
                                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                                    flexShrink: 0,
                                  }}
                                >
                                  <FiCheck size={11} style={{ color: '#fff' }} />
                                </motion.div>
                              )}
                            </button>
                          );
                        })}
                      </div>

                      <button
                        type="button"
                        disabled={!form.role}
                        onClick={() => setStep(2)}
                        className="auth-btn-primary"
                        style={{ width: '100%' }}
                      >
                        <span>Continue</span>
                        <FiChevronRight size={16} />
                      </button>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="step2"
                      initial={{ opacity: 0, x: 16 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -16 }}
                      transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                    >
                      <div style={{
                        display: 'grid',
                        gridTemplateColumns: '1fr 1fr',
                        gap: '12px',
                        marginBottom: 18,
                      }}>
                        {/* Full Name - full width */}
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{
                            display: 'block', fontSize: 12, fontWeight: 600,
                            color: '#1A0501', marginBottom: 5,
                          }}>
                            Full Name
                          </label>
                          <input
                            name="name"
                            value={form.name}
                            onChange={handleChange}
                            required
                            placeholder="Enter your full name"
                            className="auth-input"
                          />
                        </div>

                        {/* Rank */}
                        <div>
                          <label style={{
                            display: 'block', fontSize: 13, fontWeight: 600,
                            color: '#1A0501', marginBottom: 7,
                          }}>
                            Rank
                          </label>
                          {isOtherRank ? (
                            <input
                              name="rank"
                              value={form.rank}
                              onChange={handleChange}
                              required
                              placeholder="Enter rank"
                              className="auth-input"
                            />
                          ) : (
                            <select
                              name="rank"
                              value={form.rank}
                              onChange={handleRankChange}
                              required
                              className="auth-select"
                            >
                              <option value="">Select rank</option>
                              {RANKS.map((r) => (
                                <option key={r} value={r}>{r}</option>
                              ))}
                            </select>
                          )}
                        </div>

                        {/* Unit */}
                        <div>
                          <label style={{
                            display: 'block', fontSize: 13, fontWeight: 600,
                            color: '#1A0501', marginBottom: 7,
                          }}>
                            Unit
                          </label>
                          <input
                            name="unit"
                            value={form.unit}
                            onChange={handleChange}
                            required
                            placeholder="Your unit"
                            className="auth-input"
                          />
                        </div>

                        {/* Army No */}
                        <div>
                          <label style={{
                            display: 'block', fontSize: 13, fontWeight: 600,
                            color: '#1A0501', marginBottom: 7,
                          }}>
                            Army Number
                          </label>
                          <input
                            name="army_no"
                            value={form.army_no}
                            onChange={handleChange}
                            required
                            placeholder="Personal ID"
                            className="auth-input"
                          />
                        </div>

                        {/* Course No */}
                        <div>
                          <label style={{
                            display: 'block', fontSize: 13, fontWeight: 600,
                            color: '#1A0501', marginBottom: 7,
                          }}>
                            Course Number
                          </label>
                          <input
                            name="course_no"
                            value={form.course_no}
                            onChange={handleChange}
                            placeholder="Optional"
                            className="auth-input"
                          />
                        </div>

                        {/* Password - full width */}
                        <div style={{ gridColumn: '1 / -1' }}>
                          <label style={{
                            display: 'block', fontSize: 13, fontWeight: 600,
                            color: '#1A0501', marginBottom: 7,
                          }}>
                            Password
                          </label>
                          <div style={{ position: 'relative' }}>
                            <input
                              name="password"
                              type={showPassword ? "text" : "password"}
                              value={form.password}
                              onChange={handleChange}
                              required
                              minLength="6"
                              placeholder="Minimum 6 characters"
                              className="auth-input"
                              style={{ paddingRight: 44 }}
                            />
                            <button
                              type="button"
                              onClick={() => setShowPassword(!showPassword)}
                              style={{
                                position: 'absolute', right: 14, top: '50%',
                                transform: 'translateY(-50%)',
                                background: 'none', border: 'none',
                                color: '#b0a39d', cursor: 'pointer',
                                padding: 4, display: 'flex',
                                transition: 'color 0.2s',
                              }}
                              onMouseEnter={(e) => e.currentTarget.style.color = '#1A0501'}
                              onMouseLeave={(e) => e.currentTarget.style.color = '#b0a39d'}
                            >
                              {showPassword ? <FiEyeOff size={16} /> : <FiEye size={16} />}
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Buttons */}
                      <div style={{ display: 'flex', gap: 12 }}>
                        <button
                          type="button"
                          onClick={() => setStep(1)}
                          className="auth-btn-secondary"
                          style={{ flex: '0 0 auto' }}
                        >
                          <FiChevronLeft size={16} />
                          <span>Back</span>
                        </button>
                        <motion.button
                          type="submit"
                          disabled={isLoading}
                          className="auth-btn-primary"
                          style={{ flex: 1 }}
                          whileTap={{ scale: 0.985 }}
                        >
                          {isLoading ? (
                            <>
                              <motion.div
                                style={{
                                  width: 16, height: 16, borderRadius: '50%',
                                  border: '2px solid rgba(255,255,255,0.3)',
                                  borderTopColor: '#fff',
                                }}
                                animate={{ rotate: 360 }}
                                transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                              />
                              <span>Creating account...</span>
                            </>
                          ) : (
                            <>
                              <span>Create account</span>
                              <FiArrowRight size={16} />
                            </>
                          )}
                        </motion.button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </form>

              {/* Divider */}
              <div style={{
                display: 'flex', alignItems: 'center',
                margin: '20px 0', gap: 16,
              }}>
                <div style={{ flex: 1, height: 1, background: '#ebe5e1' }} />
                <span style={{ fontSize: 11, color: '#c4b8b2', fontWeight: 500 }}>or</span>
                <div style={{ flex: 1, height: 1, background: '#ebe5e1' }} />
              </div>

              {/* Login link */}
              <p style={{
                textAlign: 'center', fontSize: 12, color: '#9a8e88',
                margin: 0,
              }}>
                Already have an account?{' '}
                <Link
                  to="/login"
                  style={{
                    color: '#1A0501', fontWeight: 600,
                    textDecoration: 'none', transition: 'opacity 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = 0.7}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = 1}
                >
                  Sign in
                </Link>
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}
