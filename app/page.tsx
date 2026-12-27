import { env } from "cloudflare:workers";
import { chatGPTSignOutPath, getChatGPTUser, requireChatGPTUser } from "./chatgpt-auth";
import { Workspace } from "./workspace";
import { readProgress } from "../db/progress";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = process.env.NODE_ENV === "development"
    ? (await getChatGPTUser()) ?? { userId: "local-demo", displayName: "Vy Nguyễn", fullName: "Vy Nguyễn", email: "" }
    : await requireChatGPTUser("/");
  let completed: Record<string, string> = {};
  let progressError = false;
  try {
    completed = await readProgress(user.userId);
  } catch {
    progressError = true;
  }
  return <Workspace key={user.userId} userId={user.userId} name={user.fullName ?? user.displayName.split("@")[0]}
    signOut={chatGPTSignOutPath("/")} openAIEnabled={Boolean(env.GEMINI_API_KEY)} localAIEnabled={process.env.NODE_ENV === "development"}
    initialCompleted={completed} progressError={progressError} />;
}
