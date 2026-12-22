"use client";

import { useSidebar } from "@/components/sidebar-provider";

export function MainContent({ children }: { children: React.ReactNode }) {
  const { collapsed } = useSidebar();
  return (
    <main
      id="main-content"
      className={`flex-1 px-4 pb-24 lg:pb-8 pt-16 lg:pt-8 max-w-full transition-[margin] duration-200 ${
        collapsed ? "lg:ml-14" : "lg:ml-56"
      }`}
    >
      <div className="mx-auto max-w-5xl">
        {children}
      </div>
    </main>
  );
}
