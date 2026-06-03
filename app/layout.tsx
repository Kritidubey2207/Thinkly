import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { ThemeToggle } from "@/components/theme-toggle";
import { Toaster } from "sonner";

const themeInitScript = `(function(){try{var k='theme';var t=localStorage.getItem(k);var r=document.documentElement;if(t==='light'){r.classList.remove('dark')}else if(t==='dark'){r.classList.add('dark')}else{r.classList.add('dark')}}catch(e){document.documentElement.classList.add('dark')}})();`;

export const metadata: Metadata = {
  title: "Interviewer AI",
  description: "Practice real technical interviews with an AI interviewer."
};

type RootLayoutProps = {
  children: ReactNode;
};

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body className="antialiased subpixel-antialiased text-foreground transition-colors duration-300 ease-out">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <div className="relative mx-auto flex min-h-screen w-full max-w-[1700px] flex-col px-4 py-6 sm:px-6 lg:px-10">
          <header className="mb-6 flex shrink-0 items-center justify-end">
            <ThemeToggle />
          </header>
          <div className="flex min-h-0 flex-1 flex-col">{children}</div>
        </div>
        <Toaster position="top-right" richColors duration={2600} />
      </body>
    </html>
  );
}
