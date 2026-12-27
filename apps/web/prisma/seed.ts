import fs from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import Papa from "papaparse";
import { PrismaClient, type Component, type AchievementStatus } from "@prisma/client";

const prisma = new PrismaClient();
const DATA_DIR = process.env.SEED_DATA_DIR ?? path.resolve(__dirname, "../../../tests/fixtures/synthetic");
export const DEMO_PASSWORD = "demo2026";
const SEEDED_SEMESTERS = 5;

const PROGRAMS: Record<string, string> = { SE: "Software Engineering", CS: "Computer Science", BDA: "Big Data Analysis" };
const FIRST_F = ["Aruzhan", "Aigerim", "Dana", "Madina", "Kamila", "Zhansaya", "Aliya", "Dariga", "Togzhan", "Inkar", "Saule", "Asel", "Ayaru", "Nazerke", "Malika"];
const FIRST_M = ["Alikhan", "Nursultan", "Timur", "Arman", "Daniyar", "Yerlan", "Askar", "Bauyrzhan", "Miras", "Sanzhar", "Dias", "Aibek", "Ruslan", "Olzhas", "Azamat"];
const LAST = ["Sapar", "Bolat", "Nurlan", "Serik", "Erik", "Askar", "Omar", "Kassym", "Zhaksy", "Tulegen", "Abay", "Beken", "Dauren", "Saken", "Marat"];
const ADVISORS = ["Gulnara Akhmetova", "Bauyrzhan Lecturer", "Aizhan Seitkali", "Yerzhan Mukhanov", "Saltanat Ibrayeva"];

function readCsv(name: string): Record<string, string>[] {
  const text = fs.readFileSync(path.join(DATA_DIR, name), "utf8");
  return Papa.parse<Record<string, string>>(text, { header: true, skipEmptyLines: true }).data;
}

function nameFor(index: number, gender: string): string {
  const first = gender === "F" ? FIRST_F[index % FIRST_F.length] : FIRST_M[index % FIRST_M.length];
  return `${first} ${LAST[(index * 4 + Math.floor(index / 15)) % LAST.length]}`;
}

async function main() {
  if (process.env.SEED_RESET === "1" || process.argv.includes("--reset")) {
    await prisma.$transaction([
      prisma.grade.deleteMany(),
      prisma.importBatch.deleteMany(),
      prisma.lmsActivity.deleteMany(),
      prisma.achievement.deleteMany(),
      prisma.studentProfile.deleteMany(),
      prisma.course.deleteMany(),
      prisma.group.deleteMany(),
      prisma.user.deleteMany(),
    ]);
  } else if ((await prisma.user.count()) > 0) {
    console.log("Database already has data; seed skipped (use SEED_RESET=1 to reload).");
    return;
  }

  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);

  await prisma.user.create({ data: { email: "admin@sdp.test", name: "Saule Admin", role: "ADMIN", passwordHash: hash } });

  const advisorIds = new Map<string, string>();
  for (const [i, a] of readCsv("advisors.csv").entries()) {
    const u = await prisma.user.create({
      data: { email: `advisor${i + 1}@sdp.test`, name: ADVISORS[i] ?? a.name, role: "TEACHER", passwordHash: hash },
    });
    advisorIds.set(a.advisor_id, u.id);
  }

  const courses = readCsv("courses.csv");
  await prisma.course.createMany({
    data: courses.map((c) => ({ code: c.course_code, name: c.course_name, credits: Number(c.credits), semesterNo: Number(c.semester) })),
  });
  const courseIds = new Map((await prisma.course.findMany({ select: { id: true, code: true } })).map((c) => [c.code, c.id]));

  const students = readCsv("students.csv");
  const groupIds = new Map<string, string>();
  for (const s of students) {
    if (groupIds.has(s.group)) continue;
    const g = await prisma.group.create({ data: { code: s.group, programCode: s.program_code, programName: PROGRAMS[s.program_code] ?? s.program_code } });
    groupIds.set(s.group, g.id);
  }

  const studentIds = new Map<string, string>();
  for (const [i, s] of students.entries()) {
    const user = await prisma.user.create({
      data: {
        email: `${s.student_id.toLowerCase()}@sdp.test`,
        name: nameFor(i, s.gender),
        role: "STUDENT",
        passwordHash: hash,
        student: {
          create: {
            studentCode: s.student_id,
            groupId: groupIds.get(s.group)!,
            advisorId: advisorIds.get(s.advisor_id) ?? null,
            enrollmentYear: Number(s.enrollment_year),
          },
        },
      },
      select: { student: { select: { id: true } } },
    });
    studentIds.set(s.student_id, user.student!.id);
  }

  const grades = readCsv("grades.csv").filter((g) => Number(g.semester) <= SEEDED_SEMESTERS);
  await prisma.grade.createMany({
    data: grades.map((g) => ({
      studentId: studentIds.get(g.student_id)!,
      courseId: courseIds.get(g.course_code)!,
      semester: Number(g.semester),
      academicYear: g.academic_year,
      scorePct: Number(g.score_pct),
      letter: g.letter,
      pointsX100: Math.round(Number(g.gpa_points) * 100),
      credits: Number(g.credits),
    })),
  });

  await prisma.lmsActivity.createMany({
    data: readCsv("lms_activity.csv").map((l) => ({
      studentId: studentIds.get(l.student_id)!,
      semester: Number(l.semester),
      assignmentsTotal: Number(l.assignments_total),
      assignmentsOnTime: Number(l.assignments_on_time),
      logins: Number(l.logins),
      forumPosts: Number(l.forum_posts),
      hoursOnline: Number(l.hours_online),
    })),
  });

  await prisma.achievement.createMany({
    data: readCsv("achievements.csv").map((a) => ({
      code: a.achievement_id,
      studentId: studentIds.get(a.student_id)!,
      component: a.component as Component,
      type: a.type,
      title: a.title,
      level: a.level,
      date: new Date(a.date),
      semester: Number(a.semester),
      status: a.status as AchievementStatus,
    })),
  });

  console.log(`Seeded: 1 admin, ${advisorIds.size} advisors, ${students.length} students, ${courses.length} courses, ${grades.length} grades (semesters 1-${SEEDED_SEMESTERS}).`);
  console.log(`Demo password for every account: ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
