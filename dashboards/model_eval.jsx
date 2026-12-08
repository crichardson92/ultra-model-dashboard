import React from "react";
import { Controls, VegaChart, useQuery } from "@malloyyo/dashboard";

// Colors: Model A (baseline) = neutral gray, Model B (regression) = one blue accent.
const GRAY = "#9ca3af";
const BLUE = "#1d4ed8";
const BAD = "#b91c1c";

const strip = (s) => String(s ?? "").replace(/^\d · /, "");
const h = (x, d = 1) => (x == null ? "–" : `${x.toFixed(d)} h`);
const pct = (x, d = 0) => (x == null ? "–" : `${(x * 100).toFixed(d)}%`);
const signed = (x, d = 1, unit = " h") => (x == null ? "–" : `${x >= 0 ? "+" : "−"}${Math.abs(x).toFixed(d)}${unit}`);
const n = (x) => (x == null ? "–" : x.toLocaleString());

const card = {
  flex: "1 1 200px",
  border: "1px solid var(--dash-border)",
  borderRadius: "var(--dash-radius, 8px)",
  background: "var(--dash-panel-bg)",
  padding: "14px 16px",
};
const label = { fontSize: 13, color: "var(--dash-muted)", marginBottom: 6 };
const big = { fontSize: 28, fontWeight: 700, color: BLUE, lineHeight: 1.1 };
const sub = { fontSize: 13, color: "var(--dash-muted)", marginTop: 6 };

function Kpi({ title, b, a, delta, good, note }) {
  return (
    <div style={card}>
      <div style={label}>{title}</div>
      <div style={big}>{b}</div>
      <div style={sub}>
        Baseline: {a} ·{" "}
        <span style={{ color: good ? BLUE : BAD, fontWeight: 600 }}>{delta}</span>
      </div>
      <div style={{ ...sub, marginTop: 2 }}>{note}</div>
    </div>
  );
}

// MAE by climb: Model A vs Model B side by side; tooltip adds gain, n, bias, hit rate.
const maeByClimbSpec = {
  transform: [
    { fold: ["a_mae", "b_mae"], as: ["model_key", "mae"] },
    { calculate: "datum.model_key === 'a_mae' ? 'A · Baseline' : 'B · Regression'", as: "model" },
    { calculate: "replace(datum.climb_band, /^\\d · /, '')", as: "climb" },
  ],
  mark: { type: "bar", cornerRadiusEnd: 2 },
  encoding: {
    y: { field: "climb", type: "nominal", sort: null, title: null },
    yOffset: { field: "model", sort: ["A · Baseline", "B · Regression"] },
    x: { field: "mae", type: "quantitative", title: "Average error (hours, lower is better)", scale: { zero: true } },
    color: {
      field: "model", type: "nominal", title: null,
      scale: { domain: ["A · Baseline", "B · Regression"], range: [GRAY, BLUE] },
      legend: { orient: "top" },
    },
    tooltip: [
      { field: "climb", title: "Courses" },
      { field: "model", title: "Model" },
      { field: "mae", title: "Avg error (h)", format: ".2f" },
      { field: "mae_gain", title: "Hours saved by B", format: "+.2f" },
      { field: "b_pct_within_3h", title: "B within ±3 h", format: ".0%" },
      { field: "b_bias", title: "B bias (h, − = too fast)", format: "+.1f" },
      { field: "scored_count", title: "Runners (n)", format: "," },
    ],
  },
  height: { step: 22 },
  width: "container",
};

