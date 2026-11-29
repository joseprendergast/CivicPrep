import oldBank from "../data/2008.json";
import newBank from "../data/2025.json";
export type Version = "2008" | "2025";
export type CivicsQuestion = (typeof oldBank)[number];
export type RecordEntry = {
  attempts: number;
  correct: number;
  missed: boolean;
};
export type History = Record<string, RecordEntry>;
export const SOURCES = {
  updates: "https://www.uscis.gov/citizenship/testupdates",
  rules: "https://www.uscis.gov/policy-manual/volume-12-part-e-chapter-2",
  "2008":
    "https://www.uscis.gov/sites/default/files/document/questions-and-answers/100q.pdf",
  "2025":
    "https://www.uscis.gov/sites/default/files/document/questions-and-answers/2025-Civics-Test-128-Questions-and-Answers.pdf",
};
export const CHECKED = "November 28, 2026";
export function bank(version: Version, special = false): CivicsQuestion[] {
  return (version === "2008" ? oldBank : newBank).filter(
    (q) => !special || q.special,
  );
}
export function versionForFilingDate(date: string): Version {
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    Number.isNaN(Date.parse(date)) ||
    new Date(date).toISOString().slice(0, 10) !== date
  )
    throw new Error("Use a valid filing date");
  return date < "2025-10-20" ? "2008" : "2025";
}
export function rules(version: Version, special: boolean) {
  return version === "2008" || special
    ? { max: 10, pass: 6, fail: 5 }
    : { max: 20, pass: 12, fail: 9 };
}
export function outcome(
  version: Version,
  special: boolean,
  answers: boolean[],
) {
  const r = rules(version, special),
    correct = answers.filter(Boolean).length;
  return correct >= r.pass
    ? "passed"
    : answers.length - correct >= r.fail
      ? "failed"
      : null;
}
export function shuffled<T>(items: T[]): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
export function practiceQueue(questions: CivicsQuestion[], history: History) {
  return shuffled(questions).sort((a, b) => {
    const priority = (q: CivicsQuestion) =>
      history[q.id]?.missed ? 0 : !history[q.id] ? 1 : 2;
    return priority(a) - priority(b);
  });
}
