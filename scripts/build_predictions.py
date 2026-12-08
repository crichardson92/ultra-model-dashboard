"""Rebuild docs/ultra_results.parquet with the two finish-time models.

Run:  python scripts/build_predictions.py      (needs: pip install duckdb pandas numpy)

Data: TidyTuesday 2021-10-26 ultra running results (ITRA), two CSVs joined into
one row per runner per race. Runner names are dropped.

Model A (baseline):   every runner gets the average finishing time of 2012–2016 finishers.
Model B (regression): ordinary least squares on 2012–2016 finishers,
    hours ~ distance_km + climb_km + age + is_woman + aid_stations
Both models are scored only on 2017–2021 finishers (split = 'test'), so the
test years were never used to fit either model. Rows with unknown distance (0),
age (0 or >= 100) or gender get no prediction.
"""
import os

import duckdb
import numpy as np

BASE = os.environ.get("ULTRA_DATA_DIR", "https://raw.githubusercontent.com/rfordatascience/tidytuesday/master/data/2021/2021-10-26")
con = duckdb.connect()
df = con.sql(f"""
  select row_number() over (order by r.race_year_id, r.rank nulls last, r.runner) as result_id,
         r.race_year_id, race.event, race.race, race.city, race.country, race.date as race_date,
         race.participation, race.distance, race.elevation_gain, race.aid_stations, race.participants,
         r.rank, r.age, r.gender, r.nationality, r.time_in_seconds
  from read_csv_auto('{BASE}/ultra_rankings.csv', nullstr='NA') r
  join read_csv_auto('{BASE}/race.csv', nullstr='NA') race using (race_year_id)
""").df()

year = df.race_date.dt.year
has_features = (df.distance > 0) & (df.age > 0) & (df.age < 100) & df.gender.notna()


def features(d):
    return np.column_stack([np.ones(len(d)), d.distance, d.elevation_gain / 1000, d.age,
                            (d.gender == "W").astype(float), d.aid_stations])


train = df[has_features & (year <= 2016) & df.time_in_seconds.notna()]
y = train.time_in_seconds / 3600
coef, *_ = np.linalg.lstsq(features(train), y, rcond=None)
baseline = y.mean()
print("baseline hours:", round(baseline, 3))
print("regression coefficients [intercept, km, climb_km, age, woman, aid_stations]:", np.round(coef, 4))

df["split"] = np.where(year <= 2016, "train", "test")
df["pred_a_hours"] = np.where(has_features, round(baseline, 3), np.nan)
pred_b = np.full(len(df), np.nan)
pred_b[has_features.values] = features(df[has_features]) @ coef
df["pred_b_hours"] = np.round(pred_b, 3)

con.register("d", df)
con.sql("copy (select * from d order by result_id) to 'docs/ultra_results.parquet' (format parquet, compression zstd)")
print("wrote docs/ultra_results.parquet,", len(df), "rows")
