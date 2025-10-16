import * as React from "react";
import { create } from "zustand";
import { cn } from "@/lib/utils";

type Toast = {
  id: string;
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
};

type ToastStore = {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, "id">) => void;
  removeToast: (id: string) => void;
};

// ✅ Criar store simples (sem dependências externas)
const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  addToast: (toast) =>
    set((state) => ({
      toasts: [...state.toasts, { ...toast, id: Math.random().toString(36).substring(2) }],
    })),
  removeToast: (id) =>
    set((state) => ({
      toasts: state.toasts.filter((t) => t.id !== id),
    })),
}));

// ✅ Função global de toast (é isto que o useAuth.tsx usa)
export const toast = ({
  title,
  description,
  variant = "default",
}: {
  title?: string;
  description?: string;
  variant?: "default" | "destructive";
}) => {
  const addToast = useToastStore.getState().addToast;
  addToast({ title, description, variant });
};

// ✅ Componente Toaster
export const Toaster = () => {
  const { toasts, removeToast } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-50 space-y-2">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={cn(
            "rounded-md p-3 shadow-lg transition-all",
            t.variant === "destructive"
              ? "bg-red-500 text-white"
              : "bg-green-500 text-white"
          )}
          onClick={() => removeToast(t.id)}
        >
          {t.title && <strong>{t.title}</strong>}
          {t.description && <p className="text-sm">{t.description}</p>}
        </div>
      ))}
    </div>
  );
};
