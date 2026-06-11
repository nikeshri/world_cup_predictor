

import { useState } from "react";
import {
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  GoogleAuthProvider,
} from "firebase/auth";

import { auth, googleProvider } from "../auth/firebase";


// ─────────────────────────────────────────────────────────────────────────────

// ── Google icon SVG ───────────────────────────────────────────────────────────
function GoogleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.36-8.16 2.36-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

// ── Pitch field background decoration ────────────────────────────────────────
function PitchLines() {
  return (
    <svg
      viewBox="0 0 600 400"
      style={styles.pitchSvg}
      aria-hidden="true"
      preserveAspectRatio="xMidYMid slice"
    >
      {/* Outer boundary */}
      <rect x="40" y="30" width="520" height="340" rx="4" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      {/* Centre line */}
      <line x1="300" y1="30" x2="300" y2="370" stroke="#1a3d24" strokeWidth="1.5" />
      {/* Centre circle */}
      <circle cx="300" cy="200" r="55" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      <circle cx="300" cy="200" r="3" fill="#1a3d24" />
      {/* Left penalty box */}
      <rect x="40" y="120" width="90" height="160" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      {/* Left 6-yard */}
      <rect x="40" y="160" width="40" height="80" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      {/* Right penalty box */}
      <rect x="470" y="120" width="90" height="160" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      {/* Right 6-yard */}
      <rect x="520" y="160" width="40" height="80" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      {/* Left arc */}
      <path d="M130 160 Q175 200 130 240" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      {/* Right arc */}
      <path d="M470 160 Q425 200 470 240" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      {/* Corner arcs */}
      <path d="M40 30 Q50 30 50 40" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      <path d="M560 30 Q550 30 550 40" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      <path d="M40 370 Q50 370 50 360" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
      <path d="M560 370 Q550 370 550 360" fill="none" stroke="#1a3d24" strokeWidth="1.5" />
    </svg>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function Login({ onSuccess }) {
  const [mode, setMode] = useState("login"); // "login" | "signup" | "reset"
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const clearMessages = () => { setError(""); setInfo(""); };

  // ── Google sign-in ──────────────────────────────────────────────────────────
  const handleGoogle = async () => {
    clearMessages();
    setLoading(true);
    try {
      if (!auth) throw new Error("Firebase not initialised. Replace the stub import in Login.jsx.");
      const result = await signInWithPopup(auth, googleProvider);
      onSuccess?.(result.user);
    } catch (err) {
      setError(friendlyError(err.code) || err.message);
    } finally {
      setLoading(false);
    }
  };

  // ── Email/password ──────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    clearMessages();
    if (!email) return setError("Please enter your email.");
    if (mode !== "reset" && !password) return setError("Please enter a password.");
    if (mode === "signup" && password !== confirmPassword)
      return setError("Passwords don't match.");
    if (mode === "signup" && password.length < 6)
      return setError("Password must be at least 6 characters.");

    setLoading(true);
    try {
      if (!auth) throw new Error("Firebase not initialised. Replace the stub import in Login.jsx.");
      if (mode === "login") {
        const result = await signInWithEmailAndPassword(auth, email, password);
        onSuccess?.(result.user);
      } else if (mode === "signup") {
        const result = await createUserWithEmailAndPassword(auth, email, password);
        onSuccess?.(result.user);
      } else {
        await sendPasswordResetEmail(auth, email);
        setInfo("Reset email sent — check your inbox.");
        setMode("login");
      }
    } catch (err) {
      setError(friendlyError(err.code) || err.message);
    } finally {
      setLoading(false);
    }
  };

  const isLogin = mode === "login";
  const isSignup = mode === "signup";
  const isReset = mode === "reset";

  return (
    <div style={styles.page}>
      {/* Decorative pitch background */}
      <div style={styles.pitchBg}>
        <PitchLines />
      </div>

      {/* Nav */}
      <nav style={styles.nav}>
        <a href="/" style={styles.logo}>⚽ WCpredictor</a>
      </nav>

      {/* Card */}
      <main style={styles.main}>
        <div style={styles.card}>
          {/* Header */}
          <div style={styles.cardHeader}>
            <span style={styles.trophyEmoji}>🏆</span>
            <h1 style={styles.cardTitle}>
              {isLogin ? "Welcome back" : isSignup ? "Create your bracket" : "Reset password"}
            </h1>
            <p style={styles.cardSub}>
              {isLogin
                ? "Sign in to manage your predictions and groups."
                : isSignup
                ? "Free forever — unlimited brackets, unlimited groups."
                : "We'll send a reset link to your email."}
            </p>
          </div>

          {/* Google button — not shown on reset */}
          {!isReset && (
            <>
              <button style={styles.googleBtn} onClick={handleGoogle} disabled={loading}>
                <GoogleIcon />
                <span>Continue with Google</span>
              </button>
              <div style={styles.divider}>
                <span style={styles.dividerLine} />
                <span style={styles.dividerText}>or</span>
                <span style={styles.dividerLine} />
              </div>
            </>
          )}

          {/* Email field */}
          <label style={styles.label}>Email</label>
          <input
            style={styles.input}
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => { setEmail(e.target.value); clearMessages(); }}
            onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
            autoComplete="email"
          />

          {/* Password fields */}
          {!isReset && (
            <>
              <label style={styles.label}>Password</label>
              <div style={styles.passwordWrap}>
                <input
                  style={{ ...styles.input, marginBottom: 0, paddingRight: 44 }}
                  type={showPassword ? "text" : "password"}
                  placeholder={isSignup ? "Min. 6 characters" : "Your password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); clearMessages(); }}
                  onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                  autoComplete={isLogin ? "current-password" : "new-password"}
                />
                <button
                  style={styles.eyeBtn}
                  onClick={() => setShowPassword(!showPassword)}
                  tabIndex={-1}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? "🙈" : "👁️"}
                </button>
              </div>
            </>
          )}

          {/* Confirm password */}
          {isSignup && (
            <>
              <label style={styles.label}>Confirm Password</label>
              <input
                style={styles.input}
                type={showPassword ? "text" : "password"}
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => { setConfirmPassword(e.target.value); clearMessages(); }}
                onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                autoComplete="new-password"
              />
            </>
          )}

          {/* Forgot password link */}
          {isLogin && (
            <div style={{ textAlign: "right", marginBottom: 8 }}>
              <button style={styles.textLink} onClick={() => { setMode("reset"); clearMessages(); }}>
                Forgot password?
              </button>
            </div>
          )}

          {/* Error / info messages */}
          {error && <div style={styles.errorBox}>{error}</div>}
          {info && <div style={styles.infoBox}>{info}</div>}

          {/* Submit */}
          <button style={styles.submitBtn} onClick={handleSubmit} disabled={loading}>
            {loading ? <span style={styles.spinner} /> : null}
            {loading
              ? "Please wait…"
              : isLogin
              ? "Sign In"
              : isSignup
              ? "Create Account"
              : "Send Reset Email"}
          </button>

          {/* Mode switcher */}
          <p style={styles.switchText}>
            {isLogin ? (
              <>Don't have an account?{" "}
                <button style={styles.textLink} onClick={() => { setMode("signup"); clearMessages(); }}>Sign up free</button>
              </>
            ) : isSignup ? (
              <>Already have an account?{" "}
                <button style={styles.textLink} onClick={() => { setMode("login"); clearMessages(); }}>Sign in</button>
              </>
            ) : (
              <button style={styles.textLink} onClick={() => { setMode("login"); clearMessages(); }}>← Back to sign in</button>
            )}
          </p>

          {/* Footer note */}
          {isSignup && (
            <p style={styles.termsNote}>
              By creating an account you agree to our{" "}
              <a href="/terms" style={styles.termsLink}>Terms</a> and{" "}
              <a href="/privacy" style={styles.termsLink}>Privacy Policy</a>.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}

// ── Firebase error code → human message ──────────────────────────────────────
function friendlyError(code) {
  const map = {
    "auth/user-not-found": "No account found with that email.",
    "auth/wrong-password": "Incorrect password. Try again.",
    "auth/email-already-in-use": "An account with this email already exists.",
    "auth/invalid-email": "That doesn't look like a valid email address.",
    "auth/too-many-requests": "Too many attempts. Please wait a moment and try again.",
    "auth/network-request-failed": "Network error — check your connection.",
    "auth/popup-closed-by-user": "Google sign-in was cancelled.",
    "auth/cancelled-popup-request": "",
    "auth/invalid-credential": "Incorrect email or password.",
  };
  return map[code] || null;
}

// ── Styles ────────────────────────────────────────────────────────────────────
const GREEN = "#00e676";
const DARK = "#060f18";
const CARD_BG = "#0d1b2a";
const TEXT = "#cdd9e5";
const MUTED = "#7a90a4";
const BORDER = "#1a2c3d";

const styles = {
  page: {
    fontFamily: "'Inter', 'Segoe UI', sans-serif",
    background: DARK,
    color: TEXT,
    minHeight: "100vh",
    display: "flex",
    flexDirection: "column",
    position: "relative",
    overflow: "hidden",
  },
  pitchBg: {
    position: "fixed",
    inset: 0,
    opacity: 0.35,
    pointerEvents: "none",
    zIndex: 0,
  },
  pitchSvg: {
    width: "100%",
    height: "100%",
    objectFit: "cover",
  },
  nav: {
    position: "relative",
    zIndex: 10,
    display: "flex",
    alignItems: "center",
    padding: "18px 32px",
    borderBottom: `1px solid ${BORDER}`,
    background: "rgba(6,15,24,0.85)",
    backdropFilter: "blur(8px)",
  },
  logo: {
    fontSize: 20,
    fontWeight: 800,
    color: "#fff",
    textDecoration: "none",
    letterSpacing: -0.5,
  },
  main: {
    position: "relative",
    zIndex: 10,
    flex: 1,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "40px 16px",
  },
  card: {
    background: "rgba(13,27,42,0.95)",
    border: `1px solid ${BORDER}`,
    borderRadius: 20,
    padding: "40px 36px",
    width: "100%",
    maxWidth: 440,
    boxShadow: "0 24px 64px rgba(0,0,0,0.5)",
    backdropFilter: "blur(16px)",
  },
  cardHeader: {
    textAlign: "center",
    marginBottom: 28,
  },
  trophyEmoji: {
    fontSize: 36,
    display: "block",
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 26,
    fontWeight: 800,
    color: "#fff",
    margin: "0 0 8px",
  },
  cardSub: {
    color: MUTED,
    fontSize: 14,
    lineHeight: 1.6,
    margin: 0,
  },
  googleBtn: {
    width: "100%",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    background: "#fff",
    color: "#1a1a1a",
    border: "none",
    borderRadius: 10,
    padding: "13px 20px",
    fontSize: 15,
    fontWeight: 600,
    cursor: "pointer",
    marginBottom: 20,
    transition: "background .15s",
  },
  divider: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    marginBottom: 20,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    background: BORDER,
    display: "block",
  },
  dividerText: {
    color: MUTED,
    fontSize: 13,
    flexShrink: 0,
  },
  label: {
    display: "block",
    fontSize: 13,
    fontWeight: 600,
    color: TEXT,
    marginBottom: 6,
  },
  input: {
    display: "block",
    width: "100%",
    background: "#060f18",
    border: `1px solid ${BORDER}`,
    borderRadius: 10,
    padding: "12px 14px",
    color: "#fff",
    fontSize: 15,
    marginBottom: 16,
    outline: "none",
    boxSizing: "border-box",
    transition: "border-color .15s",
  },
  passwordWrap: {
    position: "relative",
    marginBottom: 16,
  },
  eyeBtn: {
    position: "absolute",
    right: 12,
    top: "50%",
    transform: "translateY(-50%)",
    background: "none",
    border: "none",
    cursor: "pointer",
    fontSize: 16,
    padding: 0,
    lineHeight: 1,
  },
  textLink: {
    background: "none",
    border: "none",
    color: GREEN,
    cursor: "pointer",
    fontSize: 14,
    padding: 0,
    fontWeight: 600,
  },
  errorBox: {
    background: "rgba(239,68,68,0.1)",
    border: "1px solid rgba(239,68,68,0.3)",
    borderRadius: 8,
    color: "#f87171",
    fontSize: 13,
    padding: "10px 14px",
    marginBottom: 16,
  },
  infoBox: {
    background: "rgba(0,230,118,0.08)",
    border: `1px solid rgba(0,230,118,0.25)`,
    borderRadius: 8,
    color: GREEN,
    fontSize: 13,
    padding: "10px 14px",
    marginBottom: 16,
  },
  submitBtn: {
    width: "100%",
    background: GREEN,
    color: "#000",
    fontWeight: 700,
    border: "none",
    borderRadius: 10,
    padding: "14px 20px",
    fontSize: 15,
    cursor: "pointer",
    marginTop: 4,
    marginBottom: 20,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    transition: "opacity .15s",
  },
  spinner: {
    width: 16,
    height: 16,
    border: "2px solid rgba(0,0,0,0.3)",
    borderTopColor: "#000",
    borderRadius: "50%",
    display: "inline-block",
    animation: "spin 0.7s linear infinite",
  },
  switchText: {
    textAlign: "center",
    color: MUTED,
    fontSize: 14,
    margin: 0,
  },
  termsNote: {
    textAlign: "center",
    color: "#4a6070",
    fontSize: 12,
    marginTop: 16,
    lineHeight: 1.6,
  },
  termsLink: {
    color: MUTED,
  },
};

// Inject spinner keyframes once
if (typeof document !== "undefined" && !document.getElementById("wcp-spinner-style")) {
  const s = document.createElement("style");
  s.id = "wcp-spinner-style";
  s.textContent = "@keyframes spin { to { transform: rotate(360deg); } }";
  document.head.appendChild(s);
}
