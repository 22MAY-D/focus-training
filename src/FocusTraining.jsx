import { useState, useEffect, useRef, useCallback } from "react";

const MISS_TOLERANCE = 3;
const SESSION_MAX = 180;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const G = (extra = {}) => ({
  background: "rgba(255,255,255,0.07)",
  backdropFilter: "blur(20px)",
  WebkitBackdropFilter: "blur(20px)",
  border: "1px solid rgba(255,255,255,0.13)",
  borderRadius: "20px",
  ...extra,
});
const Btn = (bg = "#7c3aed", extra = {}) => ({
  background: bg, border: "none", borderRadius: "12px",
  color: "white", fontWeight: "700", cursor: "pointer",
  padding: "11px 22px", fontSize: "14px",
  transition: "all 0.15s", lineHeight: 1.2, ...extra,
});
const fmt = s =>
  `${String(Math.floor(Math.max(0, s) / 60)).padStart(2, "0")}:${String(Math.floor(Math.max(0, s)) % 60).padStart(2, "0")}`;

// ─── DDA Hook ─────────────────────────────────────────────────────────────────
// Continuously adjusts difficulty (1.0 – 5.0) based on a rolling 8-trial window.
// hitRate × 0.65 + speedScore × 0.35 → performance score → delta.
function useDDA() {
  const [difficulty, setDifficulty] = useState(1.0);
  const [trend, setTrend]           = useState("→"); // "↑" | "↓" | "→"
  const diffRef   = useRef(1.0);
  const prevDiff  = useRef(1.0);
  const histRef   = useRef([]);

  const recordTrial = useCallback((correct, rt = 1500) => {
    histRef.current = [...histRef.current.slice(-14), { correct, rt }];
    const win = histRef.current.slice(-8);
    if (win.length < 3) return;

    const hitRate  = win.filter(t => t.correct).length / win.length;
    const cRTs     = win.filter(t => t.correct).map(t => t.rt);
    const avgRT    = cRTs.length ? cRTs.reduce((a, b) => a + b, 0) / cRTs.length : 1500;
    const spd      = Math.max(0, Math.min(1, 1 - avgRT / 2500));
    const perf     = hitRate * 0.65 + spd * 0.35;

    setDifficulty(prev => {
      const delta  = perf > 0.82 ? 0.35 : perf > 0.67 ? 0.18 : perf < 0.28 ? -0.35 : perf < 0.44 ? -0.18 : 0;
      const target = Math.max(1, Math.min(5, prev + delta));
      const next   = parseFloat((prev * 0.72 + target * 0.28).toFixed(2));
      diffRef.current = next;
      const diff = next - prevDiff.current;
      if (Math.abs(diff) > 0.04) setTrend(diff > 0 ? "↑" : "↓");
      else                        setTrend("→");
      prevDiff.current = next;
      return next;
    });
  }, []);

  return { difficulty, trend, diffRef, recordTrial };
}

// ─── DDA Bar ─────────────────────────────────────────────────────────────────
function DDABar({ difficulty, trend }) {
  const pct = Math.round(((difficulty - 1) / 4) * 100);
  const clr = pct < 25 ? "#4ade80" : pct < 50 ? "#fbbf24" : pct < 75 ? "#fb923c" : "#ef4444";
  const lbl = pct < 25 ? "Easy" : pct < 50 ? "Medium" : pct < 75 ? "Hard" : "Expert";
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
      <span style={{ color: "rgba(255,255,255,0.28)", fontSize: "10px", letterSpacing: "0.5px" }}>DDA</span>
      <div style={{ width: "54px", height: "3px", background: "rgba(255,255,255,0.1)", borderRadius: "2px", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: clr, transition: "width 0.7s ease, background 0.7s ease" }} />
      </div>
      <span style={{ color: clr, fontSize: "10px", fontWeight: "700", minWidth: "52px", transition: "color 0.7s ease" }}>
        {lbl} {trend !== "→" ? trend : ""}
      </span>
    </div>
  );
}

// Tiny badge shown inside each exercise card
function DiffBadge({ difficulty }) {
  const pct = Math.round(((difficulty - 1) / 4) * 100);
  const clr = pct < 25 ? "#4ade80" : pct < 50 ? "#fbbf24" : pct < 75 ? "#fb923c" : "#ef4444";
  const lbl = pct < 25 ? "Easy" : pct < 50 ? "Medium" : pct < 75 ? "Hard" : "Expert";
  return (
    <span style={{ fontSize: "11px", color: clr, background: "rgba(255,255,255,0.06)", padding: "3px 10px", borderRadius: "8px", fontWeight: "700" }}>
      {lbl} {difficulty.toFixed(1)}
    </span>
  );
}

