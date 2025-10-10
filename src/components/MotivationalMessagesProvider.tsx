import { createContext, useContext, ReactNode } from "react";
import { useMotivationalMessages, MotivationalMessage } from "@/hooks/useMotivationalMessages";
import { MotivationalFeedback } from "./MotivationalFeedback";

interface MotivationalContextType {
  activeMessages: MotivationalMessage[];
  showMessage: (type: MotivationalMessage['type'], customMessage?: string) => string;
  removeMessage: (id: string) => void;
  clearAll: () => void;
  showSuccess: (message?: string) => string;
  showAchievement: (message?: string) => string;
  showProgress: (message?: string) => string;
  showMagic: (message?: string) => string;
  showEncouragement: (message?: string) => string;
}

const MotivationalContext = createContext<MotivationalContextType | undefined>(undefined);

export function MotivationalMessagesProvider({ children }: { children: ReactNode }) {
  const motivationalHook = useMotivationalMessages();

  return (
    <MotivationalContext.Provider value={motivationalHook}>
      {children}
      
      {/* Render active messages */}
      {motivationalHook.activeMessages.map((msg) => (
        <MotivationalFeedback
          key={msg.id}
          message={msg.message}
          type={msg.type}
          onComplete={() => motivationalHook.removeMessage(msg.id)}
        />
      ))}
    </MotivationalContext.Provider>
  );
}

export function useMotivational() {
  const context = useContext(MotivationalContext);
  if (context === undefined) {
    throw new Error('useMotivational must be used within a MotivationalMessagesProvider');
  }
  return context;
}