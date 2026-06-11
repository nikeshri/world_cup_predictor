import { useState, useEffect, useRef } from "react";

// ── tiny helper ──────────────────────────────────────────────────────────────
function useCountUp(target, duration = 1800) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    if (!target) return;
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      setValue(Math.floor(progress * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);
  return value;
}

// ── data ──────────────────────────────────────────────────────────────────────
const SCORING = {
  group: [
    { label: "Group winner", pts: 20 },
    { label: "Runner-up", pts: 10 },
    { label: "Third place", pts: 10 },
    { label: "Perfect group", pts: "+20" },
    { label: "Best Third pick", pts: 10, divider: true },
  ],
  knockout: [
    { label: "Round of 32", pts: 30 },
    { label: "Round of 16", pts: 50 },
    { label: "Quarterfinals", pts: 80 },
    { label: "Semifinals", pts: 120 },
    { label: "Champion", pts: 400 },
  ],
  max: [
    { label: "Groups", pts: 720 },
    { label: "Best Third", pts: 80 },
    { label: "Round of 32", pts: 480 },
    { label: "Round of 16", pts: 400 },
    { label: "Quarterfinals", pts: 320 },
    { label: "Semifinals", pts: 240 },
    { label: "Champion", pts: 400 },
    { label: "Total", pts: "2,640", total: true },
  ],
};

const GUIDES = [
  { title: "World Cup 2026 Bracket Predictor", sub: "Free 2026 bracket tool" },
  { title: "World Cup 2026 Office Pool", sub: "Private groups for friends and teams" },
  { title: "World Cup 2026 Format Explained", sub: "48 teams, 12 groups, 32 knockout teams" },
  { title: "Best Third-Place Teams Explained", sub: "The format wrinkle every bracket needs" },
  { title: "World Cup 2026 Groups Guide", sub: "Group-stage planning for your bracket" },
  { title: "World Cup 2026 Knockout Bracket", sub: "Round of 32 through the final" },
];

const FAQS = [
  {
    q: "Is World Cup Predictor free?",
    a: "Yes — World Cup Predictor is 100% free. Build your bracket, create private pools, and follow the leaderboard with no paid tiers, no ads, and no catch.",
  },
  {
    q: "Can I play with friends in a private pool?",
    a: "Absolutely. Create a private group, share the invite link, and everyone's brackets compete on your own leaderboard — perfect for friends, family, or an office pool.",
  },
  {
    q: "What do I predict in my bracket?",
    a: "You predict the 12 group standings, the 8 best third-place teams that advance, and every knockout match from the Round of 32 to the final — the full 2026 World Cup in one bracket.",
  },
  {
    q: "When do predictions lock?",
    a: "Your bracket stays editable right up until the first match kicks off on June 11, 2026. After that it locks, and scoring begins as results come in.",
  },
  {
    q: "How does scoring work?",
    a: "You earn points for correct group standings, best third-place picks, and knockout winners, with later rounds worth more. A flawless bracket is worth up to 2,640 points.",
  },
  {
    q: "What's the difference between Quick Standings and Match Predictor?",
    a: "Quick Standings has you rank each group's four teams (1st–4th). Match Predictor has you predict every group match; standings are worked out from those results. Both share the same 2,640-point maximum but compete on separate leaderboards.",
  },
];

