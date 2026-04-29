import { useState, useEffect, useRef, useCallback } from "react";

// ─── DATA ───────────────────────────────────────────────────────────────────

const DAYS = [
  {
    id: "A", label: "Day A", title: "Full Body A", bias: "Strength Bias",
    color: "#2563eb", light: "#eff6ff", border: "#bfdbfe",
    sections: [
      { name: "Warmup", warmup: true, exercises: [
        { name: "1km Run",    scheme: "1km",   isCardio: true, cardioKey: "run_1km" },
        { name: "500m Row",   scheme: "500m",  isCardio: true, cardioKey: "row_500m" },
        { name: "Stretching", scheme: "10 min", isStretch: true },
      ]},
      { name: "Push", exercises: [
        { name: "Bench Press",    scheme: "4×6–8"  },
        { name: "Overhead Press", scheme: "3×8–10" },
        { name: "Lateral Raise",  scheme: "3×15"   },
      ]},
      { name: "Pull", exercises: [
        { name: "Weighted Pull-Ups", scheme: "4×6–8"   },
        { name: "Smith Row",         scheme: "3×10–12" },
        { name: "Bicep Curls",       scheme: "3×10–12" },
      ]},
      { name: "Legs", exercises: [
        { name: "Leg Press",              scheme: "4×10–12" },
        { name: "Seated Hamstring Curl",  scheme: "3×10–12" },
      ]},
      { name: "Core", exercises: [
        { name: "Toes to Bar", scheme: "4×10–12" },
      ]},
    ],
  },
  {
    id: "B", label: "Day B", title: "Full Body B", bias: "Hypertrophy Bias",
    color: "#059669", light: "#ecfdf5", border: "#a7f3d0",
    sections: [
      { name: "Warmup", warmup: true, exercises: [
        { name: "1km Run",    scheme: "1km",   isCardio: true, cardioKey: "run_1km" },
        { name: "500m Row",   scheme: "500m",  isCardio: true, cardioKey: "row_500m" },
        { name: "Stretching", scheme: "10 min", isStretch: true },
      ]},
      { name: "Push", exercises: [
        { name: "Incline Dumbbell Bench", scheme: "4×8–10"  },
        { name: "Dumbbell Chest Fly",     scheme: "3×12–15" },
        { name: "Skullcrushers",          scheme: "3×12"    },
      ]},
      { name: "Pull", exercises: [
        { name: "Lat Pulldown",  scheme: "4×10–12" },
        { name: "Cable Row",     scheme: "3×10–12" },
        { name: "Hammer Curls",  scheme: "3×10–12" },
      ]},
      { name: "Legs", exercises: [
        { name: "Weighted Lunges",       scheme: "3×12/leg" },
        { name: "Seated Hamstring Curl", scheme: "3×10–12"  },
      ]},
      { name: "Core", exercises: [
        { name: "Decline Crunch (weighted)", scheme: "4×15" },
      ]},
    ],
  },
  {
    id: "C", label: "Day C", title: "Full Body C", bias: "Strength + Hypertrophy",
    color: "#d97706", light: "#fffbeb", border: "#fde68a",
    sections: [
      { name: "Warmup", warmup: true, exercises: [
        { name: "1km Run",    scheme: "1km",   isCardio: true, cardioKey: "run_1km" },
        { name: "500m Row",   scheme: "500m",  isCardio: true, cardioKey: "row_500m" },
        { name: "Stretching", scheme: "10 min", isStretch: true },
      ]},
      { name: "Push", exercises: [
        { name: "Arnold Press",   scheme: "4×8–10"  },
        { name: "Rope Pushdown",  scheme: "3×12–15" },
        { name: "Wide Push-Ups",  scheme: "3×15–20" },
      ]},
      { name: "Pull", exercises: [
        { name: "Deadlift (form focus)", scheme: "4×5–6"   },
        { name: "Chin-Ups",              scheme: "3×max"    },
        { name: "Preacher Curls",        scheme: "3×12–15" },
      ]},
      { name: "Legs", exercises: [
        { name: "Leg Press",         scheme: "4×10–12" },
        { name: "Weighted Lunges",   scheme: "3×12/leg" },
      ]},
      { name: "Core", exercises: [
        { name: "Side Plank", scheme: "3×40s/side" },
      ]},
    ],
  },
];

const ALL_EXERCISES = [...new Set(
  DAYS.flatMap(d => d.sections.filter(s => !s.warmup).flatMap(s => s.exercises.map(e => e.name)))
)];

const CARDIO_EXERCISES = [
  { key: "run_1km",  label: "1km Run",  icon: "🏃" },
  { key: "row_500m", label: "500m Row", icon: "🚣" },
];

const NAV = [
  { id: "home",     icon: "🏠", label: "Home",     color: "#2563eb" },
  { id: "cardio",   icon: "⚡", label: "Cardio",   color: "#e11d48" },
  { id: "progress", icon: "📈", label: "Progress", color: "#7c3aed" },
  { id: "history",  icon: "📋", label: "History",  color: "#0891b2" },
];

// ─── STORAGE ─────────────────────────────────────────────────────────────────

const LOGS_KEY     = "wl_logs_v4";
const SESSIONS_KEY = "wl_sessions_v4";
const CARDIO_KEY   = "wl_cardio_v4";

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}
function getDateKey() { return new Date().toISOString().split("T")[0]; }
function getExKey(dayId, section, exercise) { return `${dayId}__${section}__${exercise}`; }

function formatTime(secs) {
  if (!secs && secs !== 0) return "—";
  return `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`;
}
function parseTime(str) {
  if (!str) return null;
  const parts = str.split(":").map(Number);
  if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) return parts[0] * 60 + parts[1];
  const n = parseInt(str);
  return isNaN(n) ? null : n;
}

// ─── MODALS (defined outside App to avoid re-creation on every render) ───────

function ModalShell({ onClose, children }) {
  return (
    <div
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "flex-end" }}
      onPointerDown={e => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div style={{ background: "#fff", width: "100%", maxWidth: 480, margin: "0 auto", borderRadius: "22px 22px 0 0", padding: "28px 24px 44px" }}>
        <div style={{ width: 36, height: 4, background: "#e2e8f0", borderRadius: 100, margin: "0 auto 22px" }} />
        {children}
      </div>
    </div>
  );
}