// ─── Global NameModal (shown once on app load) ────────────────────────────────
function GlobalNameModal({ onConfirm }) {
  const [name, setName] = useState("");
  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", padding: "20px" }}>
      <div style={{ ...G({ borderRadius: "28px", border: "1px solid rgba(167,139,250,0.35)" }), maxWidth: "440px", width: "100%", padding: "48px 36px", textAlign: "center" }}>
        <div style={{ fontSize: "62px", marginBottom: "16px" }}>🧠</div>
        <h1 style={{ color: "white", margin: "0 0 8px", fontSize: "28px", fontWeight: "900", letterSpacing: "-0.5px" }}>Focus Training</h1>
        <p style={{ color: "rgba(255,255,255,0.42)", margin: "0 0 30px", fontSize: "14px", lineHeight: 1.7 }}>
          Scientifically-designed cognitive exercises<br />to improve attention and concentration.
        </p>
        <input
          value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === "Enter" && name.trim() && onConfirm(name.trim())}
          placeholder="Enter your name to begin…"
          style={{
            width: "100%", padding: "14px 18px", borderRadius: "14px",
            border: "1px solid rgba(255,255,255,0.22)", background: "rgba(255,255,255,0.09)",
            color: "white", fontSize: "16px", outline: "none", boxSizing: "border-box", marginBottom: "14px",
          }}
          autoFocus
        />
        <button
          disabled={!name.trim()}
          onClick={() => name.trim() && onConfirm(name.trim())}
          style={Btn(name.trim() ? "#7c3aed" : "#374151", { width: "100%", padding: "15px", fontSize: "17px", opacity: name.trim() ? 1 : 0.5, borderRadius: "14px" })}
        >
          Enter Training →
        </button>
        <div style={{ display: "flex", gap: "16px", justifyContent: "center", marginTop: "18px" }}>
          {["👁 5 Exercises", "⚡ Live DDA", "🏆 Score Tracking"].map(t => (
            <span key={t} style={{ color: "rgba(255,255,255,0.25)", fontSize: "11px" }}>{t}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── StatsBar ─────────────────────────────────────────────────────────────────
function StatsBar({ timer, score, level, streak, missCount, difficulty, trend, onBack }) {
  const danger = missCount >= MISS_TOLERANCE - 1;
  return (
    <div style={{ ...G({ borderRadius: "16px" }), padding: "10px 14px", marginBottom: "12px" }}>
      <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "8px", flexWrap: "wrap" }}>
        <button onClick={onBack} style={Btn("#374151", { fontSize: "12px", padding: "5px 12px", flexShrink: 0 })}>← Back</button>
        <div style={{ flex: 1, display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap", alignItems: "center" }}>
          {[["⏱", fmt(timer), "#c4b5fd"], ["🏆", score, "#fbbf24"], ["⚡", `Lv ${level}`, "#60a5fa"], ["🔥", streak, "#f472b6"]].map(([ic, v, c]) => (
            <span key={ic} style={{ color: c, fontWeight: "700", fontSize: "13px" }}>{ic} {v}</span>
          ))}
          <span style={{
            fontWeight: "700", fontSize: "12px",
            color: danger ? "#f87171" : "rgba(255,255,255,0.32)",
            background: danger ? "rgba(239,68,68,0.2)" : "transparent",
            padding: danger ? "1px 7px" : "0", borderRadius: "8px",
          }}>
            ✗ {missCount}/{MISS_TOLERANCE}
          </span>
          <DDABar difficulty={difficulty} trend={trend} />
        </div>
      </div>
      {/* Session progress bar */}
      <div style={{ height: "3px", background: "rgba(255,255,255,0.08)", borderRadius: "2px", overflow: "hidden" }}>
        <div style={{
          height: "100%", width: `${Math.min(100, (timer / SESSION_MAX) * 100)}%`,
          background: timer > 150 ? "#ef4444" : timer > 90 ? "#fbbf24" : "#7c3aed",
          transition: "width 1s linear",
        }} />
      </div>
      {/* Miss dots */}
      {missCount > 0 && (
        <div style={{ display: "flex", gap: "5px", justifyContent: "center", marginTop: "7px" }}>
          {Array.from({ length: MISS_TOLERANCE }, (_, i) => (
            <div key={i} style={{ width: "8px", height: "8px", borderRadius: "50%", background: i < missCount ? "#f87171" : "rgba(255,255,255,0.1)", transition: "background 0.3s" }} />
          ))}
        </div>
      )}
    </div>
  );
}

// ─── SummaryModal ─────────────────────────────────────────────────────────────
function SummaryModal({ record, onClose, onMenu }) {
  const tot    = record.hits + record.misses;
  const acc    = tot > 0 ? Math.round(record.hits / tot * 100) : 0;
  const avgRT  = record.rts.length ? Math.round(record.rts.reduce((a, b) => a + b, 0) / record.rts.length) : 0;
  const grade  = acc >= 85 ? "🏆" : acc >= 65 ? "✨" : acc >= 45 ? "💪" : "🎯";
  const EC     = { miss: "#f87171", time: "#86efac", aborted: "#94a3b8" };
  const EL     = { miss: "⚠ Ended — 3 misses reached", time: "✓ Full 03:00 completed", aborted: "↩ Session aborted" };
  return (
    <div style={{ maxWidth: "620px", margin: "0 auto", padding: "20px" }}>
      <div style={{ ...G({ borderRadius: "24px", border: "1px solid rgba(167,139,250,0.25)" }), padding: "32px 26px", position: "relative", overflow: "hidden" }}>
        {/* Decorative orbs */}
        <div style={{ position: "absolute", top: "-55px", right: "-55px", width: "175px", height: "175px", borderRadius: "50%", background: "rgba(124,58,237,0.1)", pointerEvents: "none" }} />
        <div style={{ position: "absolute", bottom: "-35px", left: "-35px", width: "125px", height: "125px", borderRadius: "50%", background: "rgba(244,114,182,0.07)", pointerEvents: "none" }} />

        <div style={{ textAlign: "center", marginBottom: "22px", position: "relative" }}>
          <div style={{ fontSize: "56px", marginBottom: "8px" }}>{grade}</div>
          <h2 style={{ color: "white", margin: "0 0 4px", fontSize: "24px", fontWeight: "900" }}>Session Complete!</h2>
          <p style={{ color: "rgba(255,255,255,0.42)", margin: "0 0 14px", fontSize: "13px" }}>{record.exercise}</p>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "rgba(124,58,237,0.18)", border: "1px solid rgba(167,139,250,0.3)", borderRadius: "20px", padding: "5px 18px" }}>
            <span>👤</span>
            <span style={{ color: "#c4b5fd", fontWeight: "700", fontSize: "15px" }}>{record.playerName}</span>
          </div>
        </div>

        {/* 9-cell stats grid */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "9px", marginBottom: "16px", position: "relative" }}>
          {[
            ["✓ Total Hits",   record.hits,                          "#4ade80"],
            ["✗ Total Misses", record.misses,                        "#f87171"],
            ["⚡ Avg RT",       avgRT ? `${avgRT}ms` : "—",          "#fbbf24"],
            ["🎯 Accuracy",    `${acc}%`,                            "#60a5fa"],
            ["🏆 Score",       record.score,                         "#fbbf24"],
            ["📈 Level",       record.level,                         "#c4b5fd"],
            ["🔥 Streak",      record.streak,                        "#f472b6"],
            ["🧠 DDA",         (record.difficulty ?? 1).toFixed(1),  "#a5b4fc"],
            ["⏱ Time Played",  fmt(record.timer),                    "#e879f9"],
          ].map(([lbl, val, color]) => (
            <div key={lbl} style={{ background: "rgba(255,255,255,0.05)", borderRadius: "13px", padding: "13px 8px", textAlign: "center", border: "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ color: "rgba(255,255,255,0.32)", fontSize: "10px", marginBottom: "5px" }}>{lbl}</div>
              <div style={{ color, fontWeight: "800", fontSize: "20px" }}>{val}</div>
            </div>
          ))}
        </div>

        {record.endReason && (
          <div style={{ textAlign: "center", marginBottom: "16px" }}>
            <span style={{
              background: `${EC[record.endReason] || "#94a3b8"}18`,
              border: `1px solid ${EC[record.endReason] || "#94a3b8"}35`,
              color: EC[record.endReason] || "#94a3b8",
              borderRadius: "20px", padding: "5px 16px", fontSize: "12px", fontWeight: "700",
            }}>
              {EL[record.endReason] || "Session ended"}
            </span>
          </div>
        )}

        <div style={{ display: "flex", gap: "10px" }}>
          <button onClick={onClose} style={Btn("#374151", { flex: 1 })}>↺ Play Again</button>
          <button onClick={onMenu}  style={Btn("#7c3aed",  { flex: 1 })}>← Main Menu</button>
        </div>
      </div>
    </div>
  );
}

// ─── GlobalSummaryModal ───────────────────────────────────────────────────────
function GlobalSummaryModal({ sessions, onClose }) {
  return (
    <div style={{ maxWidth: "880px", margin: "0 auto", padding: "20px" }}>
      <div style={{ ...G({ borderRadius: "24px", border: "1px solid rgba(167,139,250,0.2)" }), padding: "28px", position: "relative", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: "-40px", right: "-40px", width: "140px", height: "140px", borderRadius: "50%", background: "rgba(124,58,237,0.1)", pointerEvents: "none" }} />
        <div style={{ textAlign: "center", marginBottom: "20px", position: "relative" }}>
          <div style={{ fontSize: "40px", marginBottom: "8px" }}>📊</div>
          <h2 style={{ color: "white", margin: "0 0 4px", fontSize: "22px", fontWeight: "900" }}>Session History</h2>
          <p style={{ color: "rgba(255,255,255,0.32)", margin: 0, fontSize: "12px" }}>
            {sessions.length > 0
              ? `${sessions.length} session${sessions.length !== 1 ? "s" : ""} completed`
              : "No sessions yet — go train!"}
          </p>
        </div>

        {sessions.length > 0 && (
          <div style={{ overflowX: "auto", marginBottom: "20px", borderRadius: "14px", border: "1px solid rgba(255,255,255,0.08)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", minWidth: "740px" }}>
              <thead>
                <tr style={{ background: "rgba(255,255,255,0.05)" }}>
                  {["#", "Player", "Exercise", "Hits", "Misses", "Avg RT", "Accuracy", "Score", "Lv", "Streak", "DDA", "Time Played", "End"].map(h => (
                    <th key={h} style={{ color: "rgba(255,255,255,0.45)", fontWeight: "700", padding: "10px 7px", textAlign: "center", borderBottom: "1px solid rgba(255,255,255,0.09)", whiteSpace: "nowrap", fontSize: "10px" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sessions.map((s, i) => {
                  const tot2   = s.hits + s.misses;
                  const acc2   = tot2 > 0 ? Math.round(s.hits / tot2 * 100) : 0;
                  const avgRT2 = s.rts.length ? Math.round(s.rts.reduce((a, b) => a + b, 0) / s.rts.length) : 0;
                  const icon   = { miss: "⚠", time: "✓", complete: "🧘", aborted: "↩" }[s.endReason] || "—";
                  return (
                    <tr key={i} style={{ background: i % 2 === 0 ? "rgba(255,255,255,0.02)" : "transparent" }}>
                      {[i + 1, s.playerName, s.exercise, s.hits, s.misses,
                        avgRT2 ? `${avgRT2}ms` : "—", `${acc2}%`, s.score, s.level,
                        s.streak, (s.difficulty ?? 1).toFixed(1), fmt(s.timer), icon,
                      ].map((v, j) => (
                        <td key={j} style={{
                          color: j === 2 ? "#c4b5fd" : "rgba(255,255,255,0.78)",
                          padding: "8px 7px", textAlign: "center",
                          borderBottom: "1px solid rgba(255,255,255,0.04)",
                          fontSize: "11px", fontWeight: j === 0 ? "700" : "400",
                        }}>{v}</td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div style={{ textAlign: "center" }}>
          <button onClick={onClose} style={Btn("#7c3aed", { padding: "11px 32px" })}>← Back to Menu</button>
        </div>
      </div>
    </div>
  );
}

// ─── ExerciseWrapper ──────────────────────────────────────────────────────────
// Manages: ready → active → ended lifecycle, DDA, global session timer,
// MISS_TOLERANCE enforcement, and SummaryModal data assembly.
function ExerciseWrapper({ playerName, exerciseName, exerciseIcon, exerciseDesc, onBack, onSessionSaved, renderExercise }) {
  const [phase,     setPhase]     = useState("ready");
  const [timer,     setTimer]     = useState(0);
  const [missCount, setMissCount] = useState(0);
  const [score,     setScore]     = useState(0);
  const [level,     setLevel]     = useState(1);
  const [streak,    setStreak]    = useState(0);
  const [rts,       setRts]       = useState([]);
  const [summary,   setSummary]   = useState(null);

  const { difficulty, trend, diffRef, recordTrial } = useDDA();

  // Mutable refs — safe to read inside timer/timeout callbacks
  const timerRef  = useRef(null);
  const ended     = useRef(false);
  const timerVal  = useRef(0);
  const missRef   = useRef(0);
  const hitRef    = useRef(0);
  const rtsRef    = useRef([]);
  const scoreRef  = useRef(0);
  const levelRef  = useRef(1);
  const streakRef = useRef(0);

  const stopTimer = () => { clearInterval(timerRef.current); timerRef.current = null; };

  const endSession = useCallback((reason) => {
    if (ended.current) return;
    ended.current = true;
    stopTimer();                       // ← timer stops immediately
    const record = {
      playerName,
      exercise:   exerciseName,
      hits:       hitRef.current,
      misses:     missRef.current,
      rts:        [...rtsRef.current],
      score:      scoreRef.current,
      level:      levelRef.current,
      streak:     streakRef.current,
      timer:      timerVal.current,   // ← exact seconds played
      difficulty: diffRef.current,
      endReason:  reason,
    };
    setSummary(record);
    onSessionSaved(record);
    setPhase("ended");
  }, [playerName, exerciseName, onSessionSaved, diffRef]);

  // Called by "Start Exercise" button — timer begins from 00:00
  const startSession = () => {
    ended.current = false;
    timerVal.current = 0; missRef.current = 0; hitRef.current = 0;
    rtsRef.current = []; scoreRef.current = 0; levelRef.current = 1; streakRef.current = 0;
    setTimer(0); setMissCount(0); setScore(0); setLevel(1); setStreak(0); setRts([]);
    setSummary(null);
    setPhase("active");
    timerRef.current = setInterval(() => {
      timerVal.current += 1;
      setTimer(timerVal.current);
      if (timerVal.current >= SESSION_MAX) endSession("time");
    }, 1000);
  };

  // Callbacks exercises call on every trial
  const onHit = useCallback((rt) => {
    rtsRef.current  = [...rtsRef.current, rt];
    hitRef.current += 1;
    streakRef.current += 1;
    scoreRef.current  += Math.max(5, Math.round((2000 - Math.min(rt, 1999)) / 14) * levelRef.current);
    levelRef.current   = Math.floor(hitRef.current / 8) + 1;
    setRts([...rtsRef.current]);
    setScore(scoreRef.current);
    setLevel(levelRef.current);
    setStreak(streakRef.current);
    recordTrial(true, rt);
  }, [recordTrial]);

  const onMiss = useCallback(() => {
    streakRef.current  = 0;
    missRef.current   += 1;
    setStreak(0);
    setMissCount(missRef.current);
    recordTrial(false, 2500);
    if (missRef.current >= MISS_TOLERANCE) endSession("miss"); // ← immediate end
  }, [recordTrial, endSession]);

  useEffect(() => () => stopTimer(), []);

  const reset = () => { ended.current = false; setSummary(null); setPhase("ready"); };

  // ── Ready screen (shown before session starts) ──
  if (phase === "ready") return (
    <div style={{ maxWidth: "640px", margin: "0 auto", padding: "20px" }}>
      <button onClick={onBack} style={Btn("#374151", { marginBottom: "16px", fontSize: "13px", padding: "7px 14px" })}>← Back</button>
      <div style={{ ...G({ borderRadius: "24px" }), padding: "40px 32px", textAlign: "center" }}>
        <div style={{ fontSize: "60px", marginBottom: "14px" }}>{exerciseIcon}</div>
        <h2 style={{ color: "white", margin: "0 0 8px", fontSize: "24px", fontWeight: "900" }}>{exerciseName}</h2>
        <p style={{ color: "rgba(255,255,255,0.48)", margin: "0 0 20px", fontSize: "14px", lineHeight: 1.65 }}>{exerciseDesc}</p>

        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "rgba(124,58,237,0.18)", border: "1px solid rgba(167,139,250,0.3)", borderRadius: "20px", padding: "5px 18px", marginBottom: "24px" }}>
          <span>👤</span>
          <span style={{ color: "#c4b5fd", fontWeight: "700", fontSize: "14px" }}>{playerName}</span>
        </div>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "10px", marginBottom: "26px" }}>
          {[
            ["⚠ Miss Limit", `${MISS_TOLERANCE} Misses`, "#f87171"],
            ["⏱ Max Time",   "03:00",                    "#60a5fa"],
            ["🧠 Difficulty", "Adaptive DDA",             "#c4b5fd"],
          ].map(([k, v, c]) => (
            <div key={k} style={{ background: "rgba(255,255,255,0.05)", borderRadius: "12px", padding: "12px 8px", border: "1px solid rgba(255,255,255,0.07)" }}>
              <div style={{ color: "rgba(255,255,255,0.38)", fontSize: "11px", marginBottom: "4px" }}>{k}</div>
              <div style={{ color: c, fontWeight: "700", fontSize: "14px" }}>{v}</div>
            </div>
          ))}
        </div>

        <button onClick={startSession} style={Btn("#7c3aed", { width: "100%", padding: "15px", fontSize: "18px", borderRadius: "14px" })}>
          ▶ Start Exercise
        </button>
        <p style={{ color: "rgba(255,255,255,0.2)", fontSize: "12px", marginTop: "12px" }}>
          Timer starts immediately · DDA adapts in real-time to your performance
        </p>
      </div>
    </div>
  );

  if (phase === "ended") return <SummaryModal record={summary} onClose={reset} onMenu={onBack} />;

  // ── Active session ──
  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", padding: "20px" }}>
      <StatsBar
        timer={timer} score={score} level={level} streak={streak}
        missCount={missCount} difficulty={difficulty} trend={trend}
        onBack={() => endSession("aborted")}
      />
      {renderExercise({ onHit, onMiss, difficulty, diffRef })}
    </div>
  );
}

// ─── Exercise 1: Sustained Attention ─────────────────────────────────────────
// DDA scaling:
//   spawnProb  = 0.25 + d × 0.06      → 0.31 … 0.55
//   lifetime   = 2000 − (d−1) × 200  → 2000 … 1200 ms
//   maxDelay   = 4000 − (d−1) × 625  → 4000 … 1500 ms
function SustainedAttention({ onHit, onMiss, difficulty, diffRef }) {
  const [targets, setTargets] = useState([]);
  const [floats,  setFloats]  = useState([]);
  const fieldRef   = useRef(null);
  const spawnRef   = useRef(null);
  const removeRefs = useRef({});
  const targetsRef = useRef([]);
  const nid = useRef(0);
  const fid = useRef(0);
  const cb  = useRef({ onHit, onMiss });
  useEffect(() => { cb.current = { onHit, onMiss }; });

  useEffect(() => {
    const spawn = () => {
      const d        = diffRef.current;
      const maxDelay = Math.max(1500, 4000 - (d - 1) * 625);
      const delay    = 800 + Math.random() * (maxDelay - 800);
      spawnRef.current = setTimeout(() => {
        const d2   = diffRef.current;
        const prob = Math.min(0.55, 0.25 + d2 * 0.06);
        if (Math.random() < prob && fieldRef.current) {
          const { offsetWidth: fw, offsetHeight: fh } = fieldRef.current;
          const id       = nid.current++;
          const x        = 30 + Math.random() * (fw - 80);
          const y        = 30 + Math.random() * (fh - 80);
          const born     = Date.now();
          const lifetime = Math.max(1200, 2000 - (d2 - 1) * 200);
          targetsRef.current = [...targetsRef.current, { id, x, y, born }];
          setTargets([...targetsRef.current]);
          removeRefs.current[id] = setTimeout(() => {
            if (targetsRef.current.some(t => t.id === id)) {
              cb.current.onMiss();
              targetsRef.current = targetsRef.current.filter(t => t.id !== id);
              setTargets([...targetsRef.current]);
            }
            delete removeRefs.current[id];
          }, lifetime);
        }
        spawn();
      }, delay);
    };
    spawn();
    return () => {
      clearTimeout(spawnRef.current);
      Object.values(removeRefs.current).forEach(clearTimeout);
    };
  }, []);

  const hitTarget = (e, id, born) => {
    e.stopPropagation();
    if (!removeRefs.current[id]) return;
    clearTimeout(removeRefs.current[id]);
    delete removeRefs.current[id];
    cb.current.onHit(Date.now() - born);
    targetsRef.current = targetsRef.current.filter(t => t.id !== id);
    setTargets([...targetsRef.current]);
    const fi   = fid.current++;
    const rect = fieldRef.current?.getBoundingClientRect();
    setFloats(prev => [...prev, { id: fi, x: e.clientX - (rect?.left || 0), y: e.clientY - (rect?.top || 0) }]);
    setTimeout(() => setFloats(prev => prev.filter(f => f.id !== fi)), 700);
  };

  const lifeMs   = Math.round(Math.max(1200, 2000 - (difficulty - 1) * 200));
  const spawnPct = Math.round(Math.min(55, 25 + difficulty * 6));

  return (
    <div style={{ ...G({ borderRadius: "18px" }), padding: "18px" }}>
      <style>{`@keyframes tPop{from{transform:translate(-50%,-50%)scale(0);opacity:0}to{transform:translate(-50%,-50%)scale(1);opacity:1}}@keyframes fUp{0%{opacity:1;transform:translateX(-50%)translateY(0)}100%{opacity:0;transform:translateX(-50%)translateY(-28px)}}`}</style>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
        <h3 style={{ color: "white", margin: 0, fontSize: "17px", fontWeight: "800" }}>👁 Sustained Attention</h3>
        <DiffBadge difficulty={difficulty} />
      </div>
      <p style={{ color: "rgba(255,255,255,0.38)", fontSize: "12px", margin: "0 0 10px" }}>
        Window: {lifeMs}ms · Spawn chance: ~{spawnPct}% · Miss 3 = session ends
      </p>
      <div ref={fieldRef} style={{ width: "100%", height: "300px", background: "rgba(10,16,38,0.85)", borderRadius: "14px", position: "relative", overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)", cursor: "crosshair" }}>
        {targets.map(t => (
          <div key={t.id} onClick={e => hitTarget(e, t.id, t.born)}
            style={{ position: "absolute", left: t.x, top: t.y, width: "46px", height: "46px", borderRadius: "50%", background: "radial-gradient(circle at 35% 35%,#fde68a,#f59e0b)", cursor: "pointer", boxShadow: "0 0 18px rgba(251,191,36,0.55)", animation: "tPop .22s ease-out", transform: "translate(-50%,-50%)" }} />
        ))}
        {floats.map(f => (
          <div key={f.id} style={{ position: "absolute", left: f.x, top: f.y, color: "#4ade80", fontWeight: "900", fontSize: "15px", pointerEvents: "none", animation: "fUp .7s ease-out forwards" }}>+HIT</div>
        ))}
        {targets.length === 0 && (
          <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <span style={{ color: "rgba(255,255,255,0.09)", fontSize: "13px" }}>Watching for targets…</span>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Exercise 2: Stroop Task ──────────────────────────────────────────────────
// DDA scaling: trialTime = 4.5 − (d−1) × 0.5 → 4.5 … 2.5 s
function StroopTask({ onHit, onMiss, difficulty, diffRef }) {
  const WORDS = ["RED", "BLUE", "GREEN", "YELLOW"];
  const CLRS  = { RED: "#ef4444", BLUE: "#60a5fa", GREEN: "#4ade80", YELLOW: "#fbbf24" };
  const [word,     setWord]     = useState("");
  const [colorKey, setColorKey] = useState("");
  const [timeLeft, setTimeLeft] = useState(4.5);
  const [maxT,     setMaxT]     = useState(4.5);
  const [fb,       setFb]       = useState(null);
  const matchRef = useRef(false);
  const bornRef  = useRef(0);
  const ct    = useRef(null);
  const tt    = useRef(null);
  const alive = useRef(true);
  const cb    = useRef({ onHit, onMiss });
  useEffect(() => { cb.current = { onHit, onMiss }; });

  const next = useCallback(() => {
    if (!alive.current) return;
    clearTimeout(tt.current); clearInterval(ct.current);
    const w = WORDS[~~(Math.random() * 4)];
    const c = WORDS[~~(Math.random() * 4)];
    matchRef.current = w === c;
    bornRef.current  = Date.now();
    setWord(w); setColorKey(c); setFb(null);
    const l = Math.max(2, 4.5 - (diffRef.current - 1) * 0.5);
    setMaxT(l); setTimeLeft(l);
    let t = l;
    ct.current = setInterval(() => { t -= 0.1; setTimeLeft(Math.max(0, t)); }, 100);
    tt.current = setTimeout(() => {
      clearInterval(ct.current);
      cb.current.onMiss(); setFb("timeout");
      setTimeout(() => { if (alive.current) next(); }, 800);
    }, l * 1000);
  }, []);

  const respond = (yes) => {
    if (!word) return;
    clearTimeout(tt.current); clearInterval(ct.current);
    const ok = yes === matchRef.current;
    setFb(ok ? "correct" : "wrong");
    if (ok) cb.current.onHit(Date.now() - bornRef.current);
    else    cb.current.onMiss();
    setTimeout(() => { if (alive.current) next(); }, 700);
  };

  useEffect(() => {
    alive.current = true; next();
    return () => { alive.current = false; clearTimeout(tt.current); clearInterval(ct.current); };
  }, []);

  const timeLim = (Math.max(2, 4.5 - (difficulty - 1) * 0.5)).toFixed(1);

  return (
    <div style={{ ...G({ borderRadius: "18px" }), padding: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
        <h3 style={{ color: "white", margin: 0, fontSize: "17px", fontWeight: "800" }}>🎨 Interference Control</h3>
        <DiffBadge difficulty={difficulty} />
      </div>
      <p style={{ color: "rgba(255,255,255,0.38)", fontSize: "12px", margin: "0 0 10px" }}>
        Word MEANING vs display COLOR · {timeLim}s time limit per trial
      </p>
      <div style={{ height: "5px", background: "rgba(255,255,255,0.08)", borderRadius: "3px", marginBottom: "12px", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${(timeLeft / maxT) * 100}%`, background: timeLeft < maxT * 0.35 ? "#ef4444" : "#7c3aed", transition: "width 0.1s linear" }} />
      </div>
      <div style={{ ...G({ borderRadius: "16px" }), padding: "36px 20px", textAlign: "center", marginBottom: "14px", minHeight: "130px", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        {word && <div style={{ fontSize: "62px", fontWeight: "900", color: CLRS[colorKey] || "#fff", textShadow: `0 0 30px ${CLRS[colorKey] || "#fff"}50`, letterSpacing: "4px", lineHeight: 1 }}>{word}</div>}
        {fb && <div style={{ marginTop: "10px", fontSize: "16px", fontWeight: "700", color: fb === "correct" ? "#4ade80" : "#f87171" }}>
          {fb === "correct" ? "✓ Correct!" : fb === "timeout" ? "⏱ Time's up!" : "✗ Wrong!"}
        </div>}
      </div>
      <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
        <button onClick={() => respond(true)}  style={Btn("#15803d", { flex: 1, maxWidth: "175px", fontSize: "17px", padding: "14px 0" })}>✓ MATCH</button>
        <button onClick={() => respond(false)} style={Btn("#9f1239", { flex: 1, maxWidth: "175px", fontSize: "17px", padding: "14px 0" })}>✗ DIFFERENT</button>
      </div>
    </div>
  );
}

// ─── Exercise 3: Attention Switching ─────────────────────────────────────────
// DDA scaling: responseWindow = 4500 − (d−1) × 625 → 4500 … 2000 ms
function AttentionSwitching({ onHit, onMiss, difficulty, diffRef }) {
  const TASKS = [
    { type: "color", rule: "Primary color? (Red / Blue = YES)", items: [
      { s: "●", c: "#ef4444", sz: 68, ok: true  }, { s: "■", c: "#60a5fa", sz: 68, ok: true  },
      { s: "▲", c: "#4ade80", sz: 68, ok: false }, { s: "◆", c: "#fbbf24", sz: 68, ok: false },
      { s: "●", c: "#c084fc", sz: 68, ok: false }, { s: "■", c: "#fb923c", sz: 68, ok: false },
    ]},
    { type: "shape", rule: "Curved shape? (Circle = YES)", items: [
      { s: "●", c: "#60a5fa", sz: 72, ok: true  }, { s: "●", c: "#f472b6", sz: 72, ok: true  },
      { s: "■", c: "#4ade80", sz: 66, ok: false }, { s: "▲", c: "#fbbf24", sz: 66, ok: false },
      { s: "◆", c: "#f87171", sz: 66, ok: false }, { s: "⬡", c: "#c4b5fd", sz: 62, ok: false },
    ]},
    { type: "size", rule: "Large shape? (Big = YES)", items: [
      { s: "●", c: "#60a5fa", sz: 82, ok: true  }, { s: "●", c: "#f472b6", sz: 38, ok: false },
      { s: "■", c: "#4ade80", sz: 80, ok: true  }, { s: "■", c: "#fbbf24", sz: 36, ok: false },
      { s: "▲", c: "#f87171", sz: 78, ok: true  }, { s: "▲", c: "#c4b5fd", sz: 34, ok: false },
    ]},
  ];
  const [task,     setTask]     = useState(null);
  const [item,     setItem]     = useState(null);
  const [fb,       setFb]       = useState(null);
  const [switched, setSwitched] = useState(false);
  const tmr      = useRef(null);
  const prevType = useRef(null);
  const itemRef  = useRef(null);
  const bornRef  = useRef(0);
  const alive    = useRef(true);
  const cb       = useRef({ onHit, onMiss });
  useEffect(() => { cb.current = { onHit, onMiss }; });

  const next = useCallback(() => {
    if (!alive.current) return;
    clearTimeout(tmr.current);
    const ti  = ~~(Math.random() * TASKS.length);
    const t   = TASKS[ti];
    const sw  = t.type !== prevType.current;
    prevType.current = t.type;
    const it  = t.items[~~(Math.random() * t.items.length)];
    itemRef.current = it;
    bornRef.current = Date.now();
    setSwitched(sw); setTask(t); setItem(it); setFb(null);
    const win = Math.max(2000, 4500 - (diffRef.current - 1) * 625);
    tmr.current = setTimeout(() => {
      cb.current.onMiss(); setFb("timeout");
      setTimeout(() => { if (alive.current) next(); }, 800);
    }, win);
  }, []);

  const answer = (yes) => {
    clearTimeout(tmr.current);
    const ok = yes === itemRef.current?.ok;
    setFb(ok ? "correct" : "wrong");
    if (ok) cb.current.onHit(Date.now() - bornRef.current);
    else    cb.current.onMiss();
    setTimeout(() => { if (alive.current) next(); }, 700);
  };

  useEffect(() => {
    alive.current = true; next();
    return () => { alive.current = false; clearTimeout(tmr.current); };
  }, []);

  const winSec = (Math.max(2000, 4500 - (difficulty - 1) * 625) / 1000).toFixed(1);

  return (
    <div style={{ ...G({ borderRadius: "18px" }), padding: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
        <h3 style={{ color: "white", margin: 0, fontSize: "17px", fontWeight: "800" }}>⚡ Attention Switching</h3>
        <DiffBadge difficulty={difficulty} />
      </div>
      <p style={{ color: "rgba(255,255,255,0.38)", fontSize: "12px", margin: "0 0 12px" }}>
        Categorize by COLOR / SHAPE / SIZE · {winSec}s window per trial
      </p>
      {task && item && (
        <div style={{ ...G({ borderRadius: "16px" }), padding: "22px 20px", textAlign: "center", marginBottom: "14px" }}>
          <div style={{ marginBottom: "10px" }}>
            <span style={{ background: switched ? "rgba(251,191,36,0.12)" : "rgba(124,58,237,0.12)", border: `1px solid ${switched ? "#fbbf24" : "#7c3aed"}`, color: switched ? "#fbbf24" : "#c4b5fd", padding: "3px 12px", borderRadius: "12px", fontSize: "11px", fontWeight: "700" }}>
              {switched ? "↕ TASK SWITCH!" : "→ SAME TASK"} · {task.type.toUpperCase()}
            </span>
          </div>
          <div style={{ color: "rgba(255,255,255,0.75)", marginBottom: "14px", fontSize: "15px", fontWeight: "600" }}>{task.rule}</div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: "90px" }}>
            <div style={{ fontSize: item.sz, color: item.c, lineHeight: 1, filter: `drop-shadow(0 0 10px ${item.c}80)` }}>{item.s}</div>
          </div>
          {fb && <div style={{ marginTop: "10px", fontWeight: "700", fontSize: "16px", color: fb === "correct" ? "#4ade80" : "#f87171" }}>
            {fb === "correct" ? "✓ Correct!" : fb === "timeout" ? "⏱ Too slow!" : "✗ Wrong!"}
          </div>}
        </div>
      )}
      <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
        <button onClick={() => answer(true)}  style={Btn("#15803d", { flex: 1, maxWidth: "165px", fontSize: "19px", padding: "14px 0" })}>YES</button>
        <button onClick={() => answer(false)} style={Btn("#9f1239", { flex: 1, maxWidth: "165px", fontSize: "19px", padding: "14px 0" })}>NO</button>
      </div>
    </div>
  );
}

// ─── Exercise 4: Visual Tracking ──────────────────────────────────────────────
// DDA scaling:
//   nTotal   = min(15, round(7 + d×1.6))        → 9 … 15
//   nTargets = min(5,  round(1.5 + d×0.7))      → 2 … 5
//   speed    = 1.4 + d × 0.42                   → 1.82 … 3.5
function VisualTracking({ onHit, onMiss, difficulty, diffRef }) {
  const FH = 290;
  const [phase,    setPhase]    = useState("identify");
  const [dots,     setDots]     = useState([]);
  const [sel,      setSel]      = useState(new Set());
  const [result,   setResult]   = useState(null);
  const [nTargets, setNTargets] = useState(2);

  const animRef  = useRef(null);
  const dotsRef  = useRef([]);
  const tmr      = useRef(null);
  const fieldRef = useRef(null);
  const cb       = useRef({ onHit, onMiss });
  useEffect(() => { cb.current = { onHit, onMiss }; });

  const startRound = useCallback(() => {
    cancelAnimationFrame(animRef.current);
    clearTimeout(tmr.current);
    const d      = diffRef.current;
    const nTotal = Math.min(15, Math.round(7 + d * 1.6));
    const nT     = Math.min(5,  Math.round(1.5 + d * 0.7));
    const speed  = 1.4 + d * 0.42;
    const fw     = fieldRef.current?.offsetWidth || 580;
    const D      = 18;
    const initial = Array.from({ length: nTotal }, (_, i) => ({
      id: i, isT: i < nT,
      x:  D + Math.random() * (fw - D * 2),
      y:  D + Math.random() * (FH - D * 2),
      vx: (Math.random() < 0.5 ? 1 : -1) * (speed * 0.55 + Math.random() * speed * 0.9),
      vy: (Math.random() < 0.5 ? 1 : -1) * (speed * 0.55 + Math.random() * speed * 0.9),
    }));
    dotsRef.current = initial;
    setDots([...initial]); setSel(new Set()); setResult(null);
    setNTargets(nT); setPhase("identify");

    tmr.current = setTimeout(() => {
      setPhase("track");
      const fw2 = fieldRef.current?.offsetWidth || 580;
      const animate = () => {
        dotsRef.current = dotsRef.current.map(({ x, y, vx, vy, ...r }) => {
          x += vx; y += vy;
          if (x <= D || x >= fw2 - D) { vx = -vx; x = Math.max(D, Math.min(fw2 - D, x)); }
          if (y <= D || y >= FH  - D) { vy = -vy; y = Math.max(D, Math.min(FH  - D, y)); }
          return { x, y, vx, vy, ...r };
        });
        setDots([...dotsRef.current]);
        animRef.current = requestAnimationFrame(animate);
      };
      animRef.current = requestAnimationFrame(animate);
      tmr.current = setTimeout(() => {
        cancelAnimationFrame(animRef.current);
        setPhase("select");
      }, 5000);
    }, 3000);
  }, []);

  useEffect(() => {
    startRound();
    return () => { cancelAnimationFrame(animRef.current); clearTimeout(tmr.current); };
  }, []);

  const toggle = id => {
    if (phase !== "select") return;
    setSel(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };

  const submit = () => {
    const tIds = dotsRef.current.filter(d => d.isT).map(d => d.id);
    const ch   = tIds.filter(id => sel.has(id)).length;
    const wh   = [...sel].filter(id => !tIds.includes(id)).length;
    setResult({ ch, wh, nTargets, perfect: ch === nTargets && wh === 0 });
    setPhase("result");
    for (let i = 0; i < ch; i++) cb.current.onHit(500);
    for (let i = 0; i < wh; i++) cb.current.onMiss();
  };

  const dotClr = d => {
    if (phase === "identify") return d.isT ? "#ef4444" : "#3b82f6";
    if (phase === "track")    return "#3b82f6";
    if (phase === "select")   return sel.has(d.id) ? "#fbbf24" : "#3b82f6";
    if (d.isT && sel.has(d.id)) return "#4ade80";
    if (d.isT)                   return "#ef4444";
    if (sel.has(d.id))           return "#fb923c";
    return "#3b82f6";
  };

  const nTotal = Math.min(15, Math.round(7 + difficulty * 1.6));
  const spd    = (1.4 + difficulty * 0.42).toFixed(1);
  const phMsg  = {
    identify: `👁 MEMORIZE ${nTargets} RED dot${nTargets > 1 ? "s" : ""}! (3s)`,
    track:    "🔵 All blue — TRACK THEM! (5s)",
    select:   `🖱 CLICK the ${nTargets} you tracked!`,
  };

  return (
    <div style={{ ...G({ borderRadius: "18px" }), padding: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
        <h3 style={{ color: "white", margin: 0, fontSize: "17px", fontWeight: "800" }}>🔵 Visual Tracking</h3>
        <DiffBadge difficulty={difficulty} />
      </div>
      <p style={{ color: "rgba(255,255,255,0.38)", fontSize: "12px", margin: "0 0 10px" }}>
        {nTargets} targets in {nTotal} dots · Speed {spd}× · Identify→Track→Select
      </p>
      {phMsg[phase] && (
        <div style={{ background: "rgba(255,255,255,0.05)", borderRadius: "10px", padding: "8px 14px", marginBottom: "10px", textAlign: "center" }}>
          <div style={{ color: "white", fontWeight: "700", fontSize: "14px" }}>{phMsg[phase]}</div>
          {phase === "select" && <div style={{ color: "rgba(255,255,255,0.38)", fontSize: "12px" }}>Selected: {sel.size} / {nTargets}</div>}
        </div>
      )}
      <div ref={fieldRef} style={{ width: "100%", height: FH, background: "rgba(10,16,38,0.9)", borderRadius: "14px", position: "relative", overflow: "hidden", border: "1px solid rgba(255,255,255,0.06)", cursor: phase === "select" ? "pointer" : "default" }}>
        {dots.map(d => (
          <div key={d.id} onClick={() => toggle(d.id)}
            style={{ position: "absolute", left: d.x, top: d.y, width: "30px", height: "30px", borderRadius: "50%", background: dotClr(d), transform: "translate(-50%,-50%)", boxShadow: `0 0 8px ${dotClr(d)}80`, border: sel.has(d.id) ? "2px solid white" : "2px solid rgba(255,255,255,0.14)", cursor: phase === "select" ? "pointer" : "default", transition: phase === "track" ? "none" : "background 0.4s, box-shadow 0.4s" }} />
        ))}
      </div>
      {phase === "select" && (
        <div style={{ textAlign: "center", marginTop: "12px" }}>
          <button onClick={submit} disabled={sel.size === 0}
            style={Btn(sel.size > 0 ? "#7c3aed" : "#374151", { fontSize: "16px", opacity: sel.size > 0 ? 1 : 0.5 })}>
            ✓ Submit ({sel.size}/{nTargets})
          </button>
        </div>
      )}
      {phase === "result" && result && (
        <div style={{ ...G({ borderRadius: "14px" }), padding: "16px", textAlign: "center", marginTop: "12px" }}>
          <div style={{ fontSize: "28px", marginBottom: "4px" }}>{result.perfect ? "🎉" : "😅"}</div>
          <div style={{ color: "white", fontWeight: "700", fontSize: "16px" }}>
            {result.ch}/{result.nTargets} correct{result.wh > 0 ? ` · ${result.wh} wrong` : ""}
          </div>
          <button onClick={startRound} style={Btn("#7c3aed", { marginTop: "12px", fontSize: "14px" })}>▶ Next Round</button>
        </div>
      )}
    </div>
  );
}

// ─── Exercise 5: Focus Meditation (exempt from MISS_TOLERANCE) ───────────────
function MeditationWrapper({ playerName, onBack, onSessionSaved }) {
  const CYCLE = [
    { ph: "inhale", dur: 4, label: "Inhale", color: "#60a5fa" },
    { ph: "hold",   dur: 2, label: "Hold",   color: "#c4b5fd" },
    { ph: "exhale", dur: 4, label: "Exhale", color: "#4ade80" },
    { ph: "pause",  dur: 2, label: "Pause",  color: "#f472b6" },
  ];
  const [stage,   setStage]   = useState("setup");
  const [selDur,  setSelDur]  = useState(5);
  const [ci,      setCi]      = useState(0);
  const [phT,     setPhT]     = useState(0);
  const [totT,    setTotT]    = useState(0);
  const timerRef = useRef(null);
  const ci2      = useRef(0);
  const phT2     = useRef(0);
  const totT2    = useRef(0);
  const durRef   = useRef(5);

  const begin = () => {
    durRef.current = selDur;
    setCi(0); setPhT(0); setTotT(0);
    ci2.current = 0; phT2.current = 0; totT2.current = 0;
    setStage("active");
    timerRef.current = setInterval(() => {
      totT2.current += 0.1;
      phT2.current  += 0.1;
      const cur = CYCLE[ci2.current];
      if (phT2.current >= cur.dur) {
        ci2.current  = (ci2.current + 1) % CYCLE.length;
        phT2.current = 0;
        setCi(ci2.current);
      }
      setPhT(phT2.current); setTotT(totT2.current);
      if (totT2.current >= durRef.current * 60) {
        clearInterval(timerRef.current);
        onSessionSaved({ playerName, exercise: "Focus Meditation", hits: 0, misses: 0, rts: [], score: 50 * durRef.current, level: 1, streak: 0, timer: Math.floor(totT2.current), difficulty: 1, endReason: "complete" });
        setStage("done");
      }
    }, 100);
  };

  const stopReset = () => { clearInterval(timerRef.current); setStage("setup"); setPhT(0); setTotT(0); setCi(0); };
  useEffect(() => () => clearInterval(timerRef.current), []);

  if (stage === "setup") return (
    <div style={{ maxWidth: "640px", margin: "0 auto", padding: "20px" }}>
      <button onClick={onBack} style={Btn("#374151", { marginBottom: "16px", fontSize: "13px", padding: "7px 14px" })}>← Back</button>
      <div style={{ ...G({ borderRadius: "24px" }), padding: "40px 32px", textAlign: "center" }}>
        <div style={{ fontSize: "56px", marginBottom: "12px" }}>🧘</div>
        <h2 style={{ color: "white", margin: "0 0 6px", fontSize: "24px", fontWeight: "900" }}>Focus Meditation</h2>
        <p style={{ color: "rgba(255,255,255,0.48)", margin: "0 0 10px", fontSize: "14px" }}>Guided breathing · Inhale → Hold → Exhale → Pause</p>
        <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "rgba(124,58,237,0.18)", border: "1px solid rgba(167,139,250,0.3)", borderRadius: "20px", padding: "5px 18px", marginBottom: "24px" }}>
          <span>👤</span>
          <span style={{ color: "#c4b5fd", fontWeight: "700", fontSize: "14px" }}>{playerName}</span>
        </div>
        <p style={{ color: "rgba(255,255,255,0.6)", marginBottom: "10px", fontWeight: "600", fontSize: "14px" }}>Choose Duration:</p>
        <div style={{ display: "flex", gap: "10px", justifyContent: "center", marginBottom: "24px" }}>
          {[1, 5, 10, 15].map(d => (
            <button key={d} onClick={() => setSelDur(d)}
              style={Btn(d === selDur ? "#7c3aed" : "#374151", { padding: "10px 0", width: "72px", fontSize: "14px", border: d === selDur ? "2px solid #a78bfa" : "2px solid transparent" })}>
              {d}m
            </button>
          ))}
        </div>
        <button onClick={begin} style={Btn("#7c3aed", { width: "100%", padding: "15px", fontSize: "17px", borderRadius: "14px" })}>
          ▶ Start {selDur} Minute Session
        </button>
        <p style={{ color: "rgba(255,255,255,0.2)", fontSize: "12px", marginTop: "10px" }}>No miss tolerance · Relax and breathe</p>
      </div>
    </div>
  );

  if (stage === "done") return (
    <div style={{ maxWidth: "600px", margin: "0 auto", padding: "20px" }}>
      <div style={{ ...G({ borderRadius: "24px" }), padding: "44px 32px", textAlign: "center" }}>
        <div style={{ fontSize: "54px", marginBottom: "10px" }}>🎊</div>
        <h2 style={{ color: "white", margin: "0 0 6px", fontSize: "24px", fontWeight: "900" }}>Session Complete!</h2>
        <p style={{ color: "rgba(255,255,255,0.5)", margin: "0 0 4px" }}>{selDur} minute meditation</p>
        <div style={{ color: "#fbbf24", fontSize: "28px", fontWeight: "900", margin: "14px 0 22px" }}>+{50 * selDur} pts</div>
        <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
          <button onClick={stopReset} style={Btn("#374151")}>↺ Again</button>
          <button onClick={onBack}    style={Btn("#7c3aed")}>← Menu</button>
        </div>
      </div>
    </div>
  );

  const cur      = CYCLE[ci];
  const pProg    = phT / cur.dur;
  const scale    = cur.ph === "inhale" ? 0.65 + pProg * 0.7 : cur.ph === "hold" ? 1.35 : cur.ph === "exhale" ? 1.35 - pProg * 0.7 : 0.65;
  const totProg  = (totT / (selDur * 60)) * 100;
  const remain   = Math.max(0, selDur * 60 - totT);

  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", padding: "20px" }}>
      <div style={{ ...G({ borderRadius: "16px" }), padding: "10px 16px", marginBottom: "12px", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <button onClick={stopReset} style={Btn("#374151", { fontSize: "12px", padding: "5px 12px" })}>← Back</button>
        <span style={{ color: "#c4b5fd", fontWeight: "700", fontSize: "14px" }}>🧘 {playerName} · {selDur}m</span>
        <span style={{ color: "rgba(255,255,255,0.42)", fontSize: "13px" }}>{fmt(remain)}</span>
      </div>
      <div style={{ ...G({ borderRadius: "20px" }), padding: "22px 20px" }}>
        <div style={{ height: "4px", background: "rgba(255,255,255,0.08)", borderRadius: "2px", marginBottom: "18px", overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${Math.min(100, totProg)}%`, background: "#7c3aed", transition: "width 0.1s linear" }} />
        </div>
        <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "240px", marginBottom: "18px" }}>
          <div style={{ position: "relative", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ position: "absolute", width: `${scale * 200}px`, height: `${scale * 200}px`, borderRadius: "50%", background: `${cur.color}10`, transition: `all ${cur.dur}s ease` }} />
            <div style={{ width: `${scale * 145}px`, height: `${scale * 145}px`, borderRadius: "50%", background: `radial-gradient(circle,${cur.color}cc,${cur.color}44)`, display: "flex", alignItems: "center", justifyContent: "center", flexDirection: "column", transition: `all ${cur.dur}s ease` }}>
              <div style={{ color: "white", fontWeight: "900", fontSize: "14px", letterSpacing: "1px" }}>{cur.label}</div>
              <div style={{ color: "rgba(255,255,255,0.95)", fontSize: "30px", fontWeight: "900", lineHeight: 1 }}>{Math.ceil(Math.max(0, cur.dur - phT))}</div>
            </div>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "center", gap: "6px", flexWrap: "wrap" }}>
          {CYCLE.map((c, i) => (
            <div key={c.ph} style={{ padding: "3px 10px", borderRadius: "10px", fontSize: "11px", fontWeight: "700", background: i === ci ? `${c.color}20` : "rgba(255,255,255,0.04)", color: i === ci ? c.color : "rgba(255,255,255,0.18)", border: `1px solid ${i === ci ? c.color : "transparent"}`, transition: "all 0.4s" }}>
              {c.label} {c.dur}s
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── Main Menu ────────────────────────────────────────────────────────────────
function MainMenu({ playerName, onSelect, onShowSummary, sessionCount }) {
  const EX = [
    { id: "sustained", icon: "👁",  name: "Sustained Attention",   desc: "Click yellow targets before they vanish",   benefit: "Improves vigilance and sustained concentration" },
    { id: "stroop",    icon: "🎨", name: "Interference Control",   desc: "Ignore distracting color information",      benefit: "Enhances ability to filter distractions" },
    { id: "switching", icon: "⚡", name: "Attention Switching",     desc: "Rapidly switch categorization rules",       benefit: "Improves mental flexibility and task switching" },
    { id: "tracking",  icon: "🔵", name: "Visual Tracking",        desc: "Track multiple moving objects",             benefit: "Enhances spatial attention and tracking" },
    { id: "meditation",icon: "🧘", name: "Focus Meditation",       desc: "Guided breathing — your own pace",          benefit: "Builds baseline attention and mindfulness" },
  ];
  return (
    <div style={{ maxWidth: "680px", margin: "0 auto", padding: "20px" }}>
      <div style={{ ...G({ borderRadius: "24px" }), padding: "28px 24px" }}>
        <div style={{ textAlign: "center", marginBottom: "20px" }}>
          <h1 style={{ color: "white", margin: "0 0 4px", fontSize: "26px", fontWeight: "900" }}>🎯 Focus Training</h1>
          <div style={{ display: "inline-flex", alignItems: "center", gap: "8px", background: "rgba(124,58,237,0.18)", border: "1px solid rgba(167,139,250,0.28)", borderRadius: "20px", padding: "4px 16px", marginTop: "8px" }}>
            <span style={{ fontSize: "13px" }}>👋</span>
            <span style={{ color: "#c4b5fd", fontWeight: "700", fontSize: "13px" }}>Welcome, {playerName}</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "16px" }}>
          {EX.map(ex => (
            <div key={ex.id} onClick={() => onSelect(ex.id)}
              style={{ ...G({ borderRadius: "16px" }), padding: "16px 18px", display: "flex", alignItems: "center", gap: "14px", cursor: "pointer", transition: "all 0.18s" }}
              onMouseEnter={e => { e.currentTarget.style.background = "rgba(255,255,255,0.12)"; e.currentTarget.style.transform = "translateY(-2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.background = "rgba(255,255,255,0.07)"; e.currentTarget.style.transform = "none"; }}>
              <span style={{ fontSize: "24px", flexShrink: 0 }}>{ex.icon}</span>
              <div style={{ flex: 1 }}>
                <div style={{ color: "white", fontWeight: "700", fontSize: "15px" }}>{ex.name}</div>
                <div style={{ color: "rgba(255,255,255,0.48)", fontSize: "12px" }}>{ex.desc}</div>
                <div style={{ color: "#7dd3fc", fontSize: "11px", marginTop: "1px" }}>{ex.benefit}</div>
              </div>
              <div style={{ color: "rgba(255,255,255,0.18)", fontSize: "20px" }}>›</div>
            </div>
          ))}
        </div>

        <button onClick={onShowSummary}
          style={Btn("#1e1b4b", { width: "100%", fontSize: "14px", padding: "12px", border: "1px solid rgba(124,58,237,0.4)" })}>
          📊 Session History{sessionCount > 0 ? ` (${sessionCount} session${sessionCount !== 1 ? "s" : ""})` : ""}
        </button>
      </div>
    </div>
  );
}

// ─── Exercise meta-info ───────────────────────────────────────────────────────
const EX_META = {
  sustained: { name: "Sustained Attention",  icon: "👁",  desc: "Yellow targets appear randomly in the field. Click them within the time window before they disappear. Miss 3 targets and the session ends immediately." },
  stroop:    { name: "Interference Control", icon: "🎨", desc: "A color word appears in a possibly mismatched font color. Decide if the word's meaning MATCHES its display color. Speed and accuracy both matter." },
  switching: { name: "Attention Switching",  icon: "⚡", desc: "Categorize stimuli by COLOR, SHAPE, or SIZE. The rule switches randomly — stay alert for task changes and respond before the countdown expires." },
  tracking:  { name: "Visual Tracking",      icon: "🔵", desc: "Red target dots are shown briefly, then all dots turn blue and start moving. Track them mentally through 5 seconds of motion, then click the ones you followed." },
};

// ─── App Root ─────────────────────────────────────────────────────────────────
export default function FocusTraining() {
  const [playerName,       setPlayerName]       = useState("");       // "" = show GlobalNameModal
  const [screen,           setScreen]           = useState("menu");
  const [allSessions,      setAllSessions]      = useState([]);
  const [showGlobalSummary,setShowGlobalSummary]= useState(false);

  const saveSession = useCallback(rec => setAllSessions(prev => [...prev, rec]), []);

  const bg = "linear-gradient(135deg,#0f0c29 0%,#302b63 35%,#4c1d95 65%,#831843 100%)";

  // ── Step 1: Page loaded → show global NameModal ──
  if (!playerName) return (
    <div style={{ minHeight: "100vh", background: bg, fontFamily: "'Segoe UI',system-ui,sans-serif" }}>
      <style>{`button:hover{opacity:.88}button:active{transform:scale(.97)}`}</style>
      <GlobalNameModal onConfirm={setPlayerName} />
    </div>
  );

  return (
    <div style={{ minHeight: "100vh", background: bg, padding: "14px 0", fontFamily: "'Segoe UI',system-ui,sans-serif" }}>
      <style>{`button:hover{opacity:.88}button:active{transform:scale(.97)}`}</style>

      {/* ── Main menu ── */}
      {screen === "menu" && !showGlobalSummary && (
        <MainMenu
          playerName={playerName}
          onSelect={setScreen}
          onShowSummary={() => setShowGlobalSummary(true)}
          sessionCount={allSessions.length}
        />
      )}

      {/* ── History table ── */}
      {screen === "menu" && showGlobalSummary && (
        <GlobalSummaryModal sessions={allSessions} onClose={() => setShowGlobalSummary(false)} />
      )}

      {/* ── Meditation (own lifecycle, no miss tolerance) ── */}
      {screen === "meditation" && (
        <MeditationWrapper
          playerName={playerName}
          onBack={() => setScreen("menu")}
          onSessionSaved={saveSession}
        />
      )}

      {/* ── The 4 active exercises via ExerciseWrapper ── */}
      {EX_META[screen] && (
        <ExerciseWrapper
          key={screen}
          playerName={playerName}
          exerciseName={EX_META[screen].name}
          exerciseIcon={EX_META[screen].icon}
          exerciseDesc={EX_META[screen].desc}
          onBack={() => setScreen("menu")}
          onSessionSaved={saveSession}
          renderExercise={props => {
            if (screen === "sustained") return <SustainedAttention {...props} />;
            if (screen === "stroop")    return <StroopTask          {...props} />;
            if (screen === "switching") return <AttentionSwitching  {...props} />;
            if (screen === "tracking")  return <VisualTracking       {...props} />;
          }}
        />
      )}
    </div>
  );
}
