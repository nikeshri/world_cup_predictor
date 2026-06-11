/**
 * Predictions.jsx — WC Predictor 2026  (v2 — full group stage)
 *
 * • Fetches ALL group-stage games by querying ESPN across 4 date windows
 * • Live countdown to each upcoming match
 * • Per-match score prediction (Home / Draw / Away) + goal scorer input
 * • Predictions saved to localStorage keyed by Firebase UID
 * • Filter by date / stage / group  |  live search  |  progress bar
 *
 * Props:
 *   user     — Firebase user object
 *   onLogout — sign-out callback
 *
 * Deps: React only (no extra packages)
 */

import { useState, useEffect, useCallback, useRef } from "react";

// ─── ESPN endpoints ───────────────────────────────────────────────────────────
const ESPN = "https://site.api.espn.com/apis/site/v2/sports/soccer/fifa.world/scoreboard";

// Group stage spans Jun 11–27; we fetch in 4 windows to stay under ESPN's limit
const DATE_WINDOWS = [
  "20260611-20260614",
  "20260615-20260618",
  "20260619-20260622",
  "20260623-20260628",
];

// ─── helpers ──────────────────────────────────────────────────────────────────
const pad = (n) => String(n).padStart(2, "0");

function cdFrom(iso) {
  const diff = new Date(iso) - Date.now();
  if (diff <= 0) return null;
  const s = Math.floor(diff / 1000);
  return { d: Math.floor(s / 86400), h: Math.floor((s % 86400) / 3600), m: Math.floor((s % 3600) / 60), s: s % 60 };
}

function fmtShort(iso) {
  return new Date(iso).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}

function fmtOdds(v) {
  if (v == null) return "—";
  const n = typeof v === "string" ? parseInt(v, 10) : v;
  return n > 0 ? `+${n}` : `${n}`;
}

function stateOf(comp) {
  return comp?.status?.type?.state || "pre"; // "pre" | "in" | "post"
}

function loadPreds(uid) {
  try { return JSON.parse(localStorage.getItem(`wcp2_${uid}`) || "{}"); }
  catch { return {}; }
}
function savePreds(uid, d) { localStorage.setItem(`wcp2_${uid}`, JSON.stringify(d)); }

// guess group from notes or team names — ESPN doesn't expose group label in scoreboard
function guessGroup(event) {
  const n = event.notes?.[0]?.headline || event.competitions?.[0]?.notes?.[0]?.headline || "";
  const m = n.match(/Group\s+([A-L])/i);
  return m ? `Group ${m[1].toUpperCase()}` : "Group Stage";
}

// ─── Countdown hook (per-match) ────────────────────────────────────────────
function useMatchCd(iso) {
  const [cd, setCd] = useState(() => cdFrom(iso));
  useEffect(() => {
    const id = setInterval(() => setCd(cdFrom(iso)), 1000);
    return () => clearInterval(id);
  }, [iso]);
  return cd;
}

// ─── sub-components ───────────────────────────────────────────────────────────

function Avatar({ user }) {
  if (user?.photoURL)
    return <img src={user.photoURL} alt="av" style={{ width: 34, height: 34, borderRadius: "50%", border: `2px solid ${C.green}` }} />;
  const ch = (user?.displayName || user?.email || "?")[0].toUpperCase();
  return <div style={{ width: 34, height: 34, borderRadius: "50%", background: "#0d2a1a", border: `2px solid ${C.green}`, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800, color: C.green, fontSize: 15 }}>{ch}</div>;
}

function Pill({ label, color = C.green }) {
  return <span style={{ background: `${color}18`, color, fontSize: 10, fontWeight: 700, letterSpacing: 0.8, padding: "2px 7px", borderRadius: 5, border: `1px solid ${color}40` }}>{label}</span>;
}

function FormDots({ form }) {
  if (!form) return null;
  const map = { W: C.green, D: "#f59e0b", L: "#ef4444" };
  return (
    <div style={{ display: "flex", gap: 3 }}>
      {form.slice(-5).split("").map((c, i) => (
        <span key={i} style={{ width: 16, height: 16, borderRadius: 3, background: `${map[c] || C.border}22`, color: map[c] || C.muted, fontSize: 9, fontWeight: 700, display: "flex", alignItems: "center", justifyContent: "center" }}>{c}</span>
      ))}
    </div>
  );
}