// Bias by age: diverging bars around zero. Negative = predicted too fast.
const biasSpec = {
  transform: [{ calculate: "replace(datum.age_group, /^\\d · /, '')", as: "age" }],
  layer: [
    {
      mark: { type: "bar" },
      encoding: {
        y: { field: "age", type: "nominal", sort: null, title: null },
        x: { field: "b_bias", type: "quantitative", title: "Model B bias (hours; − = predicts too fast)" },
        color: { condition: { test: "datum.b_bias < -3", value: BAD }, value: BLUE },
        tooltip: [
          { field: "age", title: "Age group" },
          { field: "b_bias", title: "Model B bias (h)", format: "+.2f" },
          { field: "a_bias", title: "Baseline bias (h)", format: "+.2f" },
          { field: "b_mae", title: "Model B avg error (h)", format: ".2f" },
          { field: "scored_count", title: "Runners (n)", format: "," },
        ],
      },
    },
    { mark: { type: "rule", color: "#6b7280" }, encoding: { x: { datum: 0 } } },
  ],
  height: { step: 24 },
  width: "container",
};

const trendSpec = {
  transform: [
    { fold: ["a_mae", "b_mae"], as: ["model_key", "mae"] },
    { calculate: "datum.model_key === 'a_mae' ? 'A · Baseline' : 'B · Regression'", as: "model" },
  ],
  mark: { type: "line", point: true },
  encoding: {
    x: { field: "race_year", type: "ordinal", title: null },
    y: { field: "mae", type: "quantitative", title: "Avg error (h)", scale: { zero: true } },
    color: { field: "model", scale: { domain: ["A · Baseline", "B · Regression"], range: [GRAY, BLUE] }, legend: null },
    tooltip: [
      { field: "race_year", title: "Year" },
      { field: "model", title: "Model" },
      { field: "mae", title: "Avg error (h)", format: ".2f" },
      { field: "mae_gain", title: "Hours saved by B", format: "+.2f" },
      { field: "scored_count", title: "Runners (n)", format: "," },
    ],
  },
  height: 180,
  width: "container",
};

const section = { ...card, flex: "1 1 420px", padding: "16px 18px" };
const h2 = { fontSize: 17, margin: "0 0 4px" };
const caption = { fontSize: 13, color: "var(--dash-muted)", margin: "0 0 10px" };

