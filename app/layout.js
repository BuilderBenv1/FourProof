import "./globals.css";

export const metadata = {
  title: "FourProof — Creator Trust Oracle for Four.Meme / BNB Chain",
  description:
    "Score any token creator wallet across 7 on-chain signals. Graduation rate, rug history, wash trade detection. Built for Four.Meme on BNB Chain.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL || "https://fourproof.sh"),
  openGraph: {
    title: "FourProof — Creator Trust Scores",
    description:
      "On-chain trust oracle for Four.Meme creators. 7 signals. Penalty registry. Wash trade detection.",
    siteName: "FourProof",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "FourProof",
    description: "Creator trust oracle for Four.Meme / BNB Chain",
  },
  icons: {
    icon: "/favicon.svg",
  },
  themeColor: "#080b0f",
};

export const viewport = {
  themeColor: "#080b0f",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
