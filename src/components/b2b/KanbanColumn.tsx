import { ReactNode, DragEvent } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

interface KanbanColumnProps {
  title: string;
  color: string;
  items: any[];
  onItemClick: (item: any) => void;
  onDrop: (itemId: string) => void;
  renderItem: (item: any) => ReactNode;
  canDrop: boolean;
}

export function KanbanColumn({ 
  title, 
  color, 
  items, 
  onItemClick, 
  onDrop, 
  renderItem,
  canDrop
}: KanbanColumnProps) {
  const handleDragOver = (e: DragEvent) => {
    if (!canDrop) return;
    e.preventDefault();
  };

  const handleDrop = (e: DragEvent) => {
    if (!canDrop) return;
    e.preventDefault();
    const itemId = e.dataTransfer.getData('text/plain');
    if (itemId) {
      onDrop(itemId);
    }
  };

  const handleDragStart = (e: DragEvent, item: any) => {
    e.dataTransfer.setData('text/plain', item.id);
  };

  return (
    <div 
      className="min-h-[200px] p-2 border-2 border-dashed border-muted rounded-lg transition-colors hover:border-muted-foreground/50"
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="flex items-center gap-2 mb-3">
        <div className={`w-3 h-3 rounded-full ${color}`} />
        <h3 className="font-medium text-sm">{title}</h3>
        <Badge variant="outline" className="text-xs">
          {items.length}
        </Badge>
      </div>
      
      <div className="space-y-2">
        {items.map((item) => (
          <div
            key={item.id}
            draggable={canDrop}
            onDragStart={(e) => handleDragStart(e, item)}
            onClick={() => onItemClick(item)}
            className={`${canDrop ? 'cursor-move' : 'cursor-pointer'}`}
          >
            {renderItem(item)}
          </div>
        ))}
        
        {items.length === 0 && (
          <div className="text-center text-muted-foreground text-sm py-8">
            Nenhum item nesta coluna
          </div>
        )}
      </div>
    </div>
  );
}