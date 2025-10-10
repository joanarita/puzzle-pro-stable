// This hook is now replaced by useB2BParameters for better centralization
// Keeping for backward compatibility
import { useB2BParameters } from './useB2BParameters';

export const useDirectionParameters = () => {
  const { parameters, isLoading, error, getMaxPartnerMargin } = useB2BParameters();

  const getParameter = (key: string, defaultValue?: number) => {
    const param = parameters?.find(p => (p?.nome_parametro ?? '').toString() === key);
    return param?.valor ?? defaultValue;
  };

  return {
    parameters,
    isLoading,
    error,
    getParameter,
    getMaxPartnerMargin,
  };
};