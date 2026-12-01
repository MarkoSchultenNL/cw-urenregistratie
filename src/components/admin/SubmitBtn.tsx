"use client";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { Btn } from "./ui";

/**
 * Verzendknop die laat zien dat het portaal bezig is: draaiend icoon en
 * (optioneel) een andere tekst zolang de actie van het formulier loopt.
 */
export function SubmitBtn({ children, pendingLabel, variant = "primary", className = "" }: { children: ReactNode; pendingLabel?: string; variant?: "primary" | "secondary" | "danger"; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <Btn variant={variant} disabled={pending} aria-busy={pending} className={`inline-flex items-center gap-2 ${className}`}>
      {pending && <span className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" aria-hidden />}
      {pending ? (pendingLabel ?? children) : children}
    </Btn>
  );
}
