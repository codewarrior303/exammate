import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Contact",
  alternates: { canonical: "/contact-email" },
  robots: { index: false, follow: false },
};

export default function ContactEmailLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return children;
}
