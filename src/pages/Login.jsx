import React, { useState } from "react";
import { motion } from "framer-motion";
import { useAuth } from "../context/AuthContext";
import { useNavigate, Link } from "react-router-dom";
import InfoModal from "../components/InfoModal";
import { FiEye, FiEyeOff, FiArrowRight } from "react-icons/fi";

const ROLE_REDIRECTS = {
  SuperAdmin: "/super-admin-dashboard",
  Admin: "/dashboard",
  Instructor: "/dashboard",
  Examiner: "/examiner-dashboard",
  User: "/student-dashboard",
  admin: "/dashboard",
  Student: "/student-dashboard",
};

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [armyNo, setArmyNo] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

  const [modal, setModal] = useState({
    isOpen: false,
    title: "",
    message: "",
    type: "info",
  });

  const closeModal = () => setModal((prev) => ({ ...prev, isOpen: false }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const user = await login(armyNo, password);
      const redirectPath = ROLE_REDIRECTS[user.role] || "/student-dashboard";
      navigate(redirectPath);
    } catch (err) {
      console.error("Login error:", err);
      let errorMessage = "Login failed";
      let errorTitle = "Error";

      if (err.response?.data?.message) errorMessage = err.response.data.message;
      else if (err.response?.data?.error) errorMessage = err.response.data.error;
      else if (err.message) errorMessage = err.message;

      setModal({
        isOpen: true,
        title: errorTitle,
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

        .auth-btn {
          width: 100%;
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
        .auth-btn:hover { background: #2d0d06; transform: translateY(-1px); box-shadow: 0 4px 12px rgba(26,5,1,0.2); }
        .auth-btn:active { transform: translateY(0); }
        .auth-btn:disabled { opacity: 0.5; cursor: not-allowed; transform: none; }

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

        @media (max-width: 900px) {
          .auth-split { flex-direction: column !important; }
          .brand-panel { min-height: 200px !important; padding: 36px !important; }
          .form-panel { padding: 36px 24px !important; }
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
                }}> */}
                {/* <div style={{
                    width: 5, height: 5, borderRadius: '50%',
                    background: '#4ade80',
                    boxShadow: '0 0 8px rgba(74,222,128,0.5)',
                  }} />
                  <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 500, letterSpacing: 0.5 }}>
                    System Online
                  </span> */}
                {/* </div> */}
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
                Examination
                <br />
                Control System
              </motion.h2>

              <motion.p
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{
                  fontSize: 12, color: 'rgba(255,255,255,0.4)',
                  lineHeight: 1.6, maxWidth: 320, margin: '0 0 28px 0',
                  fontWeight: 400,
                }}
              >
                AI-powered exam generation, intelligent paper sets, and streamlined assessment management.
              </motion.p>

              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.75, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{ display: 'flex', gap: 28 }}
              >
                {[
                  { val: '2.8M+', label: 'Questions' },
                  { val: '99%', label: 'Accuracy' },
                  { val: '18K+', label: 'Sessions' },
                ].map((s, i) => (
                  <div key={i}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#fff', letterSpacing: '-0.02em' }}>{s.val}</div>
                    <div style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', fontWeight: 500, marginTop: 2, letterSpacing: 0.5 }}>{s.label}</div>
                  </div>
                ))}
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
              style={{ width: '100%', maxWidth: 380 }}
            >
              {/* Logo */}
              <div style={{ marginBottom: 28 }}>
                {/* <div style={{
                  width: 34, height: 34, borderRadius: 8,
                  background: '#1A0501', display: 'flex',
                  alignItems: 'center', justifyContent: 'center',
                  marginBottom: 20,
                }}>
                  <span style={{ color: '#fff', fontWe                    ight: 800, fontSize: 11, letterSpacing: 1 }}>MR</span>
                </div> */}
                <h1 style={{
                  fontSize: 22, fontWeight: 700, color: '#1A0501',
                  margin: '0 0 4px 0', letterSpacing: '-0.02em',
                }}>
                  Welcome back
                </h1>
                <p style={{
                  fontSize: 12, color: '#9a8e88', margin: 0, fontWeight: 400,
                }}>
                  Enter your credentials to access your account
                </p>
              </div>

              <form onSubmit={handleSubmit}>
                {/* Army Number */}
                <div style={{ marginBottom: 16 }}>
                  <label style={{
                    display: 'block', fontSize: 12, fontWeight: 600,
                    color: '#1A0501', marginBottom: 5,
                  }}>
                    Army Number
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. 12345A"
                    value={armyNo}
                    onChange={(e) => setArmyNo(e.target.value)}
                    onFocus={() => setFocusedField('army')}
                    onBlur={() => setFocusedField(null)}
                    required
                    className="auth-input"
                  />
                </div>

                {/* Password */}
                <div style={{ marginBottom: 10 }}>
                  <label style={{
                    display: 'block', fontSize: 12, fontWeight: 600,
                    color: '#1A0501', marginBottom: 5,
                  }}>
                    Password
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      onFocus={() => setFocusedField('pass')}
                      onBlur={() => setFocusedField(null)}
                      required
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

                {/* Forgot password */}
                <div style={{ textAlign: 'right', marginBottom: 20 }}>
                  <Link
                    to="/forgotpassword"
                    style={{
                      fontSize: 12, color: '#9a8e88', textDecoration: 'none',
                      fontWeight: 500, transition: 'color 0.2s',
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#1A0501'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#9a8e88'}
                  >
                    Forgot password?
                  </Link>
                </div>

                {/* Submit */}
                <motion.button
                  type="submit"
                  disabled={isLoading}
                  className="auth-btn"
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
                      <span>Signing in...</span>
                    </>
                  ) : (
                    <>
                      <span>Sign in</span>
                      <FiArrowRight size={16} />
                    </>
                  )}
                </motion.button>
              </form>

              {/* Divider */}
              <div style={{
                display: 'flex', alignItems: 'center',
                margin: '24px 0', gap: 16,
              }}>
                <div style={{ flex: 1, height: 1, background: '#ebe5e1' }} />
                <span style={{ fontSize: 11, color: '#c4b8b2', fontWeight: 500 }}>or</span>
                <div style={{ flex: 1, height: 1, background: '#ebe5e1' }} />
              </div>

              {/* Register link */}
              <p style={{
                textAlign: 'center', fontSize: 12, color: '#9a8e88',
                margin: 0,
              }}>
                Don't have an account?{' '}
                <Link
                  to="/register"
                  style={{
                    color: '#1A0501', fontWeight: 600,
                    textDecoration: 'none', transition: 'opacity 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.opacity = 0.7}
                  onMouseLeave={(e) => e.currentTarget.style.opacity = 1}
                >
                  Create account
                </Link>
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}