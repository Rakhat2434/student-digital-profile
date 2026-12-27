/**
 * Authorisation rules (FR-02, FR-15 of Task 1). Pure functions: the guard loads
 * the facts from the database on every request and these rules decide.
 * Anything not explicitly allowed is denied.
 */
export type Role = "STUDENT" | "TEACHER" | "ADMIN";

export interface Actor {
  userId: string;
  role: Role;
  active: boolean;
  /** Student profile id when the actor is a student. */
  studentId?: string | null;
}

export interface StudentFacts {
  studentId: string;
  advisorId: string | null;
}

export function canViewStudent(actor: Actor, student: StudentFacts): boolean {
  if (!actor.active) return false;
  switch (actor.role) {
    case "ADMIN":
      return true;
    case "TEACHER":
      return student.advisorId === actor.userId;
    case "STUDENT":
      return actor.studentId === student.studentId;
    default:
      return false;
  }
}

export function canImportData(actor: Actor): boolean {
  return actor.active && actor.role === "ADMIN";
}

export function canListAdvisees(actor: Actor): boolean {
  return actor.active && actor.role === "TEACHER";
}

export function homePathFor(role: Role): string {
  return role === "ADMIN" ? "/admin/imports" : role === "TEACHER" ? "/teacher" : "/student";
}
