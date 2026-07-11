/**
 * Pathora — TracePanel.jsx
 * ========================
 * Dev-tools overlay that shows a waterfall of every API call made to the backend,
 * with nested service spans, timing bars, and click-to-inspect input/output.
 *
 * Usage — add once at the bottom of App.jsx:
 *   import TracePanel from "./components/DevTools/TracePanel";
 *   ...
 *   {import.meta.env.DEV && <TracePanel apiBase="http://localhost:7000" />}
 *
 * It auto-refreshes every 3 seconds and only renders in development mode.
 */

import { useState, useEffect, useCallback, useRef } from "react";

// ── Color map (matches tracing.py colors) ────────────────────────────────────
const COLORS = {
  blue:   "#378ADD",
  purple: "#7F77DD",
  teal:   "#1D9E75",
  green:  "#639922",
  amber:  "#EF9F27",
  coral:  "#D85A30",
  pink:   "#D4537E",
  gray:   "#888780",
};

// ── Sub-components ────────────────────────────────────────────────────────────
function StatusBadge({ status }) {
  const isWarn = status === "MISS";
  const isErr  = (typeof status === "number" && status >= 400) || status === "ERR";
  return (
    <span style={{
      fontSize: 11, padding: "1px 6px", borderRadius: 3, fontWeight: 600,
      background: isErr ? "#fee2e2" : isWarn ? "#fef9c3" : "#dcfce7",
      color:      isErr ? "#b91c1c" : isWarn ? "#92400e" : "#166534",
    }}>
      {status}
    </span>
  );
}

function SpanRow({ span, depth, totalMs, selected, onSelect }) {
  const [hovered, setHovered] = useState(false);
  const color  = COLORS[span.c] || COLORS.gray;
  const left   = `${((span.s / totalMs) * 100).toFixed(1)}%`;
  const width  = `${Math.max((span.d / totalMs) * 100, 0.5).toFixed(1)}%`;
  const bg     = selected ? "#f0f9ff" : hovered ? "#f8fafc" : "transparent";

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`Inspect ${span.service}, ${span.d}ms`}
      onClick={onSelect}
      onKeyDown={e => e.key === "Enter" && onSelect()}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "grid",
        gridTemplateColumns: "210px 1fr 52px",
        gap: 8,
        alignItems: "center",
        padding: "5px 4px",
        borderBottom: "0.5px solid #e2e8f0",
        cursor: "pointer",
        borderRadius: 4,
        background: bg,
        transition: "background 0.1s",
      }}
    >
      {/* Service name */}
      <div style={{ display: "flex", alignItems: "center", gap: 6, paddingLeft: 4 + depth * 14, overflow: "hidden", minWidth: 0 }}>
        <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0 }} />
        <span style={{ fontSize: 13, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", color: "#1e293b" }}>
          {span.service}
        </span>
        <StatusBadge status={span.st} />
      </div>

      {/* Timing bar */}
      <div style={{ position: "relative", height: 8, background: "#f1f5f9", borderRadius: 4 }}>
        <div style={{ position: "absolute", left, width, height: "100%", background: color, borderRadius: 4, minWidth: 3 }} />
      </div>

      {/* Duration */}
      <span style={{ fontSize: 11, color: "#64748b", textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
        {span.d}ms
      </span>
    </div>
  );
}

function JsonView({ data }) {
  const text = JSON.stringify(data, null, 2);
  // Minimal syntax highlighting via regex
  const html = text
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"([^"]+)":/g, '<span style="color:#3b82f6">"$1"</span>:')
    .replace(/: "([^"]*)"/g, ': <span style="color:#16a34a">"$1"</span>')
    .replace(/: (\d+\.?\d*)/g, ': <span style="color:#d97706">$1</span>')
    .replace(/: (true|false|null)/g, ': <span style="color:#dc2626">$1</span>');

  return (
    <pre
      style={{ margin: 0, fontFamily: "monospace", fontSize: 11.5, lineHeight: 1.65, overflowX: "auto", whiteSpace: "pre" }}
      dangerouslySetInnerHTML={{ __html: html }}
    />
  );
}

