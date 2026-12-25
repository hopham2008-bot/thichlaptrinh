import type { Metadata } from "next";
import "./globals.css";
import "./arcade.css";

export const metadata: Metadata = {
  title: "MewCode | Phòng thực hành lập trình",
  description: "Học Python, JavaScript và thuật toán bằng cách viết và chạy code ngay trong bài.",
  icons: {
    icon: [
      { url: "/favicon-32x32.png?v=3", type: "image/png", sizes: "32x32" },
      { url: "/favicon-48x48.png?v=3", type: "image/png", sizes: "48x48" },
    ],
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
