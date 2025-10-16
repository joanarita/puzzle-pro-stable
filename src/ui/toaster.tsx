// src/components/ui/toaster.tsx
"use client"

import * as React from "react"
import { useToast } from "@/hooks/use-toast"

export function Toaster() {
  const { toasts, dismiss } = useToast()

  return (
    <div className="pointer-events-none fixed inset-0 z-[1000] flex flex-col items-end gap-2 p-4 sm:p-6">
      {toasts.map(({ id, title, description, variant, action }) => (
        <div
          key={id}
          className={[
            "pointer-events-auto w-full max-w-sm rounded-lg border p-4 shadow-lg backdrop-blur sm:w-[380px]",
            variant === "destructive"
              ? "border-red-500/30 bg-red-500/10 text-red-100"
              : "border-border/50 bg-background/80 text-foreground",
          ].join(" ")}
        >
          <div className="flex items-start gap-3">
            <div className="grow">
              {title && <div className="font-semibold">{title}</div>}
              {description && (
                <div className="mt-1 text-sm opacity-90">{description}</div>
              )}
            </div>
            {action}
            <button
              onClick={() => dismiss(id)}
              className="ml-2 inline-flex h-6 w-6 items-center justify-center rounded-md text-xs opacity-60 hover:opacity-100"
              aria-label="Fechar"
            >
              ✕
            </button>
          </div>
        </div>
      ))}
    </div>
  )
}