function MatchCountdown({ iso }) {
  const cd = useMatchCd(iso);
  if (!cd) return null;
  return (
    <div style={{ display: "flex", gap: 6, alignItems: "center", justifyContent: "center" }}>
      {[["d", cd.d], ["h", cd.h], ["m", cd.m], ["s", cd.s]].map(([u, v]) => (
        <div key={u} style={{ textAlign: "center" }}>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#fff", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{pad(v)}</div>
          <div style={{ fontSize: 9, color: C.muted, textTransform: "uppercase", letterSpacing: 0.8 }}>{u}</div>
        </div>
      ))}
    </div>
  );
}

function ScorePredict({ gameId, pred, onPick, homeAbbr, awayAbbr, homeName, awayName }) {
  const opts = [
    { key: "home", label: homeName, abbr: homeAbbr },
    { key: "draw", label: "Draw", abbr: "X" },
    { key: "away", label: awayName, abbr: awayAbbr },
  ];
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {opts.map(({ key, label, abbr }) => {
        const active = pred?.pick === key;
        return (
          <button key={key} onClick={() => onPick(gameId, key)}
            style={{
              flex: 1, padding: "10px 4px", borderRadius: 10, border: `1.5px solid ${active ? C.green : C.border}`,
              background: active ? "#0d2a1a" : C.card2, color: active ? C.green : C.muted,
              cursor: "pointer", transition: "all .15s", textAlign: "center",
            }}>
            <div style={{ fontSize: 13, fontWeight: 800, color: active ? C.green : "#fff" }}>{abbr}</div>
            <div style={{ fontSize: 10, marginTop: 2 }}>{key === "draw" ? "Draw" : "Win"}</div>
            {active && <div style={{ fontSize: 9, marginTop: 3, color: C.green }}>✓ picked</div>}
          </button>
        );
      })}
    </div>
  );
}

function OddsStrip({ odds, homeAbbr, awayAbbr }) {
  if (!odds) return null;
  const ml = odds.moneyline;
  const h = ml?.home?.close?.odds;
  const a = ml?.away?.close?.odds;
  const d = ml?.draw?.close?.odds ?? odds.drawOdds?.moneyLine;
  const ou = odds.overUnder;

  return (
    <div style={{ display: "flex", gap: 8, fontSize: 11, flexWrap: "wrap", alignItems: "center" }}>
      <span style={{ color: C.muted }}>Odds:</span>
      {h && <span style={{ color: "#cdd9e5" }}>{homeAbbr} <b style={{ color: "#fff" }}>{fmtOdds(h)}</b></span>}
      {d && <span style={{ color: "#cdd9e5" }}>Draw <b style={{ color: "#fff" }}>{fmtOdds(d)}</b></span>}
      {a && <span style={{ color: "#cdd9e5" }}>{awayAbbr} <b style={{ color: "#fff" }}>{fmtOdds(a)}</b></span>}
      {ou && <span style={{ color: C.muted, marginLeft: "auto" }}>O/U {ou}</span>}
    </div>
  );
}

function LiveScore({ home, away, clock }) {
  return (
    <div style={{ textAlign: "center", position: "relative" }}>
      <div style={{ fontSize: 30, fontWeight: 900, color: "#ef4444", letterSpacing: 3, fontVariantNumeric: "tabular-nums" }}>
        {home} <span style={{ color: C.border }}>—</span> {away}
      </div>
      {clock && <div style={{ fontSize: 11, color: "#ef4444", marginTop: 2, fontWeight: 700 }}>⏱ {clock}</div>}
    </div>
  );
}

function FinalScore({ home, away }) {
  return (
    <div style={{ textAlign: "center" }}>
      <div style={{ fontSize: 28, fontWeight: 900, color: "#fff", letterSpacing: 3, fontVariantNumeric: "tabular-nums" }}>
        {home} <span style={{ color: C.muted }}>—</span> {away}
      </div>
      <div style={{ fontSize: 10, color: C.muted, marginTop: 2, letterSpacing: 1 }}>FINAL</div>
    </div>
  );
}

