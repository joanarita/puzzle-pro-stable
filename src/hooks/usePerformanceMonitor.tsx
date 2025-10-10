import { useEffect, useRef } from 'react';

interface PerformanceMetrics {
  component: string;
  renderTime: number;
  queryTime?: number;
  timestamp: string;
}

const PERFORMANCE_THRESHOLD = 200; // ms
const performanceLog: PerformanceMetrics[] = [];

export const usePerformanceMonitor = (componentName: string) => {
  const startTime = useRef<number>(Date.now());
  const queryStartTime = useRef<number | null>(null);

  useEffect(() => {
    const renderTime = Date.now() - startTime.current;
    
    const metrics: PerformanceMetrics = {
      component: componentName,
      renderTime,
      timestamp: new Date().toISOString()
    };

    performanceLog.push(metrics);

    // Log to console
    if (renderTime > PERFORMANCE_THRESHOLD) {
      console.warn(`⚠️ Performance Warning: ${componentName} renderizou em ${renderTime}ms (limite: ${PERFORMANCE_THRESHOLD}ms)`);
    } else {
      console.info(`✅ Performance OK: ${componentName} renderizou em ${renderTime}ms`);
    }

    // Keep only last 100 entries
    if (performanceLog.length > 100) {
      performanceLog.shift();
    }
  }, [componentName]);

  const measureQuery = <T,>(queryFn: () => Promise<T>, queryName: string): Promise<T> => {
    queryStartTime.current = Date.now();
    
    return queryFn().then(result => {
      const queryTime = Date.now() - (queryStartTime.current || 0);
      
      if (queryTime > PERFORMANCE_THRESHOLD) {
        console.warn(`⚠️ Query Lenta: ${componentName} - ${queryName} demorou ${queryTime}ms (limite: ${PERFORMANCE_THRESHOLD}ms)`);
        console.warn(`💡 Sugestão: Considerar adicionar índices no Supabase para otimizar esta query`);
      } else {
        console.info(`✅ Query OK: ${componentName} - ${queryName} demorou ${queryTime}ms`);
      }

      // Update the last metrics entry with query time
      if (performanceLog.length > 0) {
        performanceLog[performanceLog.length - 1].queryTime = queryTime;
      }

      return result;
    });
  };

  return { measureQuery };
};

// Export function to get performance metrics
export const getPerformanceMetrics = (): PerformanceMetrics[] => {
  return [...performanceLog];
};

// Export function to get slow components
export const getSlowComponents = (): PerformanceMetrics[] => {
  return performanceLog.filter(
    m => m.renderTime > PERFORMANCE_THRESHOLD || (m.queryTime && m.queryTime > PERFORMANCE_THRESHOLD)
  );
};

// Export function to get average render time by component
export const getAverageRenderTime = (componentName: string): number => {
  const componentMetrics = performanceLog.filter(m => m.component === componentName);
  if (componentMetrics.length === 0) return 0;
  
  const totalTime = componentMetrics.reduce((sum, m) => sum + m.renderTime, 0);
  return Math.round(totalTime / componentMetrics.length);
};

// Export function to clear metrics
export const clearPerformanceMetrics = (): void => {
  performanceLog.length = 0;
  console.info('🧹 Performance metrics cleared');
};
