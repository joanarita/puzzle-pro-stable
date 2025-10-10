import MGMGlobalDashboard from '@/components/direction/MGMGlobalDashboard';

export default function MGMDirection() {
  return (
    <div className="min-h-screen p-6" style={{ backgroundColor: 'hsl(var(--background))' }}>
      <div className="max-w-7xl mx-auto">
        <MGMGlobalDashboard />
      </div>
    </div>
  );
}
