import MGMCoordinationDashboard from '@/components/coordenacao/MGMCoordinationDashboard';

export default function MGMCoordination() {
  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: 'hsl(var(--background))' }}>
      <div className="max-w-7xl mx-auto">
        <MGMCoordinationDashboard />
      </div>
    </div>
  );
}
