"use client";

import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PrintBriefButton() {
  return <Button onClick={() => window.print()}><Printer size={16} aria-hidden="true" /> Print / Save as PDF</Button>;
}
