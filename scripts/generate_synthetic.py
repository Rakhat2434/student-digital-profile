import random
import sys
from decimal import ROUND_HALF_UP, Decimal
from pathlib import Path

import pandas as pd

SEED = 42
OUT = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(__file__).parent / "synthetic"

SCALE = [
    (95, "A", 4.00), (90, "A-", 3.67), (85, "B+", 3.33), (80, "B", 3.00),
    (75, "B-", 2.67), (70, "C+", 2.33), (65, "C", 2.00), (60, "C-", 1.67),
    (55, "D+", 1.33), (50, "D", 1.00), (0, "F", 0.00),
]

PROGRAMS = {"SE": "Software Engineering", "CS": "Computer Science", "BDA": "Big Data Analysis"}
COURSES = [
    ("MAT101", "Calculus I", 5, 1), ("PRG101", "Programming Fundamentals", 5, 1),
    ("ENG101", "Academic English", 5, 1), ("HIS101", "History of Kazakhstan", 5, 1),
    ("MAT102", "Linear Algebra", 5, 2), ("PRG102", "Object-Oriented Programming", 5, 2),
    ("DSC101", "Discrete Mathematics", 5, 2), ("PHL101", "Philosophy", 5, 2),
    ("ALG201", "Algorithms and Data Structures", 5, 3), ("DBS201", "Databases", 5, 3),
    ("STA201", "Probability and Statistics", 5, 3), ("WEB201", "Web Technologies", 5, 3),
    ("SWE202", "Software Engineering", 5, 4), ("NET202", "Computer Networks", 5, 4),
    ("OSY202", "Operating Systems", 5, 4), ("MLB202", "Introduction to Machine Learning", 5, 4),
    ("SEC301", "Information Security", 5, 5), ("DST301", "Distributed Systems", 5, 5),
    ("PRJ301", "Team Project", 5, 5), ("HCI301", "Human-Computer Interaction", 5, 5),
    ("CLD302", "Cloud Computing", 5, 6), ("DVZ302", "Data Visualization", 5, 6),
    ("ITP302", "Industrial Practice", 10, 6),
]
SEMESTER_START = {1: "2023-09-01", 2: "2024-01-15", 3: "2024-09-01",
                  4: "2025-01-15", 5: "2025-09-01", 6: "2026-01-15"}

ACHIEVEMENTS = {
    "research": [("publication", "Статья в сборнике студенческой конференции"),
                 ("conference", "Доклад на научной конференции"),
                 ("project", "Участие в научном проекте кафедры")],
    "professional": [("certificate", "Сертификат AWS Cloud Practitioner"),
                     ("certificate", "Сертификат Cisco CCNA"),
                     ("certificate", "Сертификат Coursera: Machine Learning"),
                     ("internship", "Летняя стажировка в ИТ-компании"),
                     ("skill", "Подтверждённый навык: SQL")],
    "social": [("volunteering", "Волонтёрство на городском мероприятии"),
               ("competition", "Участие в хакатоне"),
               ("competition", "Призёр олимпиады по программированию"),
               ("community", "Работа в студенческом совете")],
}
COMPONENT_WEIGHT = {"research": 0.6, "professional": 1.0, "social": 1.2}


def half_up(numerator: int, denominator: int) -> float:
    """Exact division rounded half-up to 2 decimals (same rule as the web app).

    Series.round(2) on floats gives 2.58 for 2.585 because of binary rounding;
    the reference values must not depend on that.
    """
    q = Decimal(int(numerator)) / Decimal(int(denominator))
    return float(q.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))


def letter(pct: float):
    for low, l, g in SCALE:
        if pct >= low:
            return l, g
    return "F", 0.0