// ── countdown helpers ─────────────────────────────────────────────────────────
function getCountdown() {
  const target = new Date("2026-06-11T17:00:00Z");
  const now = new Date();
  const diff = target - now;
  if (diff <= 0) return { d: 0, h: 0, m: 0, s: 0 };
  const s = Math.floor(diff / 1000);
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

// ── sub-components ────────────────────────────────────────────────────────────
function Countdown() {
  const [t, setT] = useState(getCountdown());
  useEffect(() => {
    const id = setInterval(() => setT(getCountdown()), 1000);
    return () => clearInterval(id);
  }, []);
  const pad = (n) => String(n).padStart(2, "0");
  return (
    <div style={styles.countdownWrap}>
      <span style={styles.trophyBadge}>🏆 2026 World Cup kicks off in 🏆</span>
      <div style={styles.timerRow}>
        {[["Days", t.d], ["Hours", t.h], ["Mins", t.m], ["Secs", t.s]].map(([label, val]) => (
          <div key={label} style={styles.timerBlock}>
            <span style={styles.timerNum}>{pad(val)}</span>
            <span style={styles.timerLabel}>{label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function StepCard({ num, title, body }) {
  return (
    <div style={styles.stepCard}>
      <div style={styles.stepNum}>{num}</div>
      <h3 style={styles.stepTitle}>{title}</h3>
      <p style={styles.stepBody}>{body}</p>
    </div>
  );
}

function ScoringCol({ title, icon, rows }) {
  return (
    <div style={styles.scoreCol}>
      {icon && <span style={styles.scoreIcon}>{icon}</span>}
      <h3 style={styles.scoreTitle}>{title}</h3>
      {rows.map((r, i) => (
        <div key={i}>
          {r.divider && <div style={styles.scoreDivider} />}
          <div style={{ ...styles.scoreRow, ...(r.total ? styles.scoreTotal : {}) }}>
            <span>{r.label}</span>
            <span style={styles.scorePts}>{r.pts} {!r.total && "pts"}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function StatPill({ label, value }) {
  const count = useCountUp(value);
  return (
    <div style={styles.statPill}>
      <span style={styles.statNum}>{count.toLocaleString()}</span>
      <span style={styles.statLabel}>{label}</span>
    </div>
  );
}

function FaqItem({ q, a }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={styles.faqItem}>
      <button style={styles.faqQ} onClick={() => setOpen(!open)}>
        <span>{q}</span>
        <span style={{ transition: "transform .2s", transform: open ? "rotate(45deg)" : "none", fontSize: 22 }}>+</span>
      </button>
      {open && <p style={styles.faqA}>{a}</p>}
    </div>
  );
}

// ── main page ─────────────────────────────────────────────────────────────────
export default function Home() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  return (
    <div style={styles.page}>
      {/* NAV */}
      <nav style={styles.nav}>
        <span style={styles.logo}>⚽ WCpredictor</span>
        <button style={styles.loginBtn}>Login</button>
      </nav>

      {/* HERO */}
      <section style={styles.hero}>
        <div style={styles.heroBadge}>🏆 100% Free — Unlimited brackets &amp; groups, no catch</div>
        <h1 style={styles.heroH1}>
          Brackets, Predictions, Friends.<br />
          <span style={styles.heroAccent}>World Cup Predictor</span>
        </h1>
        <p style={styles.heroSub}>
          Create your free 2026 World Cup bracket, predict the group standings and knockout rounds,
          and compete with friends to see who knows football best.
        </p>
        <div style={styles.heroCtas}>
          <button style={styles.ctaPrimary}>Create Your Bracket — It's Free</button>
          <button style={styles.ctaSecondary}>Login</button>
        </div>
        <Countdown />
      </section>

      {/* HOW IT WORKS */}
      <section style={styles.section}>
        <p style={styles.eyebrow}>How It Works</p>
        <h2 style={styles.h2}>Three simple steps to play the free World Cup prediction game.</h2>
        <div style={styles.stepsGrid}>
          <StepCard num="1" title="Create Your Bracket"
            body="Set up your prediction bracket with all 48 teams. Predict group standings and knockout winners, all the way to the Final." />
          <StepCard num="2" title="Make Predictions"
            body="Predict the final group standings directly — or switch to Match Predictor and call every group match. Then fill out the knockout bracket." />
          <StepCard num="3" title="Compete & Win"
            body="Join groups with friends and climb the leaderboard as matches are played. Bragging rights are on the line!" />
        </div>
      </section>

      {/* SCORING */}
      <section style={{ ...styles.section, background: "#0d1b2a" }}>
        <p style={styles.eyebrow}>Scoring</p>
        <h2 style={styles.h2}>Earn Points Your Way</h2>
        <p style={{ ...styles.heroSub, marginBottom: 40 }}>
          Our scoring system rewards accurate predictions at every stage of the tournament.
        </p>
        <div style={styles.scoreGrid}>
          <ScoringCol title="Group Phase" icon="📊" rows={SCORING.group} />
          <ScoringCol title="Knockout Phase" icon="🏆" rows={SCORING.knockout} />
          <ScoringCol title="Max Points" rows={SCORING.max} />
        </div>
      </section>

      {/* STATS */}
      <section style={styles.section}>
        <p style={styles.eyebrow}>Join the Competition</p>
        <h2 style={styles.h2}>Football fans from around the world are already making their predictions.</h2>
        <div style={styles.statsRow}>
          <StatPill label="Teams to Predict" value={48} />
          <StatPill label="Matches Total" value={104} />
          <StatPill label="Points to Earn" value={2640} />
        </div>
      </section>

      {/* FINAL CTA */}
      <section style={{ ...styles.section, textAlign: "center", background: "#091520" }}>
        <h2 style={styles.h2}>Ready to Make Your Predictions?</h2>
        <p style={styles.heroSub}>
          Everything is free, unlimited brackets, unlimited groups. Create your predictions before the tournament begins!
        </p>
        <div style={styles.heroCtas}>
          <button style={styles.ctaPrimary}>Create Your Bracket — It's Free</button>
          <button style={styles.ctaSecondary}>Login</button>
        </div>
      </section>

      {/* APP STORE */}
      <section style={{ ...styles.section, background: "#0d1b2a" }}>
        <div style={styles.appCard}>
          <div>
            <p style={styles.eyebrow}>Now on iPhone</p>
            <h2 style={{ ...styles.h2, textAlign: "left", marginBottom: 12 }}>Download WC Predictor from the App Store</h2>
            <p style={{ ...styles.heroSub, textAlign: "left", marginBottom: 24 }}>
              The iOS app is officially live. Make picks on your phone, keep your brackets in sync, and jump back into your groups from anywhere.
            </p>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button style={styles.ctaPrimary}>📱 Download on the App Store</button>
              <button style={styles.ctaSecondary}>Start on the Web</button>
            </div>
            <p style={{ color: "#8899aa", fontSize: 13, marginTop: 16 }}>Free on web and iPhone. Your account works across both.</p>
          </div>
          <div style={styles.appIcon}>⚽</div>
        </div>
      </section>

      {/* EMAIL */}
      <section style={{ ...styles.section, textAlign: "center" }}>
        <p style={styles.heroSub}>Want launch updates and feature news? Join the email list.</p>
        {submitted ? (
          <p style={{ color: "#4ade80", fontWeight: 600 }}>✓ You're on the list!</p>
        ) : (
          <div style={styles.emailRow}>
            <input
              style={styles.emailInput}
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            <button style={styles.ctaPrimary} onClick={() => email && setSubmitted(true)}>
              Notify Me
            </button>
          </div>
        )}
        <p style={{ color: "#556677", fontSize: 13, marginTop: 10 }}>No spam. Unsubscribe any time.</p>
      </section>

      {/* GUIDES */}
      <section style={styles.section}>
        <p style={styles.eyebrow}>2026 World Cup guides</p>
        <h2 style={styles.h2}>Free explainers for the bracket, format, pools, and more.</h2>
        <div style={styles.guidesGrid}>
          {GUIDES.map((g, i) => (
            <div key={i} style={styles.guideCard}>
              <h3 style={styles.guideTitle}>{g.title}</h3>
              <p style={styles.guideSub}>{g.sub}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section style={{ ...styles.section, background: "#0d1b2a" }}>
        <p style={styles.eyebrow}>FAQ</p>
        <h2 style={styles.h2}>Frequently Asked Questions</h2>
        <div style={styles.faqList}>
          {FAQS.map((f, i) => <FaqItem key={i} q={f.q} a={f.a} />)}
        </div>
      </section>

      {/* FOOTER */}
      <footer style={styles.footer}>
        <span style={styles.logo}>⚽ WCpredictor</span>
        <div style={styles.footerLinks}>
          {["Privacy", "Terms", "Help", "Support", "Sign Up", "For creators"].map((l) => (
            <a key={l} href="#" style={styles.footerLink}>{l}</a>
          ))}
        </div>
        <p style={styles.footerNote}>© 2026 All rights reserved. Not affiliated with FIFA or the FIFA World Cup™.</p>
      </footer>
    </div>
  );
}

// ── styles ────────────────────────────────────────────────────────────────────
const GREEN = "#00e676";
const DARK = "#060f18";
const CARD = "#0d1b2a";
const TEXT = "#cdd9e5";
const MUTED = "#7a90a4";

const styles = {
  page: { fontFamily: "'Inter', 'Segoe UI', sans-serif", background: DARK, color: TEXT, minHeight: "100vh" },
  nav: { display: "flex", alignItems: "center", justifyContent: "space-between", padding: "16px 32px", borderBottom: "1px solid #1a2c3d", position: "sticky", top: 0, background: DARK, zIndex: 100 },
  logo: { fontSize: 20, fontWeight: 800, color: "#fff", letterSpacing: -0.5 },
  loginBtn: { background: "transparent", border: "1px solid #2a4055", borderRadius: 8, color: TEXT, padding: "8px 18px", cursor: "pointer", fontSize: 14 },

  hero: { padding: "80px 32px 60px", maxWidth: 820, margin: "0 auto", textAlign: "center" },
  heroBadge: { display: "inline-block", background: "#0d2a1a", border: "1px solid #1a4d2e", borderRadius: 24, padding: "6px 18px", fontSize: 13, color: GREEN, marginBottom: 28 },
  heroH1: { fontSize: "clamp(32px, 5vw, 58px)", fontWeight: 800, lineHeight: 1.1, color: "#fff", marginBottom: 20 },
  heroAccent: { color: GREEN },
  heroSub: { fontSize: 17, color: MUTED, lineHeight: 1.7, marginBottom: 32, textAlign: "center" },
  heroCtas: { display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap", marginBottom: 48 },
  ctaPrimary: { background: GREEN, color: "#000", fontWeight: 700, border: "none", borderRadius: 10, padding: "14px 28px", cursor: "pointer", fontSize: 15 },
  ctaSecondary: { background: "transparent", border: "1px solid #2a4055", color: TEXT, borderRadius: 10, padding: "14px 24px", cursor: "pointer", fontSize: 15 },

  countdownWrap: { display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 16, background: CARD, borderRadius: 16, padding: "24px 32px", border: "1px solid #1a2c3d" },
  trophyBadge: { fontSize: 13, color: MUTED },
  timerRow: { display: "flex", gap: 24 },
  timerBlock: { display: "flex", flexDirection: "column", alignItems: "center", gap: 4 },
  timerNum: { fontSize: 36, fontWeight: 800, color: "#fff", fontVariantNumeric: "tabular-nums" },
  timerLabel: { fontSize: 12, color: MUTED, textTransform: "uppercase", letterSpacing: 1 },

  section: { padding: "80px 32px", maxWidth: 1100, margin: "0 auto" },
  eyebrow: { fontSize: 13, color: GREEN, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", marginBottom: 12 },
  h2: { fontSize: "clamp(22px, 3vw, 36px)", fontWeight: 800, color: "#fff", marginBottom: 48, lineHeight: 1.2 },

  stepsGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 24 },
  stepCard: { background: CARD, borderRadius: 16, padding: 32, border: "1px solid #1a2c3d" },
  stepNum: { width: 40, height: 40, borderRadius: 10, background: "#0d2a1a", border: "1px solid #1a4d2e", color: GREEN, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, marginBottom: 16 },
  stepTitle: { fontSize: 18, fontWeight: 700, color: "#fff", marginBottom: 10 },
  stepBody: { color: MUTED, lineHeight: 1.7, fontSize: 15 },

  scoreGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 24 },
  scoreCol: { background: "#0a1520", border: "1px solid #1a2c3d", borderRadius: 16, padding: 28 },
  scoreIcon: { fontSize: 24, marginBottom: 8, display: "block" },
  scoreTitle: { fontSize: 17, fontWeight: 700, color: "#fff", marginBottom: 16 },
  scoreRow: { display: "flex", justifyContent: "space-between", fontSize: 14, color: MUTED, padding: "7px 0", borderBottom: "1px solid #111e2a" },
  scoreTotal: { color: "#fff", fontWeight: 700, borderTop: "2px solid #1a2c3d", marginTop: 4 },
  scorePts: { color: GREEN, fontWeight: 600 },
  scoreDivider: { borderTop: "1px solid #1a2c3d", margin: "8px 0" },

  statsRow: { display: "flex", gap: 24, flexWrap: "wrap", justifyContent: "center" },
  statPill: { flex: "1 1 180px", background: CARD, border: "1px solid #1a2c3d", borderRadius: 16, padding: "32px 24px", textAlign: "center" },
  statNum: { display: "block", fontSize: 48, fontWeight: 800, color: GREEN },
  statLabel: { display: "block", color: MUTED, fontSize: 15, marginTop: 8 },

  appCard: { display: "flex", alignItems: "center", gap: 48, flexWrap: "wrap", background: "#0a1520", borderRadius: 20, padding: 40, border: "1px solid #1a2c3d" },
  appIcon: { fontSize: 80, flexShrink: 0 },

  emailRow: { display: "flex", gap: 12, justifyContent: "center", flexWrap: "wrap" },
  emailInput: { background: CARD, border: "1px solid #2a4055", borderRadius: 10, padding: "12px 18px", color: "#fff", fontSize: 15, width: 260, outline: "none" },

  guidesGrid: { display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(260px, 1fr))", gap: 20 },
  guideCard: { background: CARD, border: "1px solid #1a2c3d", borderRadius: 14, padding: 24, cursor: "pointer", transition: "border-color .2s" },
  guideTitle: { fontSize: 15, fontWeight: 700, color: "#fff", marginBottom: 6 },
  guideSub: { fontSize: 13, color: MUTED },

  faqList: { maxWidth: 720, margin: "0 auto" },
  faqItem: { borderBottom: "1px solid #1a2c3d" },
  faqQ: { width: "100%", display: "flex", justifyContent: "space-between", alignItems: "center", background: "none", border: "none", color: "#fff", padding: "20px 0", fontSize: 15, fontWeight: 600, cursor: "pointer", textAlign: "left", gap: 16 },
  faqA: { color: MUTED, lineHeight: 1.7, fontSize: 14, paddingBottom: 20 },

  footer: { background: "#060c13", borderTop: "1px solid #1a2c3d", padding: "40px 32px", textAlign: "center" },
  footerLinks: { display: "flex", gap: 20, flexWrap: "wrap", justifyContent: "center", margin: "20px 0" },
  footerLink: { color: MUTED, textDecoration: "none", fontSize: 14 },
  footerNote: { color: "#3a5060", fontSize: 12 },
};
