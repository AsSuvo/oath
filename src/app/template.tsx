import type { ReactNode } from "react";
import { PageMotion } from "@/components/ui/page-motion";

export default function Template({ children }: { children: ReactNode }) {
  return <PageMotion>{children}</PageMotion>;
}