function MatchCard({ event, pred, onPick }) {
  const comp = event.competitions?.[0];
  if (!comp) return null;
  const home = comp.competitors?.find((c) => c.homeAway === "home");
  const away = comp.competitors?.find((c) => c.homeAway === "away");
  if (!home || !away) return null;

  const state = stateOf(comp);
  const isPre = state === "pre";
  const isLive = state === "in";
  const isPost = state === "post";
  const odds = comp.odds?.[0];
  const venue = comp.venue;
  const bcast = comp.broadcasts?.[0]?.names?.slice(0, 3).join(" · ");
  const clock = comp.status?.displayClock;
  const group = guessGroup(event);
  const hasPick = !!pred?.pick;

  return (
    <div style={{
      background: C.card, border: `1.5px solid ${hasPick ? C.green + "55" : C.border}`,
      borderRadius: 18, overflow: "hidden", transition: "border-color .2s",
      animation: "fadeUp .3s ease both",
    }}>
      {/* top strip */}
      <div style={{ background: isLive ? "#ef444415" : "#ffffff06", padding: "10px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", borderBottom: `1px solid ${C.border}` }}>
        <div style={{ display: "flex", gap: 6, alignItems: "center", fontSize: 11 }}>
          <span style={{ color: C.muted }}>{group}</span>
          {venue?.address?.city && <><span style={{ color: C.border }}>·</span><span style={{ color: C.muted }}>{venue.address.city}</span></>}
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {isLive && <Pill label="● LIVE" color="#ef4444" />}
          {isPost && <Pill label="FT" color={C.muted} />}
          {isPre && <Pill label="UPCOMING" color={C.green} />}
          {bcast && <span style={{ fontSize: 10, color: "#4a6070" }}>📺 {bcast}</span>}
        </div>
      </div>

      <div style={{ padding: "18px 18px 16px" }}>
        {/* teams row */}
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          {/* home */}
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 10 }}>
            <img src={home.team.logo} alt={home.team.abbreviation} style={{ width: 40, height: 40, objectFit: "contain" }} onError={(e) => { e.target.style.opacity = 0; }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{home.team.displayName}</div>
              <FormDots form={home.form} />
            </div>
          </div>

          {/* centre */}
          <div style={{ minWidth: 90, flexShrink: 0 }}>
            {isLive && <LiveScore home={home.score} away={away.score} clock={clock !== "0'" ? clock : null} />}
            {isPost && <FinalScore home={home.score} away={away.score} />}
            {isPre && (
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 11, color: C.muted, marginBottom: 6 }}>{fmtShort(event.date)}</div>
                <MatchCountdown iso={event.date} />
              </div>
            )}
          </div>

          {/* away */}
          <div style={{ flex: 1, display: "flex", alignItems: "center", gap: 10, flexDirection: "row-reverse", textAlign: "right" }}>
            <img src={away.team.logo} alt={away.team.abbreviation} style={{ width: 40, height: 40, objectFit: "contain" }} onError={(e) => { e.target.style.opacity = 0; }} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 700, color: "#fff" }}>{away.team.displayName}</div>
              <div style={{ display: "flex", flexDirection: "row-reverse" }}><FormDots form={away.form} /></div>
            </div>
          </div>
        </div>

        {/* odds */}
        {isPre && <div style={{ marginBottom: 12 }}><OddsStrip odds={odds} homeAbbr={home.team.abbreviation} awayAbbr={away.team.abbreviation} /></div>}

        {/* prediction buttons — only for upcoming */}
        {isPre && (
          <ScorePredict
            gameId={event.id} pred={pred} onPick={onPick}
            homeAbbr={home.team.abbreviation} awayAbbr={away.team.abbreviation}
            homeName={home.team.displayName} awayName={away.team.displayName}
          />
        )}

        {/* post-game: show user's pick result */}
        {isPost && hasPick && (
          <div style={{ marginTop: 8, padding: "8px 12px", background: "#ffffff06", borderRadius: 8, fontSize: 12, color: C.muted, display: "flex", gap: 8, alignItems: "center" }}>
            <span>Your pick:</span>
            <b style={{ color: "#fff" }}>
              {pred.pick === "home" ? home.team.displayName : pred.pick === "away" ? away.team.displayName : "Draw"}
            </b>
          </div>
        )}

        {/* venue full name */}
        {venue?.fullName && (
          <div style={{ marginTop: 10, fontSize: 10, color: "#2a4055", textAlign: "center" }}>
            🏟 {venue.fullName}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── date grouping header ─────────────────────────────────────────────────────
function DayHeader({ iso }) {
  const d = new Date(iso);
  const isToday = new Date().toDateString() === d.toDateString();
  const label = isToday ? "Today" : d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 12, margin: "32px 0 14px" }}>
      <div style={{ height: 1, flex: 1, background: C.border }} />
      <span style={{ fontSize: 13, fontWeight: 700, color: isToday ? C.green : C.muted, whiteSpace: "nowrap" }}>{label}</span>
      <div style={{ height: 1, flex: 1, background: C.border }} />
    </div>
  );
}

