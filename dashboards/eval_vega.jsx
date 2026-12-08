import React from "react";
import { Controls, VegaChart } from "@malloyyo/dashboard";

// Key view, Vega-Lite layer: grouped bars (Model A gray, Model B blue) per climb band.
// Tooltip answers "what next?": hours saved, % better, share of runners, n, bias.
const spec = {
  transform: [
    { fold: ["a_mae", "b_mae"], as: ["model_key", "mae"] },
    { calculate: "datum.model_key === 'a_mae' ? 'A · Baseline (one average)' : 'B · Regression'", as: "model" },
    { calculate: "replace(datum.climb_band, /^\\d · /, '')", as: "climb" },
  ],
  mark: { type: "bar", cornerRadiusEnd: 2 },
  encoding: {
    y: { field: "climb", type: "nominal", sort: null, title: null },
    yOffset: { field: "model", sort: ["A · Baseline (one average)", "B · Regression"] },
    x: { field: "mae", type: "quantitative", title: "Average prediction error (hours, lower is better)", scale: { zero: true } },
    color: {
      field: "model", type: "nominal", title: null,
      scale: { domain: ["A · Baseline (one average)", "B · Regression"], range: ["#9ca3af", "#1d4ed8"] },
      legend: { orient: "top" },
    },
    tooltip: [
      { field: "climb", title: "Courses" },
      { field: "model", title: "This bar" },
      { field: "mae", title: "Avg error (h)", format: ".2f" },
      { field: "mae_gain", title: "Hours B saves per runner", format: "+.2f" },
      { field: "pct_mae_reduction", title: "B better by", format: ".0%" },
      { field: "b_vs_overall", title: "B error vs. B overall (h)", format: "+.2f" },
      { field: "b_bias", title: "B bias (h, − = too fast)", format: "+.1f" },
      { field: "scored_count", title: "Runners scored (n)", format: "," },
      { field: "share_of_runners", title: "Share of all runners", format: ".0%" },
    ],
  },
  height: { step: 26 },
  width: "container",
};

export default function Dashboard({ dashboard, givens }) {
  return (
    <div style={{ maxWidth: 900, margin: "0 auto", padding: 24 }}>
      <h1 style={{ fontSize: 22 }}>{dashboard.title}</h1>
      <p style={{ color: "var(--dash-muted)", fontSize: 14 }}>
        Vega-Lite version. Average prediction error of the baseline (gray) and the regression (blue), 2017–2021 finishers, by total climb.
        Point at a bar for hours saved, bias and sample size.
      </p>
      <Controls />
      <VegaChart spec={spec} query="mae_by_climb_eval" givens={givens} />
    </div>
  );
}
