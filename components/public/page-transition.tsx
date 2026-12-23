"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove("pub-page-enter");
    void el.offsetWidth;
    el.classList.add("pub-page-enter");
  }, [pathname]);

  return (
    <div ref={ref} className="pub-page-enter">
      {children}
    </div>
  );
}