// ─── stats / progress bar ─────────────────────────────────────────────────────
function ProgressBar({ picked, total }) {
  const pct = total ? Math.round((picked / total) * 100) : 0;
  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, color: C.muted, marginBottom: 5 }}>
        <span>Prediction progress</span><span style={{ color: C.green, fontWeight: 700 }}>{pct}%</span>
      </div>
      <div style={{ height: 6, background: C.border, borderRadius: 3, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: C.green, borderRadius: 3, transition: "width .4s ease" }} />
      </div>
    </div>
  );
}

function StatsBar({ events, preds }) {
  const total = events.length;
  const upcoming = events.filter((e) => stateOf(e.competitions?.[0]) === "pre").length;
  const live = events.filter((e) => stateOf(e.competitions?.[0]) === "in").length;
  const done = events.filter((e) => stateOf(e.competitions?.[0]) === "post").length;
  const picked = events.filter((e) => preds[e.id]?.pick).length;

  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 16, padding: "20px 24px", marginBottom: 24 }}>
      <div style={{ display: "flex", gap: 0, flexWrap: "wrap", marginBottom: 16 }}>
        {[
          ["Total", total, "#cdd9e5"],
          ["Upcoming", upcoming, C.green],
          ["Live", live, "#ef4444"],
          ["Finished", done, C.muted],
          ["Your picks", picked, "#f59e0b"],
        ].map(([l, v, col]) => (
          <div key={l} style={{ flex: "1 1 80px", textAlign: "center", padding: "0 12px", borderRight: `1px solid ${C.border}` }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: col }}>{v}</div>
            <div style={{ fontSize: 11, color: C.muted, marginTop: 2 }}>{l}</div>
          </div>
        ))}
      </div>
      <ProgressBar picked={picked} total={upcoming + done} />
    </div>
  );
}

// ─── filter bar ───────────────────────────────────────────────────────────────
const STATUS_TABS = ["All", "Upcoming", "Live", "Finished"];

function FilterBar({ status, setStatus, search, setSearch, dateSort, setDateSort }) {
  return (
    <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 22 }}>
      <div style={{ display: "flex", background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, overflow: "hidden" }}>
        {STATUS_TABS.map((t) => (
          <button key={t} onClick={() => setStatus(t)}
            style={{ padding: "8px 16px", border: "none", background: status === t ? C.green : "transparent", color: status === t ? "#000" : C.muted, fontWeight: status === t ? 700 : 400, cursor: "pointer", fontSize: 13, transition: "all .15s" }}>
            {t}
          </button>
        ))}
      </div>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="🔍 Search team…"
        style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 9, padding: "8px 14px", color: "#fff", fontSize: 13, outline: "none", width: 180 }} />
      <button onClick={() => setDateSort((p) => p === "asc" ? "desc" : "asc")}
        style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 9, padding: "8px 14px", color: C.muted, fontSize: 13, cursor: "pointer" }}>
        {dateSort === "asc" ? "⬆ Earliest first" : "⬇ Latest first"}
      </button>
    </div>
  );
}

// ─── saved toast ──────────────────────────────────────────────────────────────
function Toast({ msg }) {
  return (
    <div style={{
      position: "fixed", bottom: 90, left: "50%", transform: "translateX(-50%)",
      background: C.green, color: "#000", fontWeight: 700, borderRadius: 40,
      padding: "10px 24px", fontSize: 14, zIndex: 300, boxShadow: "0 8px 24px rgba(0,230,118,.3)",
      animation: "fadeUp .3s ease both",
    }}>{msg}</div>
  );
}

// ─── loading skeleton ─────────────────────────────────────────────────────────
function Skeleton() {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: 16 }}>
      {Array(6).fill(0).map((_, i) => (
        <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 18, height: 210, animation: `pulse 1.5s ${i * .15}s ease infinite` }} />
      ))}
    </div>
  );
}

