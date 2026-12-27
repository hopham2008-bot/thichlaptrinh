import { env } from "cloudflare:workers";
import { sqlSubmission } from "./sql-assessment";
import { lessons, type Lesson, type PracticeLesson, type ProgramLesson } from "./curriculum";
import {
  buildHarness,
  getOfficialCases,
  gradeJudgeResults,
  judgeLanguageIds,
  submitToJudge0,
  validateSubmissionPayload,
  type JudgeSubmission,
} from "./code-judge";

export type AssessmentInput = {
  exerciseId: string;
  sourceCode: string;
  language: string | null;
};

export function parseAssessmentInput(payload: unknown): AssessmentInput | null {
  return validateSubmissionPayload(payload);
}

export function findTrustedLesson(exerciseId: string): Lesson | undefined {
  return lessons.find((lesson) => lesson.id === exerciseId);
}

export async function executeAssessment(
  lesson: Lesson,
  sourceCode: string,
  mode: "run" | "submit",
): Promise<JudgeSubmission> {
  if (lesson.kind === "practice" || lesson.kind === undefined) {
    const practice = lesson as PracticeLesson;
    const cases = getOfficialCases(practice, mode) as PracticeLesson["tests"];
    const languageId = judgeLanguageIds[practice.language];
    if (!languageId) throw new Error("Ngôn ngữ bài tập chưa được hỗ trợ.");
    const results = await submitToJudge0(
      env.JUDGE0_URL || "https://ce.judge0.com",
      env.JUDGE0_API_KEY,
      env.JUDGE0_API_HOST,
      cases.map((testCase) => ({
        languageId,
        sourceCode: buildHarness(practice, sourceCode, testCase),
      })),
    );
    return gradeJudgeResults(practice, cases, results);
  }

  const program = lesson as ProgramLesson;
  if (program.language === "sql") {
    const cases = getOfficialCases(program, mode) as ProgramLesson["tests"];
    const results = await submitToJudge0(
      env.JUDGE0_URL || "https://ce.judge0.com", env.JUDGE0_API_KEY, env.JUDGE0_API_HOST,
      cases.map(test => sqlSubmission(sourceCode, test.input)),
    );
    return gradeJudgeResults(program, cases, results);
  }
  const languageId = judgeLanguageIds[program.language];
  if (!languageId) throw new Error("Ngôn ngữ bài tập chưa được hỗ trợ.");
  const cases = getOfficialCases(program, mode) as ProgramLesson["tests"];
  const results = await submitToJudge0(
    env.JUDGE0_URL || "https://ce.judge0.com",
    env.JUDGE0_API_KEY,
    env.JUDGE0_API_HOST,
    cases.map((testCase) => ({
      languageId,
      sourceCode,
      stdin: testCase.input,
    })),
  );
  return gradeJudgeResults(program, cases, results);
}
