import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "CAS Generative Dashboard Platform",
  description:
    "Secure AI-powered generative dashboard platform for cybersecurity, vendor risk, compliance, and executive reporting.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
