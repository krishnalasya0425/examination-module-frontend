import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { FaUserCircle } from "react-icons/fa";
import { FiLogOut, FiMenu, FiX } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import routeConfig from "../routes/RouteConfig";

export default function Header({ role: propRole }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  // Get role from prop or localStorage as fallback
  const role = propRole || localStorage.getItem("role");
  const username = localStorage.getItem("name") || "User";

  // Track scroll for floating effect
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  // Helper: Get display label for route
  const getRouteLabel = (route) => {
    if (route.label) return route.label;
    const pathName = route.path.replace("/", "") || "Dashboard";
    return pathName.charAt(0).toUpperCase() + pathName.slice(1);
  };

  // Filter routes based on role
  const filteredRoutes = routeConfig.filter(
    (r) => !r.roles || r.roles.includes(role)
  );

  // Paths to exclude from navigation
  const excludedPaths = [
    "/forgotpassword",
    "/resetpassword",
    "/:classId/docs",
    "/:classId/generatetest",
    "/:classId/review",
    "/:testId/questions",
    "/:testId/review",
  ];

  // Filter navigation items
  const navRoutes = filteredRoutes.filter((r) => {
    if (excludedPaths.includes(r.path)) return false;
    if (!r.label && r.path !== "/forgotpassword") return false;
    if (role === "Student") {
      if (r.path === "/classes" || r.path === "/scores") return false;
    }
    return true;
  });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap');
        .floating-nav {
          font-family: 'Inter', sans-serif;
        }
        .nav-pill-link {
          position: relative;
          transition: all 0.25s ease;
          font-size: 12px;
          font-weight: 700;
          letter-spacing: 0.04em;
          text-decoration: none;
          padding: 8px 18px;
          border-radius: 999px;
          color: rgba(255,255,255,0.65);
        }
        .nav-pill-link:hover {
          color: white;
          background-color: rgba(255,255,255,0.1);
        }
        .nav-pill-link.active-link {
          background-color: #D4AF37;
          color: #1A0501 !important;
          font-weight: 900;
          box-shadow: 0 4px 14px rgba(212,175,55,0.4);
        }
        .nav-pill-link.active-link:hover {
          background-color: #c9a52e;
        }
        .logout-btn {
          transition: all 0.25s ease;
          font-size: 11px;
          font-weight: 900;
          letter-spacing: 0.1em;
          padding: 9px 18px;
          border-radius: 999px;
          display: flex;
          align-items: center;
          gap: 7px;
          border: 1.5px solid rgba(212,175,55,0.4);
          color: #D4AF37;
          background: transparent;
          cursor: pointer;
          text-transform: uppercase;
        }
        .logout-btn:hover {
          background-color: #D4AF37;
          color: #1A0501;
          border-color: #D4AF37;
          box-shadow: 0 4px 14px rgba(212,175,55,0.4);
          transform: scale(1.04);
        }
        .user-badge {
          display: flex;
          align-items: center;
          gap: 10px;
          padding: 6px 14px 6px 8px;
          border-radius: 999px;
          background: rgba(255,255,255,0.08);
          border: 1px solid rgba(255,255,255,0.12);
          backdrop-filter: blur(6px);
        }
        .mobile-nav {
          animation: slideDown 0.25s ease-out;
        }
        @keyframes slideDown {
          from { opacity: 0; transform: translateY(-10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeInHeader {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .header-enter { animation: fadeInHeader 0.4s ease-out; }
      `}</style>

      {/* ── FLOATING WRAPPER ── */}
      <div
        className="floating-nav header-enter"
        style={{
          position: "sticky",
          top: 16,
          zIndex: 1000,
          padding: "0 20px",
          pointerEvents: "none",
        }}
      >
        <nav
          style={{
            pointerEvents: "auto",
            maxWidth: 1100,
            margin: "0 auto",
            backgroundColor: scrolled ? "#1A0501" : "rgba(26,5,1,0.97)",
            borderRadius: 999,
            padding: "8px 8px 8px 16px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            boxShadow: scrolled
              ? "0 8px 32px rgba(26,5,1,0.5), 0 0 0 1px rgba(212,175,55,0.2)"
              : "0 4px 24px rgba(26,5,1,0.4), 0 0 0 1px rgba(212,175,55,0.15)",
            transition: "all 0.35s ease",
            backdropFilter: "blur(16px)",
          }}
        >
          {/* ── LEFT: LOGO ── */}
          <Link
            to={navRoutes[0]?.path || "/"}
            style={{ textDecoration: "none", flexShrink: 0 }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div
                style={{
                  width: 36,
                  height: 36,
                  borderRadius: "50%",
                  overflow: "hidden",
                  backgroundColor: "white",
                  boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <img
                  src="/map-reading-logo-1.png"
                  alt="Logo"
                  style={{ width: "100%", height: "100%", objectFit: "contain", transform: "scale(1.1) translateY(-2px)" }}
                />
              </div>
              <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
                <span
                  style={{
                    fontWeight: 900,
                    fontSize: 14,
                    color: "white",
                    letterSpacing: "0.03em",
                  }}
                >
                  Exam Model
                </span>
                <span
                  style={{
                    fontWeight: 700,
                    fontSize: 8,
                    color: "#D4AF37",
                    letterSpacing: "0.2em",
                    textTransform: "uppercase",
                    marginTop: 2,
                  }}
                >
                  Training Platform
                </span>
              </div>
            </div>
          </Link>

          {/* ── CENTER: NAV LINKS (desktop) ── */}
          <div
            className="nav-links-center"
            style={{
              display: "flex",
              alignItems: "center",
              gap: 4,
              flex: 1,
              justifyContent: "center",
            }}
          >
            {navRoutes.map((r, idx) => {
              const isActive = location.pathname === r.path;
              const label = getRouteLabel(r);
              return (
                <Link
                  key={idx}
                  to={r.path}
                  className={`nav-pill-link ${isActive ? "active-link" : ""}`}
                  style={{ display: "inline-flex", alignItems: "center" }}
                >
                  {label}
                </Link>
              );
            })}
          </div>

          {/* ── RIGHT: USER + LOGOUT (desktop) ── */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 10,
              flexShrink: 0,
            }}
          >
            {/* User Badge */}
            <div className="user-badge" style={{ display: "none" }} id="user-badge-desktop">
              <div
                style={{
                  width: 30,
                  height: 30,
                  borderRadius: "50%",
                  backgroundColor: "#D4AF37",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FaUserCircle size={18} style={{ color: "#1A0501" }} />
              </div>
              <div style={{ lineHeight: 1 }}>
                <span
                  style={{
                    display: "block",
                    fontSize: 12,
                    fontWeight: 800,
                    color: "white",
                    letterSpacing: "0.02em",
                  }}
                >
                  {username}
                </span>
                <span
                  style={{
                    display: "block",
                    fontSize: 8,
                    fontWeight: 900,
                    color: "#D4AF37",
                    letterSpacing: "0.2em",
                    textTransform: "uppercase",
                    marginTop: 2,
                  }}
                >
                  {role}
                </span>
              </div>
            </div>

            {/* User chip (visible on desktop) */}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 8,
                padding: "5px 12px 5px 6px",
                borderRadius: 999,
                background: "rgba(255,255,255,0.08)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div
                style={{
                  width: 28,
                  height: 28,
                  borderRadius: "50%",
                  backgroundColor: "#D4AF37",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <FaUserCircle size={16} style={{ color: "#1A0501" }} />
              </div>
              <div style={{ lineHeight: 1 }}>
                <span
                  style={{
                    display: "block",
                    fontSize: 11,
                    fontWeight: 800,
                    color: "white",
                  }}
                >
                  {username}
                </span>
                <span
                  style={{
                    display: "block",
                    fontSize: 7,
                    fontWeight: 900,
                    color: "rgba(212,175,55,0.8)",
                    letterSpacing: "0.2em",
                    textTransform: "uppercase",
                    marginTop: 1,
                  }}
                >
                  {role}
                </span>
              </div>
            </div>

            {/* Logout button */}
            <button className="logout-btn" onClick={handleLogout}>
              <FiLogOut size={14} />
              <span>Logout</span>
            </button>

            {/* Mobile hamburger */}
            <button
              onClick={() => setMenuOpen(!menuOpen)}
              style={{
                display: "none",
                padding: "8px",
                borderRadius: "50%",
                backgroundColor: "rgba(255,255,255,0.08)",
                border: "none",
                color: "white",
                cursor: "pointer",
              }}
              id="hamburger-btn"
            >
              {menuOpen ? <FiX size={18} /> : <FiMenu size={18} />}
            </button>
          </div>
        </nav>

        {/* ── MOBILE DROPDOWN ── */}
        {menuOpen && (
          <div
            className="mobile-nav"
            style={{
              maxWidth: 1100,
              margin: "8px auto 0",
              backgroundColor: "rgba(26,5,1,0.97)",
              borderRadius: 24,
              padding: "12px",
              display: "flex",
              flexDirection: "column",
              gap: 4,
              boxShadow: "0 8px 32px rgba(26,5,1,0.5)",
              backdropFilter: "blur(16px)",
              border: "1px solid rgba(212,175,55,0.15)",
              pointerEvents: "auto",
            }}
          >
            {navRoutes.map((r, idx) => {
              const isActive = location.pathname === r.path;
              const label = getRouteLabel(r);
              return (
                <Link
                  key={idx}
                  to={r.path}
                  onClick={() => setMenuOpen(false)}
                  className={`nav-pill-link ${isActive ? "active-link" : ""}`}
                  style={{ display: "block", textAlign: "center", padding: "12px 18px" }}
                >
                  {label}
                </Link>
              );
            })}
            <div style={{ borderTop: "1px solid rgba(255,255,255,0.08)", marginTop: 4, paddingTop: 8, display: "flex", justifyContent: "center" }}>
              <button className="logout-btn" onClick={handleLogout}>
                <FiLogOut size={14} /> Logout
              </button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