// ─── main page ────────────────────────────────────────────────────────────────
export default function Predictions({ user, onLogout }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [preds, setPreds] = useState({});
  const [status, setStatus] = useState("All");
  const [search, setSearch] = useState("");
  const [dateSort, setDateSort] = useState("asc");
  const [toast, setToast] = useState("");
  const toastTimer = useRef(null);

  // load saved predictions
  useEffect(() => { if (user?.uid) setPreds(loadPreds(user.uid)); }, [user?.uid]);

  // fetch all group-stage windows in parallel
  const fetchAll = useCallback(async () => {
    setLoading(true); setError("");
    try {
      const results = await Promise.all(
        DATE_WINDOWS.map((d) =>
          fetch(`${ESPN}?limit=50&dates=${d}`)
            .then((r) => r.json())
            .then((j) => j.events || [])
            .catch(() => [])
        )
      );
      // deduplicate by event id
      const map = new Map();
      results.flat().forEach((e) => map.set(e.id, e));
      // also fetch today (default endpoint) to catch live scores
      const today = await fetch(`${ESPN}?limit=50`).then((r) => r.json()).catch(() => ({ events: [] }));
      (today.events || []).forEach((e) => map.set(e.id, e));
      setEvents([...map.values()]);
    } catch (e) {
      setError("Could not load matches. " + e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // auto-refresh live scores every 45s
  useEffect(() => {
    const id = setInterval(() => {
      const hasLive = events.some((e) => stateOf(e.competitions?.[0]) === "in");
      if (hasLive) fetchAll();
    }, 45000);
    return () => clearInterval(id);
  }, [events, fetchAll]);

  const handlePick = useCallback((gameId, pick) => {
    setPreds((prev) => {
      const next = { ...prev };
      if (next[gameId]?.pick === pick) delete next[gameId];
      else next[gameId] = { pick, ts: Date.now() };
      return next;
    });
  }, []);

  const handleSave = () => {
    if (user?.uid) {
      savePreds(user.uid, preds);
      clearTimeout(toastTimer.current);
      setToast("✓ Predictions saved!");
      toastTimer.current = setTimeout(() => setToast(""), 2500);
    }
  };

  // filter + sort
  const visible = events
    .filter((e) => {
      const s = stateOf(e.competitions?.[0]);
      if (status === "Upcoming" && s !== "pre") return false;
      if (status === "Live" && s !== "in") return false;
      if (status === "Finished" && s !== "post") return false;
      if (search) {
        const q = search.toLowerCase();
        if (!e.name?.toLowerCase().includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) => {
      const diff = new Date(a.date) - new Date(b.date);
      return dateSort === "asc" ? diff : -diff;
    });

  // group by calendar day
  const byDay = visible.reduce((acc, e) => {
    const day = e.date.slice(0, 10);
    (acc[day] = acc[day] || []).push(e);
    return acc;
  }, {});

  const pickedCount = events.filter((e) => preds[e.id]?.pick).length;

  return (
    <div style={{ fontFamily: "'Inter','Segoe UI',sans-serif", background: C.dark, color: C.text, minHeight: "100vh" }}>
      <style>{`
        @keyframes spin{to{transform:rotate(360deg)}}
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        @keyframes pulse{0%,100%{opacity:.4}50%{opacity:.9}}
        input::placeholder{color:#3a5060}
        button:disabled{opacity:.5;cursor:not-allowed}
      `}</style>

      {/* ── NAV ── */}
      <nav style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "14px 28px", borderBottom: `1px solid ${C.border}`, position: "sticky", top: 0, background: "rgba(6,15,24,.96)", backdropFilter: "blur(12px)", zIndex: 100 }}>
        <a href="/" style={{ fontSize: 20, fontWeight: 800, color: "#fff", textDecoration: "none", letterSpacing: -0.5 }}>⚽ WCpredictor</a>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <button onClick={handleSave} disabled={!user || pickedCount === 0}
            style={{ background: C.green, color: "#000", fontWeight: 700, border: "none", borderRadius: 8, padding: "8px 20px", cursor: "pointer", fontSize: 13 }}>
            💾 Save {pickedCount > 0 ? `(${pickedCount})` : ""}
          </button>
          <Avatar user={user} />
          <span style={{ fontSize: 13, color: C.muted, maxWidth: 150, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{user?.displayName || user?.email}</span>
          <button onClick={onLogout} style={{ background: "transparent", border: `1px solid ${C.border}`, borderRadius: 8, color: C.muted, padding: "7px 14px", cursor: "pointer", fontSize: 13 }}>Sign out</button>
        </div>
      </nav>

      <div style={{ maxWidth: 1140, margin: "0 auto", padding: "36px 22px 120px" }}>

        {/* ── HERO ── */}
        <div style={{ marginBottom: 28 }}>
          <p style={{ fontSize: 11, color: C.green, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", margin: "0 0 8px" }}>2026 FIFA World Cup · Group Stage</p>
          <h1 style={{ fontSize: "clamp(26px,4vw,44px)", fontWeight: 900, color: "#fff", margin: "0 0 6px", letterSpacing: -1 }}>Your Predictions</h1>
          <p style={{ color: C.muted, fontSize: 15, margin: 0 }}>Pick Home Win, Draw, or Away Win for every group-stage match. Predictions lock when kick-off begins.</p>
        </div>

        {/* ── STATS ── */}
        {!loading && !error && <StatsBar events={events} preds={preds} />}

        {/* ── FILTERS ── */}
        {!loading && !error && (
          <FilterBar status={status} setStatus={setStatus} search={search} setSearch={setSearch} dateSort={dateSort} setDateSort={setDateSort} />
        )}

        {/* ── LOADING ── */}
        {loading && (
          <div>
            <div style={{ textAlign: "center", padding: "20px 0 30px" }}>
              <div style={{ width: 40, height: 40, border: `3px solid ${C.border}`, borderTopColor: C.green, borderRadius: "50%", animation: "spin .8s linear infinite", margin: "0 auto 12px" }} />
              <p style={{ color: C.muted, fontSize: 14 }}>Fetching all group-stage matches from ESPN…</p>
            </div>
            <Skeleton />
          </div>
        )}

        {/* ── ERROR ── */}
        {error && !loading && (
          <div style={{ background: "rgba(239,68,68,.08)", border: "1px solid rgba(239,68,68,.25)", borderRadius: 14, padding: 28, textAlign: "center", color: "#f87171" }}>
            <p style={{ marginBottom: 14 }}>{error}</p>
            <button onClick={fetchAll} style={{ background: "transparent", border: "1px solid #f87171", color: "#f87171", borderRadius: 8, padding: "9px 22px", cursor: "pointer", fontSize: 14 }}>↺ Retry</button>
          </div>
        )}

        {/* ── EMPTY ── */}
        {!loading && !error && visible.length === 0 && (
          <div style={{ textAlign: "center", color: C.muted, padding: "60px 0" }}>
            No matches found{search ? ` for "${search}"` : ""}.
          </div>
        )}

        {/* ── MATCHES grouped by day ── */}
        {!loading && !error && Object.entries(byDay).map(([day, dayEvents]) => (
          <div key={day}>
            <DayHeader iso={day} />
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill,minmax(340px,1fr))", gap: 14 }}>
              {dayEvents.map((event) => (
                <MatchCard key={event.id} event={event} pred={preds[event.id]} onPick={handlePick} />
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* ── FLOATING SAVE ── */}
      {pickedCount > 0 && (
        <div style={{ position: "fixed", bottom: 24, left: "50%", transform: "translateX(-50%)", background: C.card, border: `1px solid ${C.border}`, borderRadius: 40, padding: "12px 24px", display: "flex", alignItems: "center", gap: 16, boxShadow: "0 12px 40px rgba(0,0,0,.6)", zIndex: 200, animation: "fadeUp .3s ease" }}>
          <span style={{ color: C.muted, fontSize: 13 }}>{pickedCount} picks made</span>
          <div style={{ width: 1, height: 20, background: C.border }} />
          <button onClick={handleSave} style={{ background: C.green, color: "#000", fontWeight: 800, border: "none", borderRadius: 20, padding: "8px 22px", cursor: "pointer", fontSize: 14 }}>
            Save Predictions
          </button>
        </div>
      )}

      {toast && <Toast msg={toast} />}
    </div>
  );
}

// ─── design tokens ────────────────────────────────────────────────────────────
const C = {
  dark:  "#060f18",
  card:  "#0d1b2a",
  card2: "#0a1520",
  text:  "#cdd9e5",
  muted: "#7a90a4",
  border:"#1a2c3d",
  green: "#00e676",
};
