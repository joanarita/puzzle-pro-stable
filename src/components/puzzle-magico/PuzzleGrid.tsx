import { Lock, Sparkles } from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

interface PuzzlePiece {
  number: number;
  unlocked: boolean;
  unlockedAt?: string;
  sourceType?: string | null;
}

interface PuzzleGridProps {
  pieces: PuzzlePiece[];
}

const sourceTypeLabels: Record<string, string> = {
  comissao: "Comissão",
  missao: "Missão",
  campanha: "Campanha",
  bonus: "Bónus",
};

export function PuzzleGrid({ pieces }: PuzzleGridProps) {
  const getPieceColor = (number: number, unlocked: boolean) => {
    if (!unlocked) {
      return "bg-muted hover:bg-muted/80";
    }

    const colors = [
      "bg-gradient-to-br from-purple-500 to-pink-500",
      "bg-gradient-to-br from-blue-500 to-cyan-500",
      "bg-gradient-to-br from-green-500 to-emerald-500",
      "bg-gradient-to-br from-orange-500 to-red-500",
      "bg-gradient-to-br from-yellow-500 to-amber-500",
    ];

    return colors[(number - 1) % colors.length];
  };

  return (
    <div className="grid grid-cols-5 gap-3">
      {pieces.map((piece) => (
        <Tooltip key={piece.number}>
          <TooltipTrigger asChild>
              <div
                className={`
                  aspect-square rounded-lg flex flex-col items-center justify-center 
                  transition-all duration-300 cursor-default
                  ${getPieceColor(piece.number, piece.unlocked)}
                  ${piece.unlocked ? "shadow-lg animate-scale-in" : ""}
                `}
              >
                {piece.unlocked ? (
                  <>
                    <Sparkles className="w-6 h-6 text-white mb-1" />
                    <span className="text-sm text-white font-medium">{piece.number}</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-6 h-6 text-muted-foreground mb-1" />
                    <span className="text-sm text-muted-foreground font-medium">
                      {piece.number}
                    </span>
                  </>
                )}
              </div>
            </TooltipTrigger>
            {piece.unlocked && piece.unlockedAt && (
              <TooltipContent>
                <div className="text-sm">
                  <p className="font-medium">
                    {piece.sourceType && sourceTypeLabels[piece.sourceType]}
                  </p>
                  <p className="text-muted-foreground">
                    {format(new Date(piece.unlockedAt), "dd/MM/yyyy HH:mm", {
                      locale: ptBR,
                    })}
                  </p>
                </div>
              </TooltipContent>
            )}
        </Tooltip>
      ))}
    </div>
  );
}