def main() -> None:
    rnd = random.Random(SEED)
    OUT.mkdir(parents=True, exist_ok=True)

    advisors = [{"advisor_id": f"T{i:03d}", "name": f"Advisor {i}"} for i in range(1, 6)]
    students = []
    sid = 1
    for cohort, sem_done in ((2023, 6), (2024, 4)):
        for prog in PROGRAMS:
            group = f"{prog}-{str(cohort)[2:]}01"
            for _ in range(10):
                students.append({
                    "student_id": f"S{sid:04d}",
                    "group": group,
                    "program_code": prog,
                    "enrollment_year": cohort,
                    "semesters_completed": sem_done,
                    "gender": rnd.choice(["F", "M"]),
                    "advisor_id": rnd.choice(advisors)["advisor_id"],
                    "_ability": rnd.gauss(78, 9),
                    "_trend": rnd.gauss(0, 1.5),
                    "_activity": min(1.0, max(0.1, rnd.gauss(0.65, 0.2))),
                })
                sid += 1

    grades = []
    for s in students:
        for code, _, credits, sem in COURSES:
            if sem > s["semesters_completed"]:
                continue
            pct = s["_ability"] + s["_trend"] * (sem - 1) + rnd.gauss(0, 6)
            pct = round(max(20, min(100, pct)), 1)
            l, g = letter(pct)
            year_shift = s["enrollment_year"] - 2023
            grades.append({
                "student_id": s["student_id"], "course_code": code, "semester": sem,
                "academic_year": f"{2023 + year_shift + (sem - 1) // 2}-{2024 + year_shift + (sem - 1) // 2}",
                "score_pct": pct, "letter": l, "gpa_points": g, "credits": credits,
            })

    lms = []
    for s in students:
        for sem in range(1, s["semesters_completed"] + 1):
            total = rnd.randint(18, 26)
            on_time = round(total * min(1.0, max(0.3, s["_activity"] + rnd.gauss(0.1, 0.1))))
            lms.append({
                "student_id": s["student_id"], "semester": sem,
                "assignments_total": total, "assignments_on_time": min(total, on_time),
                "logins": int(40 + 120 * s["_activity"] + rnd.gauss(0, 15)),
                "forum_posts": max(0, int(rnd.gauss(8 * s["_activity"], 3))),
                "hours_online": round(max(5, 60 * s["_activity"] + rnd.gauss(0, 8)), 1),
            })

    ach = []
    aid = 1
    for s in students:
        for comp, items in ACHIEVEMENTS.items():
            n = max(0, int(rnd.gauss(COMPONENT_WEIGHT[comp] * s["_activity"] * 2, 1)))
            for _ in range(n):
                typ, title = rnd.choice(items)
                sem = rnd.randint(1, s["semesters_completed"])
                year_shift = s["enrollment_year"] - 2023
                start = pd.Timestamp(SEMESTER_START[sem]) + pd.DateOffset(years=year_shift)
                ach.append({
                    "achievement_id": f"A{aid:05d}", "student_id": s["student_id"],
                    "component": comp, "type": typ, "title": title,
                    "level": rnd.choice(["university", "city", "national", "international"]),
                    "date": (start + pd.Timedelta(days=rnd.randint(5, 120))).date().isoformat(),
                    "semester": sem,
                    "status": rnd.choices(["confirmed", "pending"], [0.8, 0.2])[0],
                })
                aid += 1

    df_st = pd.DataFrame(students).drop(columns=["_ability", "_trend", "_activity"])
    df_gr = pd.DataFrame(grades)
    df_lms = pd.DataFrame(lms)
    df_ach = pd.DataFrame(ach)
    df_crs = pd.DataFrame(COURSES, columns=["course_code", "course_name", "credits", "semester"])
    df_adv = pd.DataFrame(advisors)

    raw = df_gr.sample(frac=0.25, random_state=SEED).copy()
    dup = raw.sample(8, random_state=1)
    raw = pd.concat([raw, dup])
    idx = raw.sample(6, random_state=2).index
    raw.loc[idx, "score_pct"] = None
    raw["score_pct"] = raw["score_pct"].astype(object)
    idx2 = raw.sample(5, random_state=3).index
    raw.loc[idx2, "score_pct"] = raw.loc[idx2, "score_pct"].map(lambda v: str(v).replace(".", ","))
    idx3 = raw.sample(3, random_state=4).index
    raw.loc[idx3, "score_pct"] = 105
    idx4 = raw.sample(4, random_state=5).index
    raw.loc[idx4, "student_id"] = raw.loc[idx4, "student_id"].str.lower() + " "
    raw = raw.sample(frac=1, random_state=6)

    g = df_gr.assign(wp=(df_gr.gpa_points * 100).round().astype(int) * df_gr.credits)
    sem_gpa = g.groupby(["student_id", "semester"]).agg(wp=("wp", "sum"), credits=("credits", "sum")).reset_index()
    sem_gpa["semester_gpa"] = [half_up(w, c * 100) for w, c in zip(sem_gpa.wp, sem_gpa.credits)]
    sem_gpa = sem_gpa.sort_values(["student_id", "semester"])
    sem_gpa["cum_wp"] = sem_gpa.groupby("student_id").wp.cumsum()
    sem_gpa["cum_credits"] = sem_gpa.groupby("student_id").credits.cumsum()
    sem_gpa["cumulative_gpa"] = [half_up(w, c * 100) for w, c in zip(sem_gpa.cum_wp, sem_gpa.cum_credits)]
    ind = sem_gpa[["student_id", "semester", "credits", "semester_gpa", "cum_credits", "cumulative_gpa"]]
    ind = ind.merge(df_lms[["student_id", "semester", "assignments_total", "assignments_on_time"]], on=["student_id", "semester"])
    ind["on_time_rate"] = [half_up(o, t) for o, t in zip(ind.assignments_on_time, ind.assignments_total)]
    ind = ind.drop(columns=["assignments_total", "assignments_on_time"])
    conf = df_ach[df_ach.status == "confirmed"]
    for comp in ACHIEVEMENTS:
        c = conf[conf.component == comp].groupby(["student_id", "semester"]).size().rename(f"{comp}_count")
        ind = ind.merge(c, on=["student_id", "semester"], how="left")
        ind[f"{comp}_count"] = ind[f"{comp}_count"].fillna(0).astype(int)

    files = {
        "students.csv": df_st, "advisors.csv": df_adv, "courses.csv": df_crs,
        "grades.csv": df_gr, "lms_activity.csv": df_lms, "achievements.csv": df_ach,
        "grades_raw_dirty.csv": raw, "expected_semester_indicators.csv": ind,
    }
    for name, df in files.items():
        df.to_csv(OUT / name, index=False, encoding="utf-8")
    try:
        with pd.ExcelWriter(OUT / "synthetic_dataset.xlsx") as xw:
            for name, df in files.items():
                df.to_excel(xw, sheet_name=name.removesuffix(".csv")[:31], index=False)
    except ImportError:
        print("openpyxl не установлен: xlsx пропущен")
    for name, df in files.items():
        print(f"{name:36s} {len(df):5d} строк")


if __name__ == "__main__":
    main()