export default function Dashboard({ dashboard, givens }) {
  const { rows, loading } = useQuery({ query: "scorecard", givens });
  const climb = useQuery({ query: "mae_by_climb_eval", givens });
  const s = rows?.[0];
  const age = useQuery({ query: "bias_by_age_eval", givens });
  let fastest = null;
  for (const r of age.rows ?? []) if (!fastest || r.b_bias < fastest.b_bias) fastest = r;

  let worst = null;
  let best = null;
  for (const r of climb.rows ?? []) {
    if (!worst || r.b_mae > worst.b_mae) worst = r;
    if (!best || r.pct_mae_reduction > best.pct_mae_reduction) best = r;
  }
  const bWinsAll = (climb.rows ?? []).length > 0 && climb.rows.every((r) => r.mae_gain > 0);

  const headline = s
    ? `The regression cuts finish-time error by ${pct(s.pct_mae_reduction)} (${h(s.a_mae, 1)} → ${h(s.b_mae, 1)}) and raises on-target predictions from ${pct(s.a_pct_within_3h)} to ${pct(s.b_pct_within_3h)}`
    : "Loading…";

  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: 24 }}>
      <div style={{ fontSize: 13, color: "var(--dash-muted)" }}>{dashboard.title}</div>
      <h1 style={{ fontSize: 24, margin: "4px 0 6px" }}>{headline}</h1>
      <p style={{ ...caption, fontSize: 14 }}>
        For race directors planning finish-line staffing and cutoffs: compare <b style={{ color: GRAY }}>Model A</b>, one
        average for everyone ({s ? h(s.actual_hours + s.a_bias, 1) : "34.5 h"}), with <b style={{ color: BLUE }}>Model B</b>, a regression on
        distance, climb, age, gender and aid stations. Fitted on 2012–2016; scored on {s ? n(s.scored_count) : "…"} finishers from
        2017–2021.
      </p>

      <Controls />

      {loading || !s ? (
        <p>Loading…</p>
      ) : (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, margin: "16px 0" }}>
          <Kpi title="Average miss, in hours (MAE)" b={h(s.b_mae, 2)} a={h(s.a_mae, 2)}
               delta={`${signed(-s.mae_gain, 2)} per runner`} good={s.mae_gain > 0} note={`n = ${n(s.scored_count)} finishers`} />
          <Kpi title="Runners within ±3 hours of the prediction" b={pct(s.b_pct_within_3h)} a={pct(s.a_pct_within_3h)}
               delta={`${signed((s.b_pct_within_3h - s.a_pct_within_3h) * 100, 0, " pts")}`}
               good={s.b_pct_within_3h > s.a_pct_within_3h} note="share of runners a volunteer shift would cover" />
          <Kpi title="Runs early or late? (bias)" b={signed(s.b_bias, 1)} a={signed(s.a_bias, 1)}
               delta={s.b_bias < 0 ? `B predicts ${Math.abs(s.b_bias).toFixed(1)} h too fast` : `B predicts ${s.b_bias.toFixed(1)} h too slow`} good={Math.abs(s.b_bias) <= Math.abs(s.a_bias)}
               note={`avg actual time ${h(s.actual_hours, 1)}`} />
          <Kpi title="How much of the finish-time spread it explains (R², 0–1)" b={s.b_r_squared.toFixed(2)} a={s.a_r_squared.toFixed(2)}
               delta={`${signed(s.b_r_squared - s.a_r_squared, 2, "")}`} good={s.b_r_squared > s.a_r_squared}
               note={`RMSE ${h(s.b_rmse, 1)} vs ${h(s.a_rmse, 1)}`} />
        </div>
      )}

      {s && climb.rows && (
        <div style={{ margin: "0 0 16px", padding: "10px 14px", borderLeft: `4px solid ${BAD}`, background: "var(--dash-controls-bg)", fontSize: 14 }}>
          <b>Before you schedule volunteers:</b> Model B predicts runners{" "}
          <b>{Math.abs(s.b_bias).toFixed(1)} h too {s.b_bias < 0 ? "fast" : "slow"}</b> on average
          {(() => {
            const flat = climb.rows.find((r) => /Flat/.test(r.climb_band));
            return flat ? <> and <b>{Math.abs(flat.b_bias).toFixed(1)} h too {flat.b_bias < 0 ? "fast" : "slow"} on flat courses</b></> : null;
          })()}
          . Push finish-line shifts later by that much.
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        <div style={section}>
          <h2 style={h2}>
            {worst ? `${bWinsAll ? "B wins on every course type" : "B does not win everywhere"}, but still misses ${worst.b_mae.toFixed(1)} h on ${strip(worst.climb_band)} courses` : "Error by course type"}
          </h2>
          <p style={caption}>Average error by total climb. Point at a bar for hours saved, bias and n. Model B is built for 150 km+ races;
            under 150 km it extrapolates (try the Distance filter).</p>
          <VegaChart spec={maeByClimbSpec} query="mae_by_climb_eval" givens={givens} />
        </div>
        <div style={section}>
          <h2 style={h2}>{fastest ? `The regression is furthest off for ${strip(fastest.age_group)} runners: ${Math.abs(fastest.b_bias).toFixed(1)} h too ${fastest.b_bias < 0 ? "fast" : "slow"}` : "Bias by age group"}</h2>
          <p style={caption}>Model B bias by age group (red = more than 3 h too fast). Pad cutoffs for these groups.</p>
          <VegaChart spec={biasSpec} query="bias_by_age_eval" givens={givens} />
          <h2 style={{ ...h2, marginTop: 18 }}>Error by race year: is the gap stable?</h2>
          <VegaChart spec={trendSpec} query="mae_by_year_eval" givens={givens} />
        </div>
      </div>

      <p style={{ ...caption, marginTop: 16 }}>
        Definitions (from the semantic model): error = predicted − actual hours · MAE = average |error| · within ±3 h = share of
        runners with |error| ≤ 3 · R² = 1 − SSE ÷ SST · only 2017–2021 finishers with both predictions are scored. Source: ITRA via
        TidyTuesday (2021-10-26).
      </p>
    </div>
  );
}
