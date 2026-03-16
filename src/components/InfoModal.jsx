import React, { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";

const InfoModal = ({ isOpen, onClose, title, message, type = "info" }) => {
  const isError = type === "error";
  const isSuccess = type === "success";

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <style>{`
            .modal-overlay * {
              box-sizing: border-box;
              font-family: 'Inter', system-ui, -apple-system, sans-serif;
            }
          `}</style>

          <div className="modal-overlay" style={{
            position: 'fixed', inset: 0, zIndex: 9999,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            padding: 20,
          }}>
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              style={{
                position: 'absolute', inset: 0,
                background: 'rgba(26, 5, 1, 0.4)',
                backdropFilter: 'blur(8px)',
                WebkitBackdropFilter: 'blur(8px)',
              }}
            />

            {/* Modal Card */}
            <motion.div
              initial={{ opacity: 0, scale: 0.92, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.92, y: 10 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              style={{
                position: 'relative',
                background: '#fff',
                borderRadius: 16,
                width: '100%',
                maxWidth: 360,
                overflow: 'hidden',
                boxShadow: '0 24px 48px rgba(26, 5, 1, 0.15), 0 4px 12px rgba(26, 5, 1, 0.08)',
              }}
            >
              {/* Top accent line */}
              <div style={{
                height: 3,
                background: isError
                  ? 'linear-gradient(90deg, #DC2626, #EF4444)'
                  : isSuccess
                    ? 'linear-gradient(90deg, #1A0501, #3D1008)'
                    : 'linear-gradient(90deg, #1A0501, #5C1D0E)',
              }} />

              <div style={{ padding: '28px 28px 24px', textAlign: 'center' }}>

                {/* Icon */}
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.1, type: 'spring', stiffness: 400, damping: 20 }}
                  style={{
                    width: 48, height: 48, borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    margin: '0 auto 16px',
                    background: isError ? '#FEF2F2' : isSuccess ? '#FAF6F4' : '#F8F6F5',
                    border: `1.5px solid ${isError ? '#FECACA' : isSuccess ? '#E5DDD9' : '#E5DDD9'}`,
                  }}
                >
                  {isError && (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="15" y1="9" x2="9" y2="15" />
                      <line x1="9" y1="9" x2="15" y2="15" />
                    </svg>
                  )}
                  {isSuccess && (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A0501" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  )}
                  {!isError && !isSuccess && (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1A0501" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <circle cx="12" cy="12" r="10" />
                      <line x1="12" y1="16" x2="12" y2="12" />
                      <line x1="12" y1="8" x2="12.01" y2="8" />
                    </svg>
                  )}
                </motion.div>

                {/* Title */}
                <h3 style={{
                  fontSize: 16, fontWeight: 700, color: '#1A0501',
                  margin: '0 0 8px 0', letterSpacing: '-0.01em',
                }}>
                  {title}
                </h3>

                {/* Message */}
                <p style={{
                  fontSize: 13, color: '#9a8e88', lineHeight: 1.55,
                  margin: '0 0 24px 0', fontWeight: 400,
                }}>
                  {message}
                </p>

                {/* Button */}
                <motion.button
                  onClick={onClose}
                  whileTap={{ scale: 0.97 }}
                  style={{
                    width: '100%',
                    padding: '11px 20px',
                    fontSize: 13,
                    fontWeight: 600,
                    letterSpacing: '0.01em',
                    color: '#fff',
                    background: isError ? '#DC2626' : '#1A0501',
                    border: 'none',
                    borderRadius: 10,
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                    boxShadow: isError
                      ? '0 4px 12px rgba(220, 38, 38, 0.25)'
                      : '0 4px 12px rgba(26, 5, 1, 0.15)',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.transform = 'translateY(-1px)';
                    e.currentTarget.style.boxShadow = isError
                      ? '0 6px 16px rgba(220, 38, 38, 0.3)'
                      : '0 6px 16px rgba(26, 5, 1, 0.2)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = isError
                      ? '0 4px 12px rgba(220, 38, 38, 0.25)'
                      : '0 4px 12px rgba(26, 5, 1, 0.15)';
                  }}
                >
                  Got it
                </motion.button>
              </div>
            </motion.div>
          </div>
        </>
      )}
    </AnimatePresence>
  );
};

export default InfoModal;
