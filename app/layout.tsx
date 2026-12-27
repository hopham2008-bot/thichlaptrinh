import type { Metadata } from "next";
import "./globals.css";
import "./arcade.css";
import "./codemam.css";

export const metadata: Metadata = {
  title: "CodeMầm | Học lập trình từ con số 0",
  description: "Học Python, JavaScript và thuật toán bằng cách viết và chạy code ngay trong bài.",
  icons: {
    icon: { url: "/codemam.svg", type: "image/svg+xml" },
    apple: { url: "/apple-touch-icon.png", type: "image/png", sizes: "180x180" },
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const themeScript = `(function(){try{var m=localStorage.getItem("codebuoc-theme");document.documentElement.dataset.theme=m==="dark"?"dark":"light"}catch(e){}})();`;
  return <html lang="vi" suppressHydrationWarning>
    <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
    <body>{children}</body>
  </html>;
}
