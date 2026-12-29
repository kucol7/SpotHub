import type { Metadata, Viewport } from "next";
import "./globals.css";
import { UserLibraryProvider } from "../components/user-library-context";

function getMetadataBase(): URL {
  const fallback = new URL("https://spothub.pl");
  try {
    const url = new URL(process.env.NEXT_PUBLIC_SITE_URL?.trim() || fallback.href);
    return url.protocol === "https:" || url.protocol === "http:"
      ? new URL(url.origin)
      : fallback;
  } catch {
    return fallback;
  }
}

const description = "Prywatna platforma VOD MiMiMi Studio.";

export const viewport: Viewport = {
  themeColor: "#0a0a0a",
  colorScheme: "dark",
};

export const metadata: Metadata = {
  metadataBase: getMetadataBase(),
  title: { default: "SpotHub", template: "%s | SpotHub" },
  description,
  applicationName: "SpotHub",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: { index: false, follow: false, noimageindex: true },
  },
  icons: {
    icon: [
      { url: "/favicon.ico", type: "image/x-icon" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: ["/favicon.ico"],
    apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "SpotHub" },
  openGraph: {
    type: "website",
    url: "./",
    locale: "pl_PL",
    siteName: "SpotHub",
    title: "SpotHub",
    description,
    images: [{ url: "/og-image.png", width: 1200, height: 630, alt: "SpotHub" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "SpotHub",
    description,
    images: ["/og-image.png"],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pl" className="bg-sh-page">
      <body className="bg-sh-page font-sans text-sh-text antialiased">
        <UserLibraryProvider>{children}</UserLibraryProvider>
      </body>
    </html>
  );
}
