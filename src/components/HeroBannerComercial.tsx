
import { Rocket, Target, Zap, Trophy } from 'lucide-react';

export function HeroBannerComercial() {
  return (
    <div 
      className="relative overflow-hidden rounded-2xl mb-8 animate-fade-in"
      style={{ 
        background: 'linear-gradient(135deg, hsl(220, 90%, 20%) 0%, hsl(280, 70%, 25%) 100%)',
        boxShadow: '0 10px 40px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
      }}
    >
      {/* Animated Background Particles */}
      <div className="absolute inset-0 opacity-30">
        <div className="absolute top-[20%] left-[10%] w-2 h-2 bg-white rounded-full animate-pulse" style={{ animationDelay: '0s' }}></div>
        <div className="absolute top-[40%] left-[30%] w-1.5 h-1.5 bg-white rounded-full animate-pulse" style={{ animationDelay: '0.5s' }}></div>
        <div className="absolute top-[60%] left-[50%] w-2 h-2 bg-white rounded-full animate-pulse" style={{ animationDelay: '1s' }}></div>
        <div className="absolute top-[30%] left-[70%] w-1.5 h-1.5 bg-white rounded-full animate-pulse" style={{ animationDelay: '1.5s' }}></div>
        <div className="absolute top-[80%] left-[90%] w-2 h-2 bg-white rounded-full animate-pulse" style={{ animationDelay: '2s' }}></div>
      </div>
      
      {/* Geometric Shapes */}
      <div className="absolute inset-0 overflow-hidden">
        <div 
          className="absolute top-1/2 left-0 w-64 h-64 opacity-10 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.4) 0%, transparent 70%)' }}
        ></div>
        <div 
          className="absolute top-0 right-0 w-96 h-96 opacity-10 rounded-full blur-3xl"
          style={{ background: 'radial-gradient(circle, rgba(255,255,255,0.3) 0%, transparent 70%)' }}
        ></div>
      </div>
      
      <div className="relative z-10 text-center py-12 px-8">
        {/* Icons Row */}
        <div className="flex justify-center items-center gap-4 mb-6">
          <div 
            className="p-3 rounded-xl transition-transform hover:scale-110"
            style={{
              background: 'rgba(255,255,255,0.1)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <Rocket className="w-6 h-6 text-white animate-pulse" />
          </div>
          <div 
            className="p-3 rounded-xl transition-transform hover:scale-110"
            style={{
              background: 'rgba(255,255,255,0.1)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <Target className="w-6 h-6 text-white animate-pulse" style={{ animationDelay: '0.5s' }} />
          </div>
          <div 
            className="p-3 rounded-xl transition-transform hover:scale-110"
            style={{
              background: 'rgba(255,255,255,0.1)',
              backdropFilter: 'blur(10px)',
              boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
            }}
          >
            <Zap className="w-6 h-6 text-white animate-pulse" style={{ animationDelay: '1s' }} />
          </div>
        </div>
        
        {/* Main Title */}
        <h1 
          className="text-4xl md:text-5xl font-bold mb-4 animate-fade-in"
          style={{ 
            color: 'white',
            textShadow: '0 2px 20px rgba(255,255,255,0.3), 0 0 40px rgba(255,255,255,0.2)',
          }}
        >
          🚀 Bem-vindo, Campeão Comercial!
        </h1>
        
        {/* Subtitle */}
        <p 
          className="text-xl md:text-2xl font-medium mb-2 animate-fade-in"
          style={{ 
            color: 'rgba(255,255,255,0.9)',
            animationDelay: '0.2s'
          }}
        >
          Cada contacto é uma vitória. Cada vitória é energia em movimento.
        </p>
        
        {/* Trophy Icon */}
        <div className="flex justify-center mt-4">
          <Trophy 
            className="w-8 h-8 animate-pulse" 
            style={{ 
              color: 'gold',
              filter: 'drop-shadow(0 0 12px rgba(255,215,0,0.8))'
            }} 
          />
        </div>
      </div>
    </div>
  );
}
