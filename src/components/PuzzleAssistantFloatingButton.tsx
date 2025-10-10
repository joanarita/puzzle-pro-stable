import { useState } from 'react';
import { Puzzle, X } from 'lucide-react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { PuzzleAssistantChat } from '@/components/PuzzleAssistantChat';

export function PuzzleAssistantFloatingButton() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <button
          className="fixed bottom-6 right-6 z-50 w-16 h-16 rounded-full shadow-2xl flex items-center justify-center transition-all hover:scale-110 active:scale-95 group"
          style={{
            background: 'linear-gradient(135deg, hsl(280, 100%, 60%), hsl(220, 100%, 60%))',
            boxShadow: '0 0 30px hsl(280, 100%, 60% / 0.6), 0 0 60px hsl(220, 100%, 60% / 0.4), 0 8px 32px rgba(0,0,0,0.3)',
            animation: 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
          }}
          aria-label="Abrir Puzzle Assistant"
        >
          <Puzzle 
            className="w-7 h-7 text-white group-hover:scale-110 transition-transform" 
            style={{
              filter: 'drop-shadow(0 0 8px rgba(255,255,255,0.8))',
              animation: 'pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite'
            }}
          />
          <div 
            className="absolute inset-0 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
            style={{
              background: 'radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 70%)',
              animation: 'ping 1.5s cubic-bezier(0, 0, 0.2, 1) infinite'
            }}
          />
        </button>
      </SheetTrigger>
      
      <SheetContent 
        side="right" 
        className="w-full sm:max-w-lg p-0 overflow-hidden"
        style={{
          backgroundColor: 'hsl(var(--background))',
          borderLeft: '1px solid hsl(var(--border))',
        }}
      >
        <SheetHeader 
          className="px-6 py-4 border-b" 
          style={{ 
            borderColor: 'hsl(var(--border))',
            background: 'linear-gradient(135deg, hsl(280, 100%, 60% / 0.1), hsl(220, 100%, 60% / 0.1))'
          }}
        >
          <SheetTitle className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-full flex items-center justify-center"
              style={{
                background: 'linear-gradient(135deg, hsl(280, 100%, 60%), hsl(220, 100%, 60%))',
                boxShadow: '0 0 20px hsl(280, 100%, 60% / 0.4)',
              }}
            >
              <Puzzle className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-bold" style={{ color: 'hsl(var(--foreground))' }}>
                Puzzle Assistant
              </h2>
              <p className="text-xs font-normal" style={{ color: 'hsl(var(--muted-foreground))' }}>
                Sempre contigo
              </p>
            </div>
          </SheetTitle>
        </SheetHeader>
        <PuzzleAssistantChat />
      </SheetContent>
    </Sheet>
  );
}
