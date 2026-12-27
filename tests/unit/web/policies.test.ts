import { describe, expect, it } from "vitest";
import { canImportData, canListAdvisees, canViewStudent, type Actor } from "@/server/domain/policies";

const studentA: Actor = { userId: "uA", role: "STUDENT", active: true, studentId: "pA" };
const advisor: Actor = { userId: "t1", role: "TEACHER", active: true };
const otherAdvisor: Actor = { userId: "t2", role: "TEACHER", active: true };
const admin: Actor = { userId: "adm", role: "ADMIN", active: true };
const profileA = { studentId: "pA", advisorId: "t1" };
const profileB = { studentId: "pB", advisorId: "t2" };

describe("access rules (FR-02)", () => {
  it("a student sees only their own profile", () => {
    expect(canViewStudent(studentA, profileA)).toBe(true);
    expect(canViewStudent(studentA, profileB)).toBe(false);
  });

  it("an advisor sees only assigned students", () => {
    expect(canViewStudent(advisor, profileA)).toBe(true);
    expect(canViewStudent(advisor, profileB)).toBe(false);
    expect(canViewStudent(otherAdvisor, profileA)).toBe(false);
  });

  it("an administrator sees every profile", () => {
    expect(canViewStudent(admin, profileA)).toBe(true);
    expect(canViewStudent(admin, profileB)).toBe(true);
  });

  it("a deactivated account sees nothing", () => {
    expect(canViewStudent({ ...admin, active: false }, profileA)).toBe(false);
    expect(canViewStudent({ ...studentA, active: false }, profileA)).toBe(false);
  });

  it("only an administrator imports data; only teachers list advisees", () => {
    expect(canImportData(admin)).toBe(true);
    expect(canImportData(advisor)).toBe(false);
    expect(canImportData(studentA)).toBe(false);
    expect(canListAdvisees(advisor)).toBe(true);
    expect(canListAdvisees(admin)).toBe(false);
  });
});
