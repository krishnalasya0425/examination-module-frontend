import { useState } from "react";
import api from "../entities/axios";
import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { FiArrowRight, FiArrowLeft, FiLock, FiShield, FiCheckCircle, FiEye, FiEyeOff } from "react-icons/fi";

export default function ForgotPassword() {
  const [armyId, setArmyId] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [step, setStep] = useState(1);
  const [msg, setMsg] = useState("");
  const [msgType, setMsgType] = useState("info"); // "info" | "error" | "success"
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();

  const handleRequestOtp = async () => {
    if (!armyId.trim()) {
      setMsg("Please enter your Army ID");
      setMsgType("error");
      return;
    }
    setIsLoading(true);
    try {
      await api.post("/otp/request", { armyId });
      setMsg("OTP requested. Ask your instructor for the OTP.");
      setMsgType("success");
      setStep(2);
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to request OTP");
      setMsgType("error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp.trim() || !newPassword.trim()) {
      setMsg("Please fill in all fields");
      setMsgType("error");
      return;
    }
    setIsLoading(true);
    try {
      await api.post("/otp/reset", { armyId, otp, newPassword });
      setMsg("Password updated successfully!");
      setMsgType("success");
      setStep(3);
    } catch (err) {
      setMsg(err.response?.data?.message || "Failed to reset password");
      setMsgType("error");
    } finally {
      setIsLoading(false);
    }
  };

  const stepInfo = [
    { num: 1, label: 'Verify identity' },
    { num: 2, label: 'Reset password' },
    { num: 3, label: 'Complete' },
  ];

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

        .msg-banner {
          padding: 10px 14px;
          border-radius: 8px;
          font-size: 12px;
          font-weight: 500;
          margin-bottom: 16px;
          display: flex;
          align-items: center;
          gap: 8px;
        }
        .msg-error {
          background: #FEF2F2;
          color: #991B1B;
          border: 1px solid #FECACA;
        }
        .msg-success {
          background: #F0FDF4;
          color: #166534;
          border: 1px solid #BBF7D0;
        }
        .msg-info {
          background: #F8F6F5;
          color: #6B5B54;
          border: 1px solid #e5ddd9;
        }

        @media (max-width: 900px) {
          .auth-split { flex-direction: column !important; }
          .brand-panel { min-height: 180px !important; padding: 32px !important; }
          .form-panel { padding: 32px 20px !important; }
        }
      `}</style>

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
                <div style={{
                  display: 'inline-flex', alignItems: 'center', gap: 8,
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: 8, padding: '5px 12px', marginBottom: 20,
                }}>
                  <FiShield size={12} style={{ color: 'rgba(255,255,255,0.5)' }} />
                  <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.5)', fontWeight: 500, letterSpacing: 0.5 }}>
                    Secure Recovery
                  </span>
                </div>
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
                Account
                <br />
                Recovery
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
                Request a one-time password from your instructor to securely reset your credentials.
              </motion.p>

              {/* Step indicator */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.75, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                style={{ display: 'flex', alignItems: 'center', gap: 10 }}
              >
                {stepInfo.map((s, idx) => (
                  <div key={s.num} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{
                      width: 24, height: 24, borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 10, fontWeight: 700,
                      background: step >= s.num ? 'rgba(255,255,255,0.15)' : 'rgba(255,255,255,0.04)',
                      color: step >= s.num ? '#fff' : 'rgba(255,255,255,0.25)',
                      border: `1px solid ${step >= s.num ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)'}`,
                      transition: 'all 0.3s ease',
                    }}>
                      {step > s.num ? <FiCheckCircle size={11} /> : s.num}
                    </div>
                    {idx < stepInfo.length - 1 && (
                      <div style={{
                        width: 24, height: 2, borderRadius: 1,
                        background: step > s.num ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.06)',
                        transition: 'background 0.3s ease',
                      }} />
                    )}
                  </div>
                ))}
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.35)', fontWeight: 500, marginLeft: 6 }}>
                  {stepInfo[step - 1]?.label}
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
              style={{ width: '100%', maxWidth: 380 }}
            >
              {/* Logo */}
              <div style={{ marginBottom: 28 }}>
                <Link to="/" style={{ textDecoration: 'none', display: 'inline-block', marginBottom: 20 }}>
                  <div style={{
                    width: 34, height: 34, borderRadius: 8,
                    background: '#1A0501', display: 'flex',
                    alignItems: 'center', justifyContent: 'center',
                  }}>
                    <span style={{ color: '#fff', fontWeight: 800, fontSize: 11, letterSpacing: 1 }}>MR</span>
                  </div>
                </Link>
                <h1 style={{
                  fontSize: 22, fontWeight: 700, color: '#1A0501',
                  margin: '0 0 4px 0', letterSpacing: '-0.02em',
                }}>
                  {step === 1 && 'Reset your password'}
                  {step === 2 && 'Enter verification'}
                  {step === 3 && 'All done!'}
                </h1>
                <p style={{
                  fontSize: 12, color: '#9a8e88', margin: 0, fontWeight: 400,
                }}>
                  {step === 1 && 'Enter your Army ID to request a one-time password'}
                  {step === 2 && 'Enter the OTP from your instructor and set a new password'}
                  {step === 3 && 'Your password has been successfully updated'}
                </p>
              </div>

              {/* Message banner */}
              <AnimatePresence>
                {msg && (
                  <motion.div
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.25 }}
                    className={`msg-banner msg-${msgType}`}
                  >
                    {msgType === 'success' && <FiCheckCircle size={14} />}
                    {msgType === 'error' && <FiLock size={14} />}
                    <span>{msg}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <AnimatePresence mode="wait">
                {/* ── Step 1: Army ID ── */}
                {step === 1 && (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: -16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div style={{ marginBottom: 20 }}>
                      <label style={{
                        display: 'block', fontSize: 12, fontWeight: 600,
                        color: '#1A0501', marginBottom: 5,
                      }}>
                        Army Number
                      </label>
                      <input
                        type="text"
                        placeholder="Enter your Army ID"
                        value={armyId}
                        onChange={(e) => setArmyId(e.target.value)}
                        className="auth-input"
                        onKeyDown={(e) => e.key === 'Enter' && handleRequestOtp()}
                      />
                    </div>

                    <motion.button
                      onClick={handleRequestOtp}
                      disabled={isLoading}
                      className="auth-btn"
                      whileTap={{ scale: 0.985 }}
                    >
                      {isLoading ? (
                        <>
                          <motion.div
                            style={{
                              width: 14, height: 14, borderRadius: '50%',
                              border: '2px solid rgba(255,255,255,0.3)',
                              borderTopColor: '#fff',
                            }}
                            animate={{ rotate: 360 }}
                            transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                          />
                          <span>Requesting...</span>
                        </>
                      ) : (
                        <>
                          <span>Request OTP</span>
                          <FiArrowRight size={15} />
                        </>
                      )}
                    </motion.button>
                  </motion.div>
                )}

                {/* ── Step 2: OTP + New Password ── */}
                {step === 2 && (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -16 }}
                    transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
                  >
                    <div style={{ marginBottom: 14 }}>
                      <label style={{
                        display: 'block', fontSize: 12, fontWeight: 600,
                        color: '#1A0501', marginBottom: 5,
                      }}>
                        One-Time Password
                      </label>
                      <input
                        type="text"
                        placeholder="Enter OTP from instructor"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value)}
                        className="auth-input"
                        autoComplete="one-time-code"
                      />
                    </div>

                    <div style={{ marginBottom: 20 }}>
                      <label style={{
                        display: 'block', fontSize: 12, fontWeight: 600,
                        color: '#1A0501', marginBottom: 5,
                      }}>
                        New Password
                      </label>
                      <div style={{ position: 'relative' }}>
                        <input
                          type={showPassword ? "text" : "password"}
                          placeholder="Enter new password"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="auth-input"
                          style={{ paddingRight: 44 }}
                          onKeyDown={(e) => e.key === 'Enter' && handleResetPassword()}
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
                          {showPassword ? <FiEyeOff size={15} /> : <FiEye size={15} />}
                        </button>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: 10 }}>
                      <button
                        type="button"
                        onClick={() => { setStep(1); setMsg(""); }}
                        style={{
                          padding: '12px 20px', fontSize: 13, fontWeight: 500,
                          color: '#9a8e88', background: 'transparent',
                          border: '1.5px solid #e5ddd9', borderRadius: 10,
                          cursor: 'pointer', display: 'flex', alignItems: 'center',
                          justifyContent: 'center', gap: 6, transition: 'all 0.2s ease',
                          flex: '0 0 auto',
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.borderColor = '#1A0501'; e.currentTarget.style.color = '#1A0501'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.borderColor = '#e5ddd9'; e.currentTarget.style.color = '#9a8e88'; }}
                      >
                        <FiArrowLeft size={15} />
                        <span>Back</span>
                      </button>

                      <motion.button
                        onClick={handleResetPassword}
                        disabled={isLoading}
                        className="auth-btn"
                        style={{ flex: 1 }}
                        whileTap={{ scale: 0.985 }}
                      >
                        {isLoading ? (
                          <>
                            <motion.div
                              style={{
                                width: 14, height: 14, borderRadius: '50%',
                                border: '2px solid rgba(255,255,255,0.3)',
                                borderTopColor: '#fff',
                              }}
                              animate={{ rotate: 360 }}
                              transition={{ duration: 0.8, repeat: Infinity, ease: 'linear' }}
                            />
                            <span>Resetting...</span>
                          </>
                        ) : (
                          <>
                            <span>Reset Password</span>
                            <FiArrowRight size={15} />
                          </>
                        )}
                      </motion.button>
                    </div>
                  </motion.div>
                )}

                {/* ── Step 3: Success ── */}
                {step === 3 && (
                  <motion.div
                    key="step3"
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
                    style={{ textAlign: 'center' }}
                  >
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      transition={{ delay: 0.15, type: 'spring', stiffness: 400, damping: 20 }}
                      style={{
                        width: 56, height: 56, borderRadius: '50%',
                        background: '#F0FDF4', border: '2px solid #BBF7D0',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        margin: '0 auto 20px',
                      }}
                    >
                      <FiCheckCircle size={24} style={{ color: '#16A34A' }} />
                    </motion.div>
                    <p style={{
                      fontSize: 13, color: '#9a8e88', marginBottom: 24, lineHeight: 1.6,
                    }}>
                      Your password has been reset successfully. You can now sign in with your new credentials.
                    </p>
                    <motion.button
                      onClick={() => navigate("/login")}
                      className="auth-btn"
                      whileTap={{ scale: 0.985 }}
                    >
                      <span>Back to Sign in</span>
                      <FiArrowRight size={15} />
                    </motion.button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Footer link (visible on step 1 & 2) */}
              {step < 3 && (
                <>
                  <div style={{
                    display: 'flex', alignItems: 'center',
                    margin: '24px 0', gap: 16,
                  }}>
                    <div style={{ flex: 1, height: 1, background: '#ebe5e1' }} />
                    <span style={{ fontSize: 11, color: '#c4b8b2', fontWeight: 500 }}>or</span>
                    <div style={{ flex: 1, height: 1, background: '#ebe5e1' }} />
                  </div>

                  <p style={{
                    textAlign: 'center', fontSize: 12, color: '#9a8e88',
                    margin: 0,
                  }}>
                    Remember your password?{' '}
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
                </>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
}
