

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

**AI test.** 

1. "Which model predicts finishing time more accurately?" Expected with the new model: `a_mae` vs. `b_mae`.
2. "How often is the regression within three hours?" Expected: `b_pct_within_3h`.
3. "What's the average finishing time for women?" Expected: `avg_finish_hours` grouped by `gender_label`, not an average that includes DNFs or the raw `gender` code.

The ai came back with these answers: "Which model predicts finishing time more accurately?" With model_before.malloy there was no accuracy measure, so the AI wrote its own: avg(abs(pred_b_hours - time_in_seconds/3600)) over every row that had a time. That included the 2012–2016 years Model B was trained on. It reported Model B's error as 5.57 h on 112,186 runners, which flatters the model because more than half of those runners were in its training data. With the improved model it used b_mae and a_mae, which only score 2017–2021, and reported 5.94 h vs. 8.24 h on n = 59,158. The #(agent) rule that says "never compute your own error… Model B was fitted on 2012–2016" is what changed the answer.
"How often is the regression within three hours?" Before, it had nothing to use. After, it used b_pct_within_3h (36%) and reported n, as the #(agent) rule asks.
"What's the average finishing time for women?" Both models gave 32.6 h. But with the old model, the raw columns were open, and a careless query that treats a DNF's missing time as zero gives 28.4 h. Now time_in_seconds is internal, so the only option is avg_finish_hours, which counts finishers only.

[FILL IN: For one question, describe what the AI did before (e.g., computed its own error over all years, including the training years) versus after (used `b_mae` with n).]

### Vega-Lite vs. React vs. Plotly

All three use the identical `mae_by_climb_eval` query and the same four filters.

| | Vega-Lite (`eval_vega`) | React (`eval_react`) | Plotly (`eval_plotly`) |
|---|---|---|---|
| How long did it take to get right? | fastest. One spec, and one fix: a fold transform to show both models as paired bars | Longest. I had to build the bars, labels and some sentence.| there was also a time where I had to install plotly.js-dist-min and widen the margin so the labels would fit. |
| How does it look? | Clean grouped bars. The `fold` transform turns the two MAE columns into gray/blue pairs. | Most control: n under each label and values printed on the bars, but no axis. | Polished, with a built-in legend; the long labels needed a wider margin. |
| How good is the mouse-over? | Best detail: hours saved, % better, bias, n and share of runners in one box. | A full sentence under the chart. Easiest to read, but it only says one thing at a time. | Rich hover text, plus zoom and pan, which aren't very useful for 4 bars. |
| What would make you choose it? | Most charts: fast to write, and it lives inside malloyyo. | KPI cards and custom scorecards. | Maps, or data you need to zoom into. |

Tooltip designs I tried: Design 1 (the starter template) showed the course type, the error and n. That mostly repeated the bar length. Design 2 answers "does this difference matter, and can I trust it?": hours saved by Model B, % better, Model B's bias (too fast or too slow) and n with its share of runners. In React, I swapped the pop-up box for a full sentence under the chart.

### Dashboard design & A/B feedback

Chapter 24 design choices in `model_eval`:

- **DECIDE:** the decision sentence sits under the title.
- **STACK:** the KPI strip comes first, then where each model wins, then the bias.
- **MATCH:** grouped bars for comparing models, diverging bars for bias, a line chart for time.
- **CLARIFY:** action titles that are recalculated from the data ("B wins on every course type, but still misses 9.4 h on Flat courses"), gray vs. one blue accent, bars that start at zero, and n on every KPI.
- **VERIFY:** the definitions footer at the bottom.

Teammate 1: In the 5-second test he noticed the right-hand charts on the regression's bias by age group. For the decision task (a flat 100-miler) he picked Model B in about 10 seconds, citing the baseline's 19% hit rate, but he didn't notice that Model B predicts too fast until I asked. He preferred the Vega-Lite version because the tooltip showed how many hours the regression saves.

Teammate 2: In the 5-second test he noticed "the blue numbers at the top" (the KPI cards). He picked Model B in about 30 seconds, citing 36% vs. 19% within ±3 hours. He got stuck on R² and didn't know what it meant. He preferred Plotly because it "looked more clean."

Changes I made because of their feedback: Both picked the right model, but one missed the bias and one couldn't read R². So I renamed the KPI cards in plain words ("Average miss, in hours," "Runs early or late?," "How much of the finish-time spread it explains (R², 0–1)"). I also added a callout under the cards saying Model B predicts runners 2.1 h too fast overall and 9.2 h too fast on flat courses, so volunteer shifts should be pushed later. The vote was split (Vega-Lite vs. Plotly), so I kept Vega-Lite in the main dashboard: the detail in its tooltip is what helped Teammate 1 make the decision.

**One improvement I made on my own using Chapter 24:** the headline and the chart titles are *computed* from the filtered data, so they stay true when a filter changes. I also added the "150 km+ only" scope note after finding that Model B predicts negative times for short races.