// Weight/reps log modal — stable component, no re-creation on parent render
function LogModal({ modal, onClose, onSave, lastLog }) {
  const [weight, setWeight] = useState(modal?.prefill?.weight || "");
  const [reps,   setReps]   = useState(modal?.prefill?.reps   || "");
  const [notes,  setNotes]  = useState(modal?.prefill?.notes  || "");

  // Reset when modal target changes
  useEffect(() => {
    if (modal) {
      setWeight(modal.prefill?.weight || "");
      setReps(modal.prefill?.reps     || "");
      setNotes(modal.prefill?.notes   || "");
    }
  }, [modal?.exercise, modal?.dayId]);

  if (!modal) return null;

  return (
    <ModalShell onClose={onClose}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 2, color: "#94a3b8", textTransform: "uppercase", marginBottom: 4 }}>Log Set</div>
      <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginBottom: 22 }}>{modal.exercise}</div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 12 }}>
        <div>
          <label style={labelStyle}>Weight (kg)</label>
          <input
            type="number" inputMode="decimal" placeholder="e.g. 80"
            value={weight}
            onChange={e => setWeight(e.target.value)}
            style={bigInputStyle}
            autoComplete="off"
          />
        </div>
        <div>
          <label style={labelStyle}>Reps</label>
          <input
            type="number" inputMode="numeric" placeholder="e.g. 10"
            value={reps}
            onChange={e => setReps(e.target.value)}
            style={bigInputStyle}
            autoComplete="off"
          />
        </div>
      </div>

      <label style={labelStyle}>Notes</label>
      <input
        type="text" inputMode="text" placeholder="e.g. pause reps, RPE 8..."
        value={notes}
        onChange={e => setNotes(e.target.value)}
        style={{ ...inputStyle, marginBottom: 16 }}
        autoComplete="off"
      />

      {lastLog && (
        <div style={prevStyle}>
          📌 Last ({lastLog.date}): <strong>{lastLog.weight ? `${lastLog.weight}kg` : "—"}</strong> × <strong>{lastLog.reps || "—"} reps</strong>
          {lastLog.notes ? ` · "${lastLog.notes}"` : ""}
        </div>
      )}

      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={onClose} style={cancelBtnStyle}>Cancel</button>
        <button onClick={() => onSave({ weight, reps, notes })} style={{ ...saveBtnStyle, background: "#2563eb" }}>Save</button>
      </div>
    </ModalShell>
  );
}

// Cardio time modal — same pattern
function CardioModal({ modal, onClose, onSave, lastEntry, bestEntry }) {
  const [time,  setTime]  = useState(modal?.prefill?.time  || "");
  const [notes, setNotes] = useState(modal?.prefill?.notes || "");

  useEffect(() => {
    if (modal) {
      setTime(modal.prefill?.time   || "");
      setNotes(modal.prefill?.notes || "");
    }
  }, [modal?.cardioKey]);

  if (!modal) return null;

  return (
    <ModalShell onClose={onClose}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 2, color: "#94a3b8", textTransform: "uppercase", marginBottom: 4 }}>Log Time</div>
      <div style={{ fontSize: 20, fontWeight: 800, color: "#0f172a", marginBottom: 4 }}>{modal.label}</div>
      <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 20 }}>Format: m:ss — e.g. 4:35</div>

      <input
        type="text" inputMode="numeric" placeholder="4:35"
        value={time}
        onChange={e => setTime(e.target.value)}
        style={{ ...bigInputStyle, width: "100%", textAlign: "center", fontSize: 36, letterSpacing: 4, marginBottom: 12 }}
        autoComplete="off"
      />

      <label style={labelStyle}>Notes</label>
      <input
        type="text" inputMode="text" placeholder="New PB, felt strong..."
        value={notes}
        onChange={e => setNotes(e.target.value)}
        style={{ ...inputStyle, marginBottom: 16 }}
        autoComplete="off"
      />

      {(lastEntry || bestEntry) && (
        <div style={{ ...prevStyle, background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b" }}>
          {lastEntry && <>Last: <strong>{lastEntry.time}</strong></>}
          {lastEntry && bestEntry && " · "}
          {bestEntry && <>Best: <strong>{bestEntry.time}</strong> 🏆</>}
        </div>
      )}

      <div style={{ display: "flex", gap: 10 }}>
        <button onClick={onClose} style={cancelBtnStyle}>Cancel</button>
        <button onClick={() => onSave({ time, notes })} style={{ ...saveBtnStyle, background: "#e11d48" }}>Save</button>
      </div>
    </ModalShell>
  );
}

function ImportModal({ text, onClose, onMerge, onReplace }) {
  if (!text) return null;
  return (
    <ModalShell onClose={onClose}>
      <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 2, color: "#94a3b8", textTransform: "uppercase", marginBottom: 4 }}>Restore Backup</div>
      <div style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", marginBottom: 10 }}>Import Data</div>
      <div style={{ fontSize: 13, color: "#64748b", marginBottom: 22, lineHeight: 1.6 }}>
        Merge with existing data, or replace everything?
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
        <button onClick={onMerge}   style={{ ...saveBtnStyle, background: "#0891b2", padding: "16px" }}>Merge with existing data</button>
        <button onClick={onReplace} style={{ ...saveBtnStyle, background: "#64748b", padding: "16px" }}>Replace all data</button>
        <button onClick={onClose}   style={{ ...cancelBtnStyle, padding: "14px" }}>Cancel</button>
      </div>
    </ModalShell>
  );
}

// ─── SHARED STYLES ────────────────────────────────────────────────────────────