function Inspector({ span }) {
  if (!span) {
    return (
      <div style={{ padding: "28px 16px", textAlign: "center", color: "#94a3b8", fontSize: 13 }}>
        Click any service row to inspect its input &amp; output
      </div>
    );
  }

  const color = COLORS[span.c] || COLORS.gray;

  return (
    <div>
      {/* Header */}
      <div style={{ padding: "10px 14px", borderBottom: "0.5px solid #e2e8f0", display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
        <span style={{ width: 10, height: 10, borderRadius: "50%", background: color, display: "inline-block", flexShrink: 0 }} />
        <span style={{ fontWeight: 600, fontSize: 14, color: "#0f172a" }}>{span.service}</span>
        <StatusBadge status={span.st} />
        <span style={{ fontSize: 12, color: "#64748b" }}>⏱ {span.d}ms</span>
        <span style={{ fontSize: 12, color: "#64748b" }}>start +{span.s}ms</span>
      </div>

      {/* Input / Output side by side */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", minHeight: 80 }}>
        <div style={{ padding: "12px 14px", borderRight: "0.5px solid #e2e8f0" }}>
          <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 8, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            input
          </div>
          <JsonView data={span.in} />
        </div>
        <div style={{ padding: "12px 14px" }}>
          <div style={{ fontSize: 11, color: "#94a3b8", marginBottom: 8, fontWeight: 600, textTransform: "uppercase", letterSpacing: "0.05em" }}>
            output
          </div>
          <JsonView data={span.out} />
        </div>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function TracePanel({ apiBase = "http://localhost:7000" }) {
  const [open, setOpen]               = useState(false);
  const [traces, setTraces]           = useState([]);
  const [activeTrace, setActiveTrace] = useState(null);
  const [activeSpan, setActiveSpan]   = useState(null);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [loading, setLoading]         = useState(false);
  const intervalRef = useRef(null);

  const fetchTraces = useCallback(async () => {
    try {
      setLoading(true);
      const res  = await fetch(`${apiBase}/api/traces`);
      const data = await res.json();
      setTraces(data);
      // Auto-select newest if nothing is selected
      if (data.length > 0 && !activeTrace) {
        setActiveTrace(data[0]);
      }
    } catch (e) {
      console.warn("[TracePanel] Could not fetch traces:", e.message);
    } finally {
      setLoading(false);
    }
  }, [apiBase, activeTrace]);

  useEffect(() => {
    if (!open) return;
    function poll() {
      fetchTraces();
    }
    poll();
    if (autoRefresh) {
      intervalRef.current = setInterval(poll, 3000);
    }
    return () => clearInterval(intervalRef.current);
  }, [open, autoRefresh, fetchTraces]);

  const clearTraces = async () => {
    await fetch(`${apiBase}/api/traces`, { method: "DELETE" });
    setTraces([]);
    setActiveTrace(null);
    setActiveSpan(null);
  };

  // Calculate span nesting depth
  const getDepth = useCallback((span) => {
    if (!activeTrace) return 0;
    let d = 0, s = span;
    while (s.parent) {
      const next = activeTrace.spans.find(x => x.id === s.parent);
      if (!next) break;
      s = next; d++;
    }
    return d;
  }, [activeTrace]);

  const sortedSpans = activeTrace
    ? [...activeTrace.spans].sort((a, b) => a.s - b.s)
    : [];

  const rulerMarks = activeTrace
    ? [0, 25, 50, 75, 100].map(p => ({ p, ms: Math.round(activeTrace.ms * p / 100) }))
    : [];

  // ── Collapsed toggle button ─────────────────────────────────────────────
  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        title="Open API Trace Panel"
        style={{
          position: "fixed", bottom: 20, right: 20, zIndex: 9999,
          background: "#0f172a", color: "#f8fafc",
          border: "none", borderRadius: 8,
          padding: "8px 14px", fontSize: 13, cursor: "pointer",
          display: "flex", alignItems: "center", gap: 7,
          boxShadow: "0 4px 12px rgba(0,0,0,0.3)",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <span style={{ fontSize: 15 }}>⚡</span>
        Traces
        {traces.length > 0 && (
          <span style={{ background: "#3b82f6", borderRadius: "50%", width: 18, height: 18, display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700 }}>
            {traces.length}
          </span>
        )}
      </button>
    );
  }

  // ── Expanded panel ──────────────────────────────────────────────────────
  return (
    <div
      role="complementary"
      aria-label="API Trace Panel"
      style={{
        position: "fixed", bottom: 0, left: 0, right: 0, height: 440,
        background: "#ffffff", borderTop: "1px solid #e2e8f0",
        zIndex: 9999, display: "flex", flexDirection: "column",
        fontFamily: "system-ui, -apple-system, sans-serif",
        boxShadow: "0 -4px 20px rgba(0,0,0,0.08)",
      }}
    >
      {/* ── Toolbar ──────────────────────────────────────────────────────── */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8, padding: "6px 10px",
        borderBottom: "0.5px solid #e2e8f0", flexShrink: 0, background: "#f8fafc",
      }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: "#475569", whiteSpace: "nowrap" }}>
          ⚡ API Traces
        </span>

        {/* Trace selector */}
        <select
          value={activeTrace?.id || ""}
          onChange={e => {
            const t = traces.find(x => x.id === e.target.value);
            setActiveTrace(t || null);
            setActiveSpan(null);
          }}
          style={{ flex: 1, fontSize: 12, minWidth: 0 }}
        >
          {traces.length === 0 && <option>No traces yet — make an API call</option>}
          {traces.map(t => (
            <option key={t.id} value={t.id}>
              {t.name}  ({t.ms}ms)  [{t.id}]
            </option>
          ))}
        </select>

        {/* Auto-refresh toggle */}
        <label style={{ fontSize: 12, display: "flex", alignItems: "center", gap: 4, whiteSpace: "nowrap", cursor: "pointer", color: "#475569" }}>
          <input type="checkbox" checked={autoRefresh} onChange={e => setAutoRefresh(e.target.checked)} />
          auto
        </label>

        <button onClick={fetchTraces} title="Refresh" style={{ fontSize: 13, padding: "2px 8px" }}>
          {loading ? "…" : "↻"}
        </button>

        <button onClick={clearTraces} title="Clear all traces" style={{ fontSize: 12, padding: "2px 8px", color: "#dc2626" }}>
          Clear
        </button>

        <button onClick={() => setOpen(false)} title="Close" style={{ fontSize: 16, padding: "2px 6px", fontWeight: 300 }}>
          ✕
        </button>
      </div>

      {/* ── Scrollable body ──────────────────────────────────────────────── */}
      <div style={{ flex: 1, overflowY: "auto", padding: "8px 12px" }}>
        {activeTrace ? (
          <>
            {/* Ruler */}
            <div style={{ display: "grid", gridTemplateColumns: "210px 1fr 52px", gap: 8, marginBottom: 4, alignItems: "end" }}>
              <span style={{ fontSize: 11, color: "#94a3b8", paddingLeft: 4 }}>Service</span>
              <div style={{ position: "relative", height: 16 }}>
                {rulerMarks.map(({ p, ms }, i) => (
                  <span key={p} style={{
                    position: "absolute", left: `${p}%`,
                    transform: i === 0 ? "none" : i === 4 ? "translateX(-100%)" : "translateX(-50%)",
                    fontSize: 11, color: "#94a3b8",
                  }}>
                    {ms}ms
                  </span>
                ))}
              </div>
              <span style={{ fontSize: 11, color: "#94a3b8", textAlign: "right" }}>time</span>
            </div>

            {/* Waterfall rows */}
            {sortedSpans.map(span => (
              <SpanRow
                key={span.id}
                span={span}
                depth={getDepth(span)}
                totalMs={activeTrace.ms}
                selected={activeSpan?.id === span.id}
                onSelect={() => setActiveSpan(span)}
              />
            ))}

            {/* Inspector */}
            <div style={{ marginTop: 12, border: "0.5px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
              <Inspector span={activeSpan} />
            </div>
          </>
        ) : (
          <div style={{ padding: "40px 16px", textAlign: "center", color: "#94a3b8", fontSize: 13 }}>
            Make any API call and it will appear here automatically.
          </div>
        )}
      </div>
    </div>
  );
}
