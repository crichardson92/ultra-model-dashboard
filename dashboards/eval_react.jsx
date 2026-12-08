import React, { useState } from "react";
import { Controls, useQuery } from "@malloyyo/dashboard";

// Key view, hand-built React layer: paired bars per climb band. Hovering a row
// rewrites the sentence under the chart (no pop-up box).
const GRAY = "#9ca3af";
const BLUE = "#1d4ed8";
const strip = (s) => String(s ?? "").replace(/^\d · /, "");

export default function Dashboard({ dashboard, givens }) {
  const { rows, loading, error } = useQuery({ query: "mae_by_climb_eval", givens });
  const [hover, setHover] = useState(null);
  if (error) return <p style={{ padding: 24 }}>Could not load: {String(error.message ?? error)}</p>;
  if (loading || !rows) return <p style={{ padding: 24 }}>Loading…</p>;

  const max = Math.max(...rows.map((r) => Math.max(r.a_mae, r.b_mae)), 1);
  const width = (v) => `${(v / max) * 100}%`;
  const bar = (v, color) => (
    <div style={{ display: "flex", alignItems: "center", gap: 6, height: 18 }}>
      <div style={{ width: width(v), height: 14, background: color, borderRadius: 2, minWidth: 2 }} />
      <span style={{ fontSize: 12, color: "var(--dash-muted)", whiteSpace: "nowrap" }}>{v.toFixed(1)} h</span>
    </div>
  );

  const sentence = hover
    ? `${strip(hover.climb_band)} courses (${hover.scored_count.toLocaleString()} runners, ${(hover.share_of_runners * 100).toFixed(0)}% of all): ` +
      `the regression misses by ${hover.b_mae.toFixed(1)} h vs. ${hover.a_mae.toFixed(1)} h for the baseline — ` +
      `${hover.mae_gain.toFixed(1)} h saved per runner (${(hover.pct_mae_reduction * 100).toFixed(0)}% better). ` +
      `It predicts ${Math.abs(hover.b_bias).toFixed(1)} h too ${hover.b_bias < 0 ? "fast" : "slow"} here, ` +
      `and ${(hover.b_pct_within_3h * 100).toFixed(0)}% of runners finish within ±3 h of its prediction.`
    : "Point at a course type for hours saved, bias and sample size.";

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <h1 style={{ fontSize: 22 }}>{dashboard.title}</h1>
      <p style={{ color: "var(--dash-muted)", fontSize: 14 }}>
        React version. <b style={{ color: GRAY }}>■ Baseline</b> vs. <b style={{ color: BLUE }}>■ Regression</b>: average prediction error,
        2017–2021 finishers, by total climb.
      </p>
      <Controls />
      <div style={{ marginTop: 16 }}>
        {rows.map((r) => (
          <div key={r.climb_band}
               onMouseEnter={() => setHover(r)} onMouseLeave={() => setHover(null)}
               style={{ display: "grid", gridTemplateColumns: "180px 1fr", alignItems: "center", gap: 12, padding: "8px 6px",
                        borderRadius: 6, cursor: "default",
                        background: hover?.climb_band === r.climb_band ? "var(--dash-chip-bg)" : "transparent" }}>
            <div>
              <div style={{ fontWeight: 600 }}>{strip(r.climb_band)}</div>
              <div style={{ fontSize: 12, color: "var(--dash-muted)" }}>n = {r.scored_count.toLocaleString()}</div>
            </div>
            <div>
              {bar(r.a_mae, GRAY)}
              {bar(r.b_mae, BLUE)}
            </div>
          </div>
        ))}
      </div>
      <p style={{ minHeight: 48, marginTop: 12, padding: "10px 12px", borderLeft: `3px solid ${BLUE}`,
                  background: "var(--dash-controls-bg)", fontSize: 14 }}>{sentence}</p>
    </div>
  );
}