const labelStyle = {
  fontSize: 10, fontWeight: 700, color: "#64748b",
  letterSpacing: 1.5, textTransform: "uppercase",
  display: "block", marginBottom: 6,
};
const inputStyle = {
  width: "100%", padding: "12px 14px",
  border: "2px solid #e2e8f0", borderRadius: 12,
  fontSize: 15, color: "#0f172a", outline: "none",
  boxSizing: "border-box", background: "#f8fafc",
  WebkitAppearance: "none",
};
const bigInputStyle = {
  width: "100%", padding: "13px 14px",
  border: "2px solid #e2e8f0", borderRadius: 12,
  fontSize: 22, fontWeight: 700, color: "#0f172a",
  outline: "none", boxSizing: "border-box", background: "#f8fafc",
  WebkitAppearance: "none",
};
const prevStyle = {
  background: "#f0fdf4", border: "1px solid #bbf7d0",
  borderRadius: 10, padding: "10px 14px",
  marginBottom: 16, fontSize: 13, color: "#166534",
};
const cancelBtnStyle = {
  flex: 1, padding: "15px", background: "#f1f5f9",
  border: "none", borderRadius: 12, fontSize: 15,
  fontWeight: 600, cursor: "pointer", color: "#64748b",
};
const saveBtnStyle = {
  flex: 2, padding: "15px", border: "none",
  borderRadius: 12, fontSize: 15, fontWeight: 800,
  cursor: "pointer", color: "#fff",
};

// ─── CHART HELPERS ────────────────────────────────────────────────────────────

function strCoords(data, w = 320, h = 130, pad = 24) {
  if (data.length < 2) return [];
  const vals = data.map(d => d.weight);
  const minV = Math.min(...vals), range = Math.max(...vals) - minV || 1;
  return data.map((d, i) => ({
    ...d,
    x: pad + (i / (data.length - 1)) * (w - pad * 2),
    y: h - pad - ((d.weight - minV) / range) * (h - pad * 2),
  }));
}

