# Decision Brief & Reflection

**Live dashboard:** https://YOUR-USERNAME.github.io/ultra-model-dashboard/model_eval.html
**Repository:** https://github.com/YOUR-USERNAME/ultra-model-dashboard

> **Before you submit:** replace every `[FILL IN …]` with your own notes. Part 2 has to describe what *you* saw and did: the AI test and the feedback sessions.

---

## Part 1: Executive Decision Brief

### Business context & analytical models compared

This dashboard helps **ultramarathon race directors** decide **how to predict runners' finishing times** (to schedule finish-line volunteers, medical staff and cutoffs). It compares **Model A, a baseline,** with **Model B, a regression,** using **MAE, % within ±3 hours, bias and R²**.

- **Model A:** everyone finishes in 34.5 h, the 2012–2016 average.
- **Model B:** a linear regression fitted on 2012–2016 finishers. It predicts hours from distance (+0.36 h/km), climb (+2.3 h per km climbed), age (+0.14 h/year), gender and aid stations.
- Both are scored only on **2017–2021 finishers (n = 59,158)**, years neither model saw.

### Performance metrics chosen & why

All are defined once in `ultra.malloy` (`a_*`/`b_*` measures over `is_scored` rows):

- **MAE**: average |predicted − actual| hours, the unit a director plans in.
- **% within ±3 h**: the share of runners arriving inside a 3-hour shift centred on the prediction. This is the operational target.
- **Bias**: average predicted − actual. Will the crew be early or late?
- **R²/RMSE**: supporting metrics; RMSE punishes big misses.

I **rejected bias alone** ("average predicted vs. average actual"). The baseline's bias looks nearly perfect (+0.7 h) because errors cancel out, yet its R² is 0.00: it tells you nothing about any one runner.

### Model evaluation results

- **Overall:** B cuts MAE **28% (8.24 h → 5.94 h)**. Predictions within ±3 h rise **from 19% to 36%**, and R² rises from 0.00 to 0.36.
- **Best segment:** Hilly courses (2–5 km of climb), where MAE falls 43% (8.37 h → 4.79 h, n = 14,775). On 150 km+ races, B is 30% better (R² 0.42).
- **Struggles:**
  - B predicts **too fast**: −2.1 h overall, −9.2 h on Flat courses (Javelina Jundred and Rocky Raccoon run 6–7 h slower than predicted) and −4.1 h for runners under 30.
  - It gains only 14% on Mountain courses.
  - **Under 150 km it is worse than the baseline** (22.5 h vs. 21.7 h) because it extrapolates; it even predicted negative times for 1,027 runners.

### Strategic business recommendation

**Plan finish-line staffing for 150 km+ races with Model B plus a +2-hour correction. Never use it under 150 km.**

- **Expected impact:** about 17 more of every 100 finishers arrive inside their planned 3-hour window (36% vs. 19%).
- **Trade-offs:** B is less transparent than one number, needs each runner's age and gender, and needs a bigger correction (about +5 h) on flat courses.
- **Monitor:** `b_mae` and `b_bias` by climb band each season. Refit on the latest two seasons if |bias| goes above 3 h or ±3 h coverage drops below 30%.

---

## Part 2: Technical & Design Reflection

### Before and after the semantic model

`model_before.malloy` had finish-rate and time measures, but nothing to stop an AI from inventing its own definitions. The improved `ultra.malloy` adds the following:

- **Access modifiers:** `include { public: * internal: rank, time_in_seconds, pred_a_hours, pred_b_hours, age, gender, participation, split, race_year_id }`. Raw columns that are easy to misuse (age 0 means "unknown"; `rank` is blank for a DNF) are off the menu. For example, `run: ultra -> { group_by: rank }` now fails with *'rank' is internal*.
- **12 model-performance measures** (MAE, RMSE, bias, ±3 h hit rate and R² for each model, plus `mae_gain` and `pct_mae_reduction`), and `scored_count` for n. Each one is restricted to `is_scored`, and each has a `#"` with its exact formula.
- **Six `#(agent)` rules:**
  - the grain
  - what a DNF is, and that finish rates are trustworthy only from 2017
  - always use the `a_*`/`b_*` measures, and never score on the training years
  - the sign of the error
  - always report n, and filter to `is_model_scope` (150 km+) when judging Model B

**AI test.** [FILL IN: In your project folder, ask your AI assistant three plain-English questions *without* naming the measures, first with `model_before.malloy` and then with the improved model. Suggested questions:]

1. "Which model predicts finishing time more accurately?" Expected with the new model: `a_mae` vs. `b_mae`.
2. "How often is the regression within three hours?" Expected: `b_pct_within_3h`.
3. "What's the average finishing time for women?" Expected: `avg_finish_hours` grouped by `gender_label`, not an average that includes DNFs or the raw `gender` code.

[FILL IN: For one question, describe what the AI did before (e.g., computed its own error over all years, including the training years) versus after (used `b_mae` with n).]

### Vega-Lite vs. React vs. Plotly

All three use the identical `mae_by_climb_eval` query and the same four filters.

| | Vega-Lite (`eval_vega`) | React (`eval_react`) | Plotly (`eval_plotly`) |
|---|---|---|---|
| How long did it take to get right? | [FILL IN] | [FILL IN] | [FILL IN] |
| How does it look? | Clean grouped bars. The `fold` transform turns the two MAE columns into gray/blue pairs. | Most control: n under each label and values printed on the bars, but no axis. | Polished, with a built-in legend; the long labels needed a wider margin. |
| How good is the mouse-over? | Best detail: hours saved, % better, bias, n and share of runners in one box. | A full sentence under the chart. Easiest to read, but it only says one thing at a time. | Rich hover text, plus zoom and pan, which aren't very useful for 4 bars. |
| What would make you choose it? | Most charts: fast to write, and it lives inside malloyyo. | KPI cards and custom scorecards. | Maps, or data you need to zoom into. |

Tooltip designs I tried: [FILL IN: e.g., version 1 repeated the MAE on the axis; version 2 shows hours saved, bias and n, which answers "is this difference real and does it matter?"]. **Main dashboard choice:** React for the KPI strip (each card has a baseline comparison, a delta and n) plus Vega-Lite for the charts.

### Dashboard design & A/B feedback

Chapter 24 design choices in `model_eval`:

- **DECIDE:** the decision sentence sits under the title.
- **STACK:** the KPI strip comes first, then where each model wins, then the bias.
- **MATCH:** grouped bars for comparing models, diverging bars for bias, a line chart for time.
- **CLARIFY:** action titles that are recalculated from the data ("B wins on every course type, but still misses 9.4 h on Flat courses"), gray vs. one blue accent, bars that start at zero, and n on every KPI.
- **VERIFY:** the definitions footer at the bottom.

[FILL IN for each person, named by role, e.g., "a teammate who has run a 50-miler":]
- **5-second test:** what stood out?
- **Decision task:** "Which model would you use to schedule finish-line volunteers for a flat 100-miler, and what number convinced you?" Where did they get stuck?
- **Which version won** (e.g., Vega-Lite vs. Plotly), and why?
- **Answers to the five questions** (first thing they'd want to know, what they expected on hover or click, which menu they used, any confusing words, what's missing)

**Changes I made because of their feedback:** [FILL IN, then lint, bundle, commit and push.]

**One improvement I made on my own using Chapter 24:** the headline and the chart titles are *computed* from the filtered data, so they stay true when a filter changes. I also added the "150 km+ only" scope note after finding that Model B predicts negative times for short races.
