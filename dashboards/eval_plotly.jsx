import React, { useEffect, useRef } from "react";
import Plotly from "plotly.js-dist-min";
import { Controls, useQuery } from "@malloyyo/dashboard";

// Key view, Plotly layer: grouped horizontal bars with a rich hovertemplate.
const strip = (s) => String(s ?? "").replace(/^\d · /, "");

export default function Dashboard({ dashboard, givens }) {
  const { rows } = useQuery({ query: "mae_by_climb_eval", givens });
  const ref = useRef(null);

  useEffect(() => {
    if (!rows || !ref.current) return;
    const y = rows.map((r) => strip(r.climb_band));
    const custom = rows.map((r) => [r.scored_count, r.mae_gain, r.pct_mae_reduction, r.b_bias, r.share_of_runners]);
    const trace = (name, key, color) => ({
      type: "bar", orientation: "h", name, y, x: rows.map((r) => r[key]),
      marker: { color }, customdata: custom,
      hovertemplate:
        `<b>%{y}</b> · ${name}<br>Avg error: %{x:.2f} h<br>` +
        "Regression saves %{customdata[1]:+.2f} h per runner (%{customdata[2]:.0%} better)<br>" +
        "Regression bias: %{customdata[3]:+.1f} h (− = too fast)<br>" +
        "n = %{customdata[0]:,} runners (%{customdata[4]:.0%} of all)<extra></extra>",
    });
    Plotly.react(
      ref.current,
      [trace("A · Baseline (one average)", "a_mae", "#9ca3af"), trace("B · Regression", "b_mae", "#1d4ed8")],
      {
        barmode: "group",
        xaxis: { title: { text: "Average prediction error (hours, lower is better)" }, rangemode: "tozero", gridcolor: "#e5e7eb" },
        yaxis: { autorange: "reversed", ticksuffix: "  " },
        legend: { orientation: "h", y: 1.12 },
        margin: { l: 175, r: 20, t: 30, b: 50 },
        paper_bgcolor: "rgba(0,0,0,0)", plot_bgcolor: "rgba(0,0,0,0)",
        font: { family: "system-ui, sans-serif", size: 13 },
      },
      { displaylogo: false, responsive: true }
    );
  }, [rows]);

  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <h1 style={{ fontSize: 22 }}>{dashboard.title}</h1>
      <p style={{ color: "var(--dash-muted)", fontSize: 14 }}>
        Plotly version. Same query as the Vega-Lite and React versions. Drag to zoom, double-click to reset, point at a bar for details.
      </p>
      <Controls />
      <div ref={ref} style={{ height: 420 }} />
    </div>
  );
}
