declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    OPENAI_API_KEY?: string;
    OPENAI_MODEL?: string;
    ONECOMPILER_API_KEY?: string;
    GEMINI_API_KEY?: string;
    GEMINI_MODEL?: string;
    AI_DAILY_QUOTA?: string;
    JUDGE0_URL?: string;
    JUDGE0_API_KEY?: string;
    JUDGE0_API_HOST?: string;
  }
}
