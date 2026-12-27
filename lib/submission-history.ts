export type SubmissionRecord = {
  id: string; exerciseId: string; language: string; status: string;
  score: number; passed: number; total: number; submittedAt: string;
  sourceCode: string | null;
};

export function needsDraftConfirmation(current: string | undefined, incoming: string) {
  return current !== undefined && current !== incoming;
}
