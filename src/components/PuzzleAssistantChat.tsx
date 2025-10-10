import { useState, useRef, useEffect, KeyboardEvent } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
}

export function PuzzleAssistantChat() {
  const { profile } = useAuth();
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      role: 'assistant',
      content: `Puzzle Assistant — sempre contigo 🧩\n\nEstou aqui para responder às tuas perguntas sobre registos, rede MGM, Puzzle Mágico${profile?.role === 'kam' || profile?.role === 'coordenacao' || profile?.role === 'direcao' ? ', CRM B2B' : ''} e muito mais.\n\nPergunta-me o que quiseres saber!`,
      timestamp: new Date(),
    }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollAreaRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    if (scrollAreaRef.current) {
      const scrollContainer = scrollAreaRef.current.querySelector('[data-radix-scroll-area-viewport]');
      if (scrollContainer) {
        scrollContainer.scrollTop = scrollContainer.scrollHeight;
      }
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('puzzle-assistant', {
        body: { 
          message: input,
          userRole: profile?.role || 'comercial',
          userId: profile?.user_id
        }
      });

      if (error) throw error;

      const assistantMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: data.response || 'Desculpa, não consegui processar a tua pergunta.',
        timestamp: new Date(),
      };

      setMessages(prev => [...prev, assistantMessage]);
    } catch (error) {
      console.error('Error calling puzzle-assistant:', error);
      
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: 'Desculpa, ocorreu um erro ao processar a tua pergunta. Tenta novamente.',
        timestamp: new Date(),
      };
      
      setMessages(prev => [...prev, errorMessage]);
      toast.error('Erro ao comunicar com o Puzzle Assistant');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyPress = (e: KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-120px)]">
      <ScrollArea ref={scrollAreaRef} className="flex-1 px-6 py-4">
        <div className="space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  message.role === 'user'
                    ? 'rounded-br-none'
                    : 'rounded-bl-none'
                }`}
                style={{
                  backgroundColor: message.role === 'user' 
                    ? 'hsl(var(--primary))' 
                    : 'hsl(var(--muted))',
                  color: message.role === 'user'
                    ? 'hsl(var(--primary-foreground))'
                    : 'hsl(var(--foreground))',
                  boxShadow: message.role === 'user'
                    ? '0 2px 8px hsl(var(--primary) / 0.3)'
                    : '0 2px 8px hsl(var(--muted) / 0.5)',
                }}
              >
                <p className="text-sm whitespace-pre-wrap leading-relaxed">{message.content}</p>
                <p 
                  className="text-xs mt-2 opacity-70"
                  style={{
                    color: message.role === 'user'
                      ? 'hsl(var(--primary-foreground))'
                      : 'hsl(var(--muted-foreground))'
                  }}
                >
                  {message.timestamp.toLocaleTimeString('pt-PT', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                  })}
                </p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div
                className="max-w-[80%] rounded-2xl rounded-bl-none px-4 py-3 flex items-center gap-2"
                style={{
                  backgroundColor: 'hsl(var(--muted))',
                  color: 'hsl(var(--foreground))',
                }}
              >
                <Loader2 className="w-4 h-4 animate-spin" />
                <span className="text-sm">A pensar...</span>
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div 
        className="border-t px-6 py-4"
        style={{ borderColor: 'hsl(var(--border))' }}
      >
        <div className="flex items-center gap-2">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Pergunta algo ao Puzzle Assistant..."
            disabled={isLoading}
            className="flex-1"
            style={{
              backgroundColor: 'hsl(var(--background))',
              borderColor: 'hsl(var(--border))',
            }}
          />
          <Button
            onClick={handleSend}
            disabled={!input.trim() || isLoading}
            size="icon"
            style={{
              background: input.trim() && !isLoading
                ? 'linear-gradient(135deg, hsl(280, 100%, 60%), hsl(220, 100%, 60%))'
                : 'hsl(var(--muted))',
              color: 'white',
            }}
          >
            {isLoading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
