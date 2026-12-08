# Ultramarathon finish-time models: a Malloy semantic model and dashboards

**Live site:** https://crichardson92.github.io/ultra-model-dashboard/ (main dashboard: `model_eval.html`)

The data covers about 138,000 trail ultramarathon results (≈1,200 races, mostly 100-milers, 2012–2021) from ITRA, published as the [TidyTuesday ultra running dataset](https://github.com/rfordatascience/tidytuesday/tree/master/data/2021/2021-10-26). One row is one runner's start in one race. Runner names were removed.

**The decision:** *Which model should a race director use to predict finishing times for finish-line staffing and cutoffs: a one-number baseline (Model A) or a regression on distance, climb, age, gender and aid stations (Model B)?* Both models are fitted on 2012–2016 and scored on 2017–2021. See `REFLECTION.md` for the decision brief.

## What's in the repo

| Path | What it is |
|---|---|
| `ultra.malloy` | The improved semantic model: access modifiers hide the raw columns; it has `##"`, `#"` and `#(agent)` docs, 20 measures (12 of them model-performance metrics), views and the filter givens |
| `model_before.malloy` | The model as it was before this assignment (kept unchanged for comparison) |
| `index.malloy` | The export surface: only the governed `ultra` source and its givens |
| `dashboards/model_eval.*` | Main Model Evaluation Dashboard: React KPI strip with baseline, delta and n, plus Vega-Lite charts |
| `dashboards/eval_vega.*`, `eval_react.*`, `eval_plotly.*` | The same key view (MAE by climb, Model A vs. B) built with Vega-Lite, React and Plotly |
| `scripts/build_predictions.py` | Rebuilds `docs/ultra_results.parquet` and both models' predictions from the TidyTuesday CSVs |
| `docs/` | The published site, built by `malloyyo dashboard bundle`, plus the Parquet data |

## Run it locally

```bash
npm install -g @malloydata/malloyyo   # the malloyyo command
npm install                            # plotly.js-dist-min for the Plotly dashboard
malloyyo lint
malloyyo dashboard dev                 # http://localhost:4173
malloyyo dashboard bundle --out docs   # rebuild the static site
```

## Key definitions (from the model)

- **Error** = predicted − actual finishing hours. Positive means the model predicted too slow.
- **MAE** = the average |error|. **% within ±3 h** = the share of runners with |error| ≤ 3 h. **R²** = 1 − SSE ÷ SST.
- **Scoring** uses only 2017–2021 finishers that have both predictions (`is_scored`). Model B is meant for races of 150 km or more (`is_model_scope`).
- **Finish rate** = finishers ÷ all starters. DNFs were rarely recorded before 2017.
