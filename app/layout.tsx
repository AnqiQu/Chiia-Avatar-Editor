import "./globals.scss";
import localFont from "next/font/local";

const hostGrotesk = localFont({
  src: "./fonts/HostGrotesk-VariableFont_wght.ttf",
  variable: "--font-heading",
  weight: "100 900",
});

const geist = localFont({
  src: "./fonts/Geist-VariableFont_wght.ttf",
  variable: "--font-body",
  weight: "100 900",
});

const materialSymbols = localFont({
  src: "./fonts/MaterialSymbolsRounded.ttf",
  variable: "--font-symbols",
  display: "swap",
});

export const metadata = {
  title: "Avatar Editor",
  description: "Standalone avatar editor demo.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body
        className={
          `${geist.variable} ${hostGrotesk.variable} ${materialSymbols.variable} ` +
          "font-body bg-chiia-surface text-chiia-ink"
        }
      >
        {children}
      </body>
    </html>
  );
}
