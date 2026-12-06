import type { Metadata } from "next";
import { Toaster } from "@/components/ui/sonner";

export const metadata: Metadata = {
  title: "Loomingo Control — Admin",
  description: "Loomingo server operations, analytics, and moderation control panel.",
  robots: { index: false, follow: false },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="font-apple min-h-screen bg-[#ffffff] text-[#1d1d1f]">
      {children}
      <Toaster position="top-right" />
    </div>
  );
}
