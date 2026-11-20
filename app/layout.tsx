import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeBước | Phòng thực hành lập trình",
  description: "Học Python, JavaScript và thuật toán bằng cách viết và chạy code ngay trong bài.",
  icons: { icon: "/codebuoc.svg" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
