export const dynamic = "force-dynamic";

// Legacy clients must submit code, never a claimed count of passing tests.
export async function POST() {
  return Response.json({ error: "Hãy tải lại trang và nộp code qua máy chủ chấm bài." }, {
    status: 410, headers: { "Cache-Control": "private, no-store" },
  });
}