function cardioCoords(data, w = 300, h = 60, pad = 8) {
  if (data.length < 2) return [];
  const vals = data.map(d => d.secs);
  const minV = Math.min(...vals), maxV = Math.max(...vals), range = maxV - minV || 1;
  return data.map((d, i, arr) => ({
    ...d,
    x: pad + (i / (arr.length - 1)) * (w - pad * 2),
    y: h - pad - ((maxV - d.secs) / range) * (h - pad * 2),
  }));
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────

export default function App() {
  const [view, setView]           = useState("home");
  const [activeDay, setActiveDay] = useState(null);
  const [logs, setLogs]           = useState(() => load(LOGS_KEY, {}));
  const [sessions, setSessions]   = useState(() => load(SESSIONS_KEY, []));
  const [cardioLogs, setCardioLogs] = useState(() => load(CARDIO_KEY, {}));
  const [completed, setCompleted] = useState({});
  const [sessionStart, setSessionStart] = useState(null);
  const [expandedSection, setExpandedSection] = useState(null);
  const [progressEx, setProgressEx] = useState(ALL_EXERCISES[0]);

  // Modal state — single objects, not inline component defs
  const [logModal,    setLogModal]    = useState(null); // { dayId, section, exercise, prefill }
  const [cardioModal, setCardioModal] = useState(null); // { cardioKey, label, prefill }
  const [importText,  setImportText]  = useState("");

  const importRef = useRef();
  const [toast, setToast] = useState(null);

  useEffect(() => { save(LOGS_KEY,     logs);      }, [logs]);
  useEffect(() => { save(SESSIONS_KEY, sessions);  }, [sessions]);
  useEffect(() => { save(CARDIO_KEY,   cardioLogs);}, [cardioLogs]);

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(null), 2400); }

  // ── Log helpers ──────────────────────────────────────────────────────────

  function getLastLog(dayId, section, exercise) {
    const d = logs[getExKey(dayId, section, exercise)];
    if (!d) return null;
    const dates = Object.keys(d).sort().reverse();
    return dates.length ? { date: dates[0], ...d[dates[0]] } : null;
  }
  function getTodayLog(dayId, section, exercise) {
    return logs[getExKey(dayId, section, exercise)]?.[getDateKey()] || null;
  }
  function getCardioHistory(key) {
    return Object.entries(cardioLogs[key] || {}).sort((a, b) => a[0].localeCompare(b[0]));
  }
  function getStrengthHistory(exName) {
    const result = [];
    for (const day of DAYS) {
      for (const sec of day.sections) {
        if (sec.exercises?.find(e => e.name === exName)) {
          const key = getExKey(day.id, sec.name, exName);
          for (const [date, entry] of Object.entries(logs[key] || {})) {
            if (entry.weight) result.push({ date, weight: parseFloat(entry.weight), reps: entry.reps, notes: entry.notes });
          }
        }
      }
    }
    return result.sort((a, b) => a.date.localeCompare(b.date));
  }

  // ── Open modals ──────────────────────────────────────────────────────────

  function openLog(dayId, section, exercise) {
    const prefill = logs[getExKey(dayId, section, exercise)]?.[getDateKey()] || {};
    setLogModal({ dayId, section, exercise, prefill });
  }
  function saveLog({ weight, reps, notes }) {
    if (!logModal) return;
    const key = getExKey(logModal.dayId, logModal.section, logModal.exercise);
    setLogs(prev => ({ ...prev, [key]: { ...(prev[key] || {}), [getDateKey()]: { weight, reps, notes } } }));
    setLogModal(null); showToast("Logged ✓");
  }

  function openCardioLog(cardioKey, label) {
    const prefill = cardioLogs[cardioKey]?.[getDateKey()] || {};
    setCardioModal({ cardioKey, label, prefill });
  }
  function saveCardioLog({ time, notes }) {
    if (!cardioModal) return;
    const secs = parseTime(time);
    setCardioLogs(prev => ({
      ...prev,
      [cardioModal.cardioKey]: { ...(prev[cardioModal.cardioKey] || {}), [getDateKey()]: { time, secs, notes } }
    }));
    setCardioModal(null); showToast("Cardio logged ✓");
  }

  // ── Export / Import ───────────────────────────────────────────────────────

  function exportData() {
    const payload = { exportedAt: new Date().toISOString(), version: 4, sessions, logs, cardioLogs };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url; a.download = `workout-backup-${getDateKey()}.json`; a.click();
    URL.revokeObjectURL(url);
    showToast("✅ Backup downloaded!");
  }

  function handleFileImport(e) {
    const file = e.target.files?.[0]; if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => setImportText(ev.target.result);
    reader.readAsText(file);
    e.target.value = "";
  }

  function doImport(replace) {
    try {
      const data = JSON.parse(importText);
      if (!data.version || !data.sessions) throw new Error("bad");
      if (replace) {
        setSessions(data.sessions || []);
        setLogs(data.logs || {});
        setCardioLogs(data.cardioLogs || {});
      } else {
        setSessions(prev => {
          const existing = new Set(prev.map(s => `${s.date}__${s.dayId}`));
          const newOnes  = (data.sessions || []).filter(s => !existing.has(`${s.date}__${s.dayId}`));
          return [...prev, ...newOnes].sort((a, b) => b.date.localeCompare(a.date));
        });
        setLogs(prev => {
          const m = { ...prev };
          for (const [k, v] of Object.entries(data.logs || {})) m[k] = { ...(prev[k] || {}), ...v };
          return m;
        });
        setCardioLogs(prev => {
          const m = { ...prev };
          for (const [k, v] of Object.entries(data.cardioLogs || {})) m[k] = { ...(prev[k] || {}), ...v };
          return m;
        });
      }
      setImportText(""); showToast("✅ Data imported!");
    } catch { showToast("❌ Invalid backup file"); setImportText(""); }
  }

  // ── Session ───────────────────────────────────────────────────────────────

  function startDay(day) {
    setActiveDay(day); setCompleted({});
    setExpandedSection("Warmup"); setSessionStart(Date.now()); setView("day");
  }
  function toggleComplete(exName, section) {
    setCompleted(prev => ({ ...prev, [`${section}__${exName}`]: !prev[`${section}__${exName}`] }));
  }
  function finishSession() {
    const duration = sessionStart ? Math.round((Date.now() - sessionStart) / 60000) : 0;
    const total    = activeDay.sections.flatMap(s => s.exercises).length;
    const done     = Object.values(completed).filter(Boolean).length;
    setSessions(prev => [
      { date: getDateKey(), dayId: activeDay.id, dayTitle: activeDay.title, duration, completed: done, total },
      ...(Array.isArray(prev) ? prev : [])
    ]);
    setView("home"); showToast(`Done! ${done}/${total} · ${duration} min`);
  }

  const sessionList  = Array.isArray(sessions) ? sessions : [];
  const totalEx      = activeDay ? activeDay.sections.flatMap(s => s.exercises).length : 0;
  const doneCount    = Object.values(completed).filter(Boolean).length;
  const pct          = totalEx ? Math.round((doneCount / totalEx) * 100) : 0;

  // Progress
  const strengthHistory = getStrengthHistory(progressEx);
  const maxWeight = strengthHistory.length ? Math.max(...strengthHistory.map(h => h.weight)) : 0;
  const improvement = strengthHistory.length >= 2
    ? ((strengthHistory[strengthHistory.length-1].weight - strengthHistory[0].weight) / strengthHistory[0].weight * 100).toFixed(1)
    : null;
  const sc = strCoords(strengthHistory);
  const strPolyline = sc.map(c => `${c.x},${c.y}`).join(" ");

  // ── RENDER ────────────────────────────────────────────────────────────────

  return (
    <div style={{ fontFamily: "'Segoe UI', system-ui, sans-serif", background: "#f1f5f9", minHeight: "100vh", maxWidth: 480, margin: "0 auto", paddingBottom: view === "day" ? 0 : 82 }}>

      {/* Toast */}
      {toast && (
        <div style={{ position: "fixed", top: 20, left: "50%", transform: "translateX(-50%)", background: "#0f172a", color: "#fff", padding: "11px 24px", borderRadius: 100, fontSize: 13, fontWeight: 600, zIndex: 9999, boxShadow: "0 4px 24px rgba(0,0,0,0.25)", whiteSpace: "nowrap" }}>
          {toast}
        </div>
      )}

      {/* Hidden file input */}
      <input ref={importRef} type="file" accept=".json" style={{ display: "none" }} onChange={handleFileImport} />

      {/* Modals */}
      <LogModal
        modal={logModal}
        onClose={() => setLogModal(null)}
        onSave={saveLog}
        lastLog={logModal ? getLastLog(logModal.dayId, logModal.section, logModal.exercise) : null}
      />
      <CardioModal
        modal={cardioModal}
        onClose={() => setCardioModal(null)}
        onSave={saveCardioLog}
        lastEntry={cardioModal ? (() => { const h = getCardioHistory(cardioModal.cardioKey).filter(([d]) => d !== getDateKey()); return h.length ? h[h.length-1][1] : null; })() : null}
        bestEntry={cardioModal ? (() => { const h = getCardioHistory(cardioModal.cardioKey).filter(([,e]) => e.secs); return h.length ? h.reduce((b,[,e]) => (!b || e.secs < b.secs) ? e : b, null) : null; })() : null}
      />
      <ImportModal
        text={importText}
        onClose={() => setImportText("")}
        onMerge={() => doImport(false)}
        onReplace={() => doImport(true)}
      />

      {/* ══ HOME ══ */}
      {view === "home" && (
        <div>
          <div style={{ background: "#0f172a", padding: "52px 24px 28px" }}>
            <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: 3, color: "#60a5fa", textTransform: "uppercase", marginBottom: 6 }}>3-Day · Full Body</div>
            <div style={{ fontSize: 34, fontWeight: 900, color: "#fff", lineHeight: 1.1 }}>Workout Split</div>
            <div style={{ fontSize: 13, color: "#64748b", marginTop: 6 }}>45 min sessions · warmup included</div>
          </div>

          {sessionList.length > 0 && (
            <div style={{ background: "#1e293b", padding: "14px 24px", display: "flex" }}>
              {[["Total", sessionList.length, "#60a5fa"],["Day A",sessionList.filter(s=>s.dayId==="A").length,"#60a5fa"],["Day B",sessionList.filter(s=>s.dayId==="B").length,"#34d399"],["Day C",sessionList.filter(s=>s.dayId==="C").length,"#fbbf24"]].map(([label,val,col])=>(
                <div key={label} style={{ flex:1, textAlign:"center" }}>
                  <div style={{ fontSize:22, fontWeight:900, color:col }}>{val}</div>
                  <div style={{ fontSize:9, color:"#475569", fontWeight:700, letterSpacing:1.5, textTransform:"uppercase" }}>{label}</div>
                </div>
              ))}
            </div>
          )}

          <div style={{ padding: "20px 16px", display: "flex", flexDirection: "column", gap: 14 }}>
            {DAYS.map(day => {
              const last    = sessionList.find(s => s.dayId === day.id);
              const exCount = day.sections.filter(s => !s.warmup).flatMap(s => s.exercises).length;
              return (
                <div key={day.id} onClick={() => startDay(day)} style={{ background:"#fff", borderRadius:18, overflow:"hidden", boxShadow:"0 2px 16px rgba(0,0,0,0.07)", cursor:"pointer", border:`1.5px solid ${day.border}` }}>
                  <div style={{ background:day.color, padding:"22px 22px 18px" }}>
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                      <div>
                        <div style={{ fontSize:10, fontWeight:700, letterSpacing:3, color:"rgba(255,255,255,0.65)", textTransform:"uppercase", marginBottom:4 }}>{day.label}</div>
                        <div style={{ fontSize:24, fontWeight:900, color:"#fff" }}>{day.title}</div>
                        <div style={{ fontSize:12, color:"rgba(255,255,255,0.75)", marginTop:4 }}>{day.bias}</div>
                      </div>
                      <div style={{ background:"rgba(255,255,255,0.18)", borderRadius:10, padding:"8px 14px", textAlign:"center" }}>
                        <div style={{ fontSize:18, fontWeight:900, color:"#fff" }}>{exCount}</div>
                        <div style={{ fontSize:9, color:"rgba(255,255,255,0.7)", fontWeight:700, letterSpacing:1 }}>EXERCISES</div>
                      </div>
                    </div>
                  </div>
                  <div style={{ padding:"12px 22px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div style={{ display:"flex", gap:6 }}>
                      {day.sections.filter(s=>!s.warmup).map(s=>(
                        <span key={s.name} style={{ fontSize:11, fontWeight:700, background:day.light, color:day.color, border:`1px solid ${day.border}`, borderRadius:6, padding:"3px 9px" }}>{s.name}</span>
                      ))}
                    </div>
                    <div style={{ fontSize:11, color:"#94a3b8" }}>{last ? `Last: ${last.date}` : "Not started"}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══ DAY VIEW ══ */}
      {view === "day" && activeDay && (
        <div>
          <div style={{ background:activeDay.color, padding:"48px 20px 18px", position:"sticky", top:0, zIndex:10 }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div>
                <button onClick={()=>setView("home")} style={{ background:"rgba(255,255,255,0.2)", border:"none", color:"#fff", borderRadius:8, padding:"6px 14px", fontSize:13, fontWeight:600, cursor:"pointer", marginBottom:10 }}>← Back</button>
                <div style={{ fontSize:10, fontWeight:700, letterSpacing:3, color:"rgba(255,255,255,0.7)", textTransform:"uppercase" }}>{activeDay.label}</div>
                <div style={{ fontSize:26, fontWeight:900, color:"#fff" }}>{activeDay.title}</div>
              </div>
              <div style={{ textAlign:"right", paddingTop:36 }}>
                <div style={{ fontSize:32, fontWeight:900, color:"#fff", lineHeight:1 }}>{pct}%</div>
                <div style={{ fontSize:10, color:"rgba(255,255,255,0.65)", fontWeight:700, letterSpacing:1 }}>{doneCount}/{totalEx}</div>
              </div>
            </div>
            <div style={{ background:"rgba(255,255,255,0.25)", borderRadius:100, height:5, marginTop:14, overflow:"hidden" }}>
              <div style={{ background:"#fff", height:"100%", width:`${pct}%`, borderRadius:100, transition:"width 0.35s ease" }} />
            </div>
          </div>

          <div style={{ padding:"16px 14px 120px" }}>
            {activeDay.sections.map(section => {
              const isOpen  = expandedSection === section.name;
              const secDone = section.exercises.filter(ex => completed[`${section.name}__${ex.name}`]).length;
              return (
                <div key={section.name} style={{ marginBottom:10 }}>
                  <button onClick={()=>setExpandedSection(isOpen ? null : section.name)}
                    style={{ width:"100%", display:"flex", justifyContent:"space-between", alignItems:"center", padding:"15px 18px", background:section.warmup?"#fefce8":"#fff", border:section.warmup?"1.5px solid #fde68a":"1.5px solid #e2e8f0", borderRadius:isOpen?"14px 14px 0 0":14, cursor:"pointer" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      <span style={{ fontSize:18 }}>{section.warmup?"🔥":section.name==="Push"?"💪":section.name==="Pull"?"🏋️":section.name==="Legs"?"🦵":"⚡"}</span>
                      <span style={{ fontSize:15, fontWeight:800, color:"#0f172a" }}>{section.name}</span>
                      <span style={{ fontSize:11, color:"#94a3b8" }}>{section.exercises.length} ex</span>
                    </div>
                    <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                      {!section.warmup && secDone>0 && <span style={{ fontSize:11, fontWeight:700, color:"#22c55e" }}>{secDone}/{section.exercises.length}</span>}
                      <span style={{ color:"#cbd5e1", fontSize:12 }}>{isOpen?"▲":"▼"}</span>
                    </div>
                  </button>

                  {isOpen && (
                    <div style={{ background:"#fff", border:"1.5px solid #e2e8f0", borderTop:"none", borderRadius:"0 0 14px 14px", overflow:"hidden" }}>
                      {section.exercises.map((ex, i) => {
                        const ck         = `${section.name}__${ex.name}`;
                        const done       = completed[ck];
                        const todayCardio = ex.isCardio ? cardioLogs[ex.cardioKey]?.[getDateKey()] : null;
                        const lastCardio  = ex.isCardio ? (() => { const h = getCardioHistory(ex.cardioKey).filter(([d])=>d!==getDateKey()); return h.length ? h[h.length-1][1] : null; })() : null;
                        const todayLog   = !ex.isCardio && !ex.isStretch ? getTodayLog(activeDay.id, section.name, ex.name) : null;
                        const lastLog    = !ex.isCardio && !ex.isStretch ? getLastLog(activeDay.id, section.name, ex.name) : null;
                        return (
                          <div key={ex.name} style={{ padding:"14px 18px", borderTop:i>0?"1px solid #f1f5f9":"none", background:done?"#f0fdf4":"#fff" }}>
                            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
                              <button onClick={()=>toggleComplete(ex.name, section.name)}
                                style={{ width:28, height:28, borderRadius:8, border:done?"none":"2px solid #cbd5e1", background:done?"#22c55e":"transparent", cursor:"pointer", display:"flex", alignItems:"center", justifyContent:"center", flexShrink:0 }}>
                                {done && <span style={{ color:"#fff", fontSize:14, fontWeight:900 }}>✓</span>}
                              </button>
                              <div style={{ flex:1, minWidth:0 }}>
                                <div style={{ fontSize:14, fontWeight:700, color:done?"#16a34a":"#0f172a", textDecoration:done?"line-through":"none" }}>{ex.name}</div>
                                <div style={{ fontSize:12, color:"#64748b", marginTop:2 }}>
                                  {ex.scheme}
                                  {lastCardio && <span style={{ color:"#94a3b8", marginLeft:8 }}>· Prev: {lastCardio.time}</span>}
                                  {lastLog    && <span style={{ color:"#94a3b8", marginLeft:8 }}>· Prev: {lastLog.weight?`${lastLog.weight}kg`:""}{lastLog.reps?` ×${lastLog.reps}`:""}</span>}
                                </div>
                              </div>
                              {ex.isCardio && (
                                <button onClick={()=>openCardioLog(ex.cardioKey, ex.name)}
                                  style={{ padding:"7px 12px", background:todayCardio?"#fee2e2":"#fff5f5", border:`1.5px solid ${todayCardio?"#fca5a5":"#fecaca"}`, borderRadius:9, fontSize:11, fontWeight:800, color:todayCardio?"#dc2626":"#e11d48", cursor:"pointer", whiteSpace:"nowrap", flexShrink:0 }}>
                                  {todayCardio?`⏱ ${todayCardio.time}`:"⏱ Time"}
                                </button>
                              )}
                              {!ex.isCardio && !ex.isStretch && (
                                <button onClick={()=>openLog(activeDay.id, section.name, ex.name)}
                                  style={{ padding:"7px 12px", background:todayLog?"#dcfce7":activeDay.light, border:`1.5px solid ${todayLog?"#86efac":activeDay.border}`, borderRadius:9, fontSize:11, fontWeight:800, color:todayLog?"#16a34a":activeDay.color, cursor:"pointer", whiteSpace:"nowrap", flexShrink:0 }}>
                                  {todayLog?"✓ Logged":"+ Log"}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, padding:"14px 16px 24px", background:"#f1f5f9", borderTop:"1px solid #e2e8f0" }}>
            <button onClick={finishSession} style={{ width:"100%", padding:"18px", background:activeDay.color, border:"none", borderRadius:14, fontSize:16, fontWeight:900, color:"#fff", cursor:"pointer" }}>
              Finish Session 🎯
            </button>
          </div>
        </div>
      )}

      {/* ══ CARDIO ══ */}
      {view === "cardio" && (
        <div>
          <div style={{ background:"#0f172a", padding:"52px 24px 28px" }}>
            <div style={{ fontSize:10, fontWeight:700, letterSpacing:3, color:"#fb7185", textTransform:"uppercase", marginBottom:6 }}>Cardio Tracker</div>
            <div style={{ fontSize:34, fontWeight:900, color:"#fff" }}>Run & Row</div>
            <div style={{ fontSize:13, color:"#64748b", marginTop:6 }}>Track your times and PBs</div>
          </div>
          <div style={{ padding:"20px 16px", display:"flex", flexDirection:"column", gap:20 }}>
            {CARDIO_EXERCISES.map(({ key, label, icon }) => {
              const hist     = getCardioHistory(key);
              const withSecs = hist.filter(([,e]) => e.secs);
              const best     = withSecs.length ? withSecs.reduce((b,[,e])=>(!b||e.secs<b.secs)?e:b, null) : null;
              const latest   = hist.length ? hist[hist.length-1][1] : null;
              const avg      = withSecs.length ? Math.round(withSecs.reduce((s,[,e])=>s+e.secs,0)/withSecs.length) : null;
              const miniData = withSecs.map(([date,e])=>({ date, secs:e.secs, time:e.time }));
              const mc       = cardioCoords(miniData);
              return (
                <div key={key} style={{ background:"#fff", borderRadius:18, overflow:"hidden", boxShadow:"0 2px 12px rgba(0,0,0,0.06)", border:"1.5px solid #fecdd3" }}>
                  <div style={{ background:"#e11d48", padding:"20px 22px 16px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                    <div><div style={{ fontSize:24, marginBottom:4 }}>{icon}</div><div style={{ fontSize:20, fontWeight:900, color:"#fff" }}>{label}</div></div>
                    <button onClick={()=>openCardioLog(key, label)} style={{ background:"rgba(255,255,255,0.2)", border:"none", color:"#fff", borderRadius:10, padding:"10px 18px", fontSize:13, fontWeight:800, cursor:"pointer" }}>+ Log Time</button>
                  </div>
                  <div style={{ padding:"16px 20px" }}>
                    <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:16 }}>
                      {[["Best",best?.time||"—","#e11d48"],["Latest",latest?.time||"—","#475569"],["Avg",avg?formatTime(avg):"—","#94a3b8"]].map(([l,v,c])=>(
                        <div key={l} style={{ textAlign:"center", background:"#f8fafc", borderRadius:10, padding:"10px 6px" }}>
                          <div style={{ fontSize:16, fontWeight:900, color:c }}>{v}</div>
                          <div style={{ fontSize:9, color:"#94a3b8", fontWeight:700, letterSpacing:1.5, textTransform:"uppercase", marginTop:2 }}>{l}</div>
                        </div>
                      ))}
                    </div>
                    {mc.length >= 2 && (
                      <div style={{ marginBottom:14 }}>
                        <svg width="100%" viewBox="0 0 300 68" style={{ display:"block" }}>
                          <polyline points={mc.map(c=>`${c.x},${c.y}`).join(" ")} fill="none" stroke="#e11d48" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                          {mc.map((c,i)=><circle key={i} cx={c.x} cy={c.y} r="4" fill="#e11d48" stroke="#fff" strokeWidth="2" />)}
                        </svg>
                        <div style={{ display:"flex", justifyContent:"space-between", fontSize:10, color:"#94a3b8" }}>
                          <span>{miniData[0]?.date}</span>
                          <span style={{ color:"#e11d48", fontWeight:700 }}>↑ lower = faster</span>
                          <span>{miniData[miniData.length-1]?.date}</span>
                        </div>
                      </div>
                    )}
                    {hist.length === 0 && <div style={{ textAlign:"center", color:"#94a3b8", fontSize:13, padding:"8px 0" }}>No entries yet</div>}
                    {hist.slice(-5).reverse().map(([date,entry],i)=>{
                      const isBest = best && entry.secs && entry.secs === best.secs;
                      return (
                        <div key={date} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 0", borderTop:i>0?"1px solid #f1f5f9":"none" }}>
                          <div style={{ fontSize:13, color:"#64748b" }}>{date}</div>
                          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
                            {entry.notes && <span style={{ fontSize:11, color:"#94a3b8", fontStyle:"italic" }}>{entry.notes}</span>}
                            <span style={{ fontSize:15, fontWeight:800, color:isBest?"#e11d48":"#0f172a" }}>{entry.time} {isBest?"🏆":""}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ══ PROGRESS ══ */}
      {view === "progress" && (
        <div>
          <div style={{ background:"#0f172a", padding:"52px 24px 28px" }}>
            <div style={{ fontSize:10, fontWeight:700, letterSpacing:3, color:"#a78bfa", textTransform:"uppercase", marginBottom:6 }}>Strength Progress</div>
            <div style={{ fontSize:34, fontWeight:900, color:"#fff" }}>Weight Tracker</div>
            <div style={{ fontSize:13, color:"#64748b", marginTop:6 }}>Select an exercise to see your curve</div>
          </div>
          <div style={{ padding:"16px 16px 0", display:"flex", flexWrap:"wrap", gap:8 }}>
            {ALL_EXERCISES.map(ex=>(
              <button key={ex} onClick={()=>setProgressEx(ex)}
                style={{ padding:"8px 14px", borderRadius:10, border:`1.5px solid ${progressEx===ex?"#7c3aed":"#e2e8f0"}`, background:progressEx===ex?"#7c3aed":"#fff", color:progressEx===ex?"#fff":"#475569", fontSize:12, fontWeight:700, cursor:"pointer" }}>
                {ex}
              </button>
            ))}
          </div>
          <div style={{ padding:"16px" }}>
            <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr", gap:10, marginBottom:16 }}>
              {[["Best",maxWeight?`${maxWeight}kg`:"—","#7c3aed"],["Logged",strengthHistory.length,"#475569"],["Gain",improvement?(improvement>0?`+${improvement}%`:`${improvement}%`):"—","#059669"]].map(([l,v,c])=>(
                <div key={l} style={{ background:"#fff", borderRadius:12, padding:"14px 10px", textAlign:"center", border:"1.5px solid #e2e8f0" }}>
                  <div style={{ fontSize:18, fontWeight:900, color:c }}>{v}</div>
                  <div style={{ fontSize:9, color:"#94a3b8", fontWeight:700, letterSpacing:1.5, textTransform:"uppercase", marginTop:3 }}>{l}</div>
                </div>
              ))}
            </div>
            <div style={{ background:"#fff", borderRadius:16, padding:"20px 16px", marginBottom:16, border:"1.5px solid #e2e8f0" }}>
              <div style={{ fontSize:14, fontWeight:800, color:"#0f172a", marginBottom:2 }}>{progressEx}</div>
              <div style={{ fontSize:11, color:"#94a3b8", marginBottom:14 }}>Weight over time (kg)</div>
              {sc.length >= 2 ? (
                <svg width="100%" viewBox="0 0 320 130" style={{ display:"block", overflow:"visible" }}>
                  <defs><linearGradient id="pg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#7c3aed" stopOpacity="0.2"/><stop offset="100%" stopColor="#7c3aed" stopOpacity="0"/></linearGradient></defs>
                  {[0,0.33,0.66,1].map(t=>{
                    const vals=strengthHistory.map(d=>d.weight),minV=Math.min(...vals),maxV=Math.max(...vals);
                    const val=minV+t*(maxV-minV),y=130-24-t*(130-48);
                    return <g key={t}><line x1={24} y1={y} x2={296} y2={y} stroke="#f1f5f9" strokeWidth="1"/><text x={20} y={y+4} fontSize="9" fill="#cbd5e1" textAnchor="end">{Math.round(val)}</text></g>;
                  })}
                  <polygon points={`${sc[0].x},${130-24} ${strPolyline} ${sc[sc.length-1].x},${130-24}`} fill="url(#pg)"/>
                  <polyline points={strPolyline} fill="none" stroke="#7c3aed" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"/>
                  {sc.map((c,i)=>(
                    <g key={i}><circle cx={c.x} cy={c.y} r={c.weight===maxWeight?6:4.5} fill="#7c3aed" stroke="#fff" strokeWidth="2"/><text x={c.x} y={130+12} fontSize="9" fill="#94a3b8" textAnchor="middle">{c.date?.slice(5)}</text></g>
                  ))}
                </svg>
              ) : (
                <div style={{ textAlign:"center", padding:"32px 0", color:"#94a3b8", fontSize:14 }}>
                  {strengthHistory.length===0?"No logs yet — start logging during a session":"Log 2+ sessions to see your chart"}
                </div>
              )}
            </div>
            {strengthHistory.length > 0 && (
              <div style={{ background:"#fff", borderRadius:16, overflow:"hidden", border:"1.5px solid #e2e8f0" }}>
                <div style={{ padding:"14px 18px", borderBottom:"1px solid #f1f5f9", fontSize:13, fontWeight:800, color:"#0f172a" }}>All Entries</div>
                {[...strengthHistory].reverse().map((entry,i)=>(
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"12px 18px", borderTop:i>0?"1px solid #f8fafc":"none" }}>
                    <div style={{ fontSize:12, color:"#64748b" }}>{entry.date}</div>
                    <div style={{ display:"flex", gap:10, alignItems:"center" }}>
                      {entry.notes && <span style={{ fontSize:11, color:"#94a3b8", fontStyle:"italic" }}>{entry.notes}</span>}
                      <span style={{ fontSize:14, fontWeight:800, color:entry.weight===maxWeight?"#7c3aed":"#0f172a" }}>{entry.weight}kg {entry.weight===maxWeight?"🏆":""}</span>
                      {entry.reps && <span style={{ fontSize:12, color:"#94a3b8" }}>×{entry.reps}</span>}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ══ HISTORY ══ */}
      {view === "history" && (
        <div>
          <div style={{ background:"#0f172a", padding:"52px 24px 28px" }}>
            <div style={{ fontSize:10, fontWeight:700, letterSpacing:3, color:"#67e8f9", textTransform:"uppercase", marginBottom:6 }}>Session Log</div>
            <div style={{ fontSize:34, fontWeight:900, color:"#fff" }}>History</div>
            <div style={{ fontSize:13, color:"#64748b", marginTop:6 }}>{sessionList.length} sessions completed</div>
          </div>

          <div style={{ padding:"16px 16px 0" }}>
            <div style={{ background:"#fff", borderRadius:16, border:"1.5px solid #e2e8f0", overflow:"hidden", marginBottom:16 }}>
              <div style={{ padding:"14px 18px", borderBottom:"1px solid #f1f5f9" }}>
                <div style={{ fontSize:13, fontWeight:800, color:"#0f172a" }}>💾 Data Backup</div>
                <div style={{ fontSize:12, color:"#64748b", marginTop:2 }}>Export after every few sessions to keep your data safe</div>
              </div>
              <div style={{ display:"flex" }}>
                <button onClick={exportData} style={{ flex:1, padding:"16px", background:"#0891b2", border:"none", borderRight:"1px solid rgba(255,255,255,0.15)", fontSize:13, fontWeight:800, cursor:"pointer", color:"#fff", display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
                  <span style={{ fontSize:20 }}>⬇️</span><span>Export</span>
                </button>
                <button onClick={()=>importRef.current?.click()} style={{ flex:1, padding:"16px", background:"#0e7490", border:"none", fontSize:13, fontWeight:800, cursor:"pointer", color:"#fff", display:"flex", flexDirection:"column", alignItems:"center", gap:4 }}>
                  <span style={{ fontSize:20 }}>⬆️</span><span>Import</span>
                </button>
              </div>
            </div>
          </div>

          <div style={{ padding:"0 16px 16px" }}>
            {sessionList.length===0 && <div style={{ textAlign:"center", padding:48, color:"#94a3b8", fontSize:15 }}>No sessions yet — get started!</div>}
            {sessionList.map((s,i)=>{
              const day = DAYS.find(d=>d.id===s.dayId);
              const p   = Math.round((s.completed/s.total)*100);
              return (
                <div key={i} style={{ background:"#fff", borderRadius:14, padding:"16px 20px", marginBottom:10, border:`1.5px solid ${day?.border||"#e2e8f0"}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <div>
                    <div style={{ fontSize:14, fontWeight:800, color:day?.color||"#0f172a" }}>{s.dayTitle}</div>
                    <div style={{ fontSize:12, color:"#64748b", marginTop:3 }}>{s.date} · {s.duration} min · {s.completed}/{s.total} done</div>
                  </div>
                  <div style={{ background:day?.light, borderRadius:10, padding:"8px 14px", textAlign:"center", minWidth:56 }}>
                    <div style={{ fontSize:18, fontWeight:900, color:day?.color }}>{p}%</div>
                    <div style={{ fontSize:9, color:day?.color, fontWeight:700, letterSpacing:1 }}>DONE</div>
                  </div>
                </div>
              );
            })}
            {sessionList.length>0 && (
              <button onClick={()=>{ if(window.confirm("Clear all history? Export a backup first if you want to keep it.")) { setSessions([]); setLogs({}); setCardioLogs({}); showToast("Cleared"); }}}
                style={{ width:"100%", marginTop:8, padding:"14px", background:"transparent", border:"1.5px solid #fca5a5", borderRadius:12, fontSize:13, fontWeight:700, color:"#ef4444", cursor:"pointer" }}>
                Clear All History
              </button>
            )}
          </div>
        </div>
      )}

      {/* ══ BOTTOM NAV ══ */}
      {view !== "day" && (
        <div style={{ position:"fixed", bottom:0, left:"50%", transform:"translateX(-50%)", width:"100%", maxWidth:480, background:"#fff", borderTop:"1px solid #e2e8f0", display:"flex", padding:"10px 0 20px", zIndex:20 }}>
          {NAV.map(({ id, icon, label, color }) => {
            const active = view === id;
            return (
              <button key={id} onClick={()=>setView(id)} style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", gap:2, background:"none", border:"none", cursor:"pointer", padding:"4px 0" }}>
                <span style={{ fontSize:20 }}>{icon}</span>
                <span style={{ fontSize:9, fontWeight:700, color:active?color:"#94a3b8", letterSpacing:1, textTransform:"uppercase" }}>{label}</span>
                {active && <div style={{ width:18, height:3, background:color, borderRadius:100, marginTop:1 }} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
