// src/hooks/use-toast.ts
"use client"

import * as React from "react"

export type ToastVariant = "default" | "destructive"

export type ToastItem = {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  variant?: ToastVariant
  action?: React.ReactNode
}

type ToastInput = Omit<ToastItem, "id">

type ToastContextType = {
  toasts: ToastItem[]
  dismiss: (id: string) => void
  clear: () => void
  // opcional: expõe também um toast via hook
  push: (t: ToastInput) => string
}

const ToastContext = React.createContext<ToastContextType | null>(null)

// ——— Emissor global para suportar toast({...}) em qualquer ficheiro ———
type Listener = (t: ToastInput) => void
const listeners: Set<Listener> = new Set()

export function toast(t: ToastInput) {
  // notifica todos os providers existentes
  listeners.forEach((l) => l(t))
}

// ————————————————————————————————————————————————————————————————

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([])

  const push = React.useCallback((t: ToastInput) => {
    const id = crypto.randomUUID()
    setToasts((prev) => [...prev, { id, variant: "default", ...t }])
    return id
  }, [])

  const dismiss = React.useCallback((id: string) => {
    setToasts((prev) => prev.filter((x) => x.id !== id))
  }, [])

  const clear = React.useCallback(() => setToasts([]), [])

  // inscreve o provider no emissor global
  React.useEffect(() => {
    const listener: Listener = (t: ToastInput) => push(t)
    listeners.add(listener)
    return () => {
      listeners.delete(listener)
    }
  }, [push])

  const value = React.useMemo(
    () => ({ toasts, dismiss, clear, push }),
    [toasts, dismiss, clear, push]
  )

  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>
}

export function useToast() {
  const ctx = React.useContext(ToastContext)
  if (!ctx) {
    throw new Error("useToast must be used within a ToastProvider")
  }
  return ctx
}
