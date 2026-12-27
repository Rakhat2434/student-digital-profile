from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parents[1] / "tests" / "fixtures" / "synthetic"
OUT = ROOT / "demo" / "grades_semester6_raw.csv"
PUBLIC = Path(__file__).resolve().parents[1] / "apps" / "web" / "public" / "demo" / "grades_semester6_raw.csv"


def main() -> None:
    df = pd.read_csv(ROOT / "grades.csv", dtype=str)
    df = df[df.semester == "6"].reset_index(drop=True)

    df.loc[[3, 40], "score_pct"] = ""
    df.loc[[7, 21, 55], "score_pct"] = df.loc[[7, 21, 55], "score_pct"].str.replace(".", ",") 
    df.loc[[12, 70], "score_pct"] = "104.5"
    df.loc[[15, 81], "student_id"] = " " + df.loc[[15, 81], "student_id"].str.lower()
    df.loc[30, "letter"] = "A"
    extra = df.loc[[5, 50, 85]].copy()
    unknown = df.loc[[0]].copy()
    unknown["student_id"] = "S0999"
    out = pd.concat([df, extra, unknown]).sample(frac=1, random_state=7)

    OUT.parent.mkdir(parents=True, exist_ok=True)
    out.to_csv(OUT, index=False)
    PUBLIC.parent.mkdir(parents=True, exist_ok=True)
    out.to_csv(PUBLIC, index=False)
    print(f"{OUT.relative_to(ROOT.parents[2])}: {len(out)} rows")


if __name__ == "__main__":
    main()
