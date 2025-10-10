import { AlertTriangle, TrendingDown, TrendingUp } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';

interface KMarginWarningProps {
  kValue: number;
}

export function KMarginWarning({ kValue }: KMarginWarningProps) {
  if (kValue >= 10 && kValue <= 25) {
    return null; // No warning needed for optimal range
  }

  if (kValue < 10) {
    return (
      <Alert className="border-yellow-200 bg-yellow-50">
        <TrendingDown className="h-4 w-4 text-yellow-600" />
        <AlertDescription className="text-gray-900">
          <strong>Atenção:</strong> Margem baixa (K={kValue}) pode reduzir sua comissão. 
          Considere aumentar para otimizar o resultado.
        </AlertDescription>
      </Alert>
    );
  }

  if (kValue > 25) {
    return (
      <Alert className="border-red-200 bg-red-50">
        <TrendingUp className="h-4 w-4 text-red-600" />
        <AlertDescription className="text-gray-900">
          <strong>Atenção:</strong> Margem elevada (K={kValue}) pode comprometer competitividade. 
          Verifique se o valor está adequado ao mercado.
        </AlertDescription>
      </Alert>
    );
  }

  return null;
}

interface OptimalRangeIndicatorProps {
  kValue: number;
}

export function OptimalRangeIndicator({ kValue }: OptimalRangeIndicatorProps) {
  const isOptimal = kValue >= 10 && kValue <= 25;
  
  return (
    <div className="flex items-center gap-2 text-sm">
      <div className={`w-2 h-2 rounded-full ${
        isOptimal ? 'bg-green-500' : 'bg-yellow-500'
      }`} />
      <span className={isOptimal ? 'text-green-700' : 'text-yellow-700'}>
        {isOptimal ? 'Faixa ideal (10-25)' : 'Fora da faixa ideal (10-25)'}
      </span>
    </div>
  );
}