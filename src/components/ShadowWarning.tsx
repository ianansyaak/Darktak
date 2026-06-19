import { useEffect, useState } from 'react';
import { playerStore } from '../store';
import { useGameStore } from '../store/gameStore';

export function ShadowWarning() {
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const shadowOverlapPercent = useGameStore(s => s.shadowOverlapPercent);
  const isPenaltyMode = useGameStore(s => s.isPenaltyMode);

  useEffect(() => {
    let frame: number;
    
    const update = () => {
      const timer = playerStore.shadowTimer;
      if (timer > 0) {
        setTimeLeft(Math.max(0, 5 - timer));
      } else {
        setTimeLeft(null);
      }
      frame = requestAnimationFrame(update);
    };
    
    frame = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frame);
  }, []);

  if (isPenaltyMode) return null;

  return (
    <>
      {/* Existing Shadow Warning for Player's own out-of-shadow timer */}
      {timeLeft !== null && (
        <div className="absolute top-6 right-6 pointer-events-none z-50">
          <div className="relative w-16 h-16 rounded-full bg-black/60 border-2 border-red-500/50 backdrop-blur-md flex items-center justify-center shadow-[0_0_20px_rgba(239,68,68,0.4)]">
            {/* SVG Clock Face */}
            <svg className="w-full h-full" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="45" fill="rgba(239, 68, 68, 0.1)" />
              <line x1="50" y1="5" x2="50" y2="15" stroke="rgba(239, 68, 68, 0.6)" strokeWidth="4" />
              <line x1="50" y1="95" x2="50" y2="85" stroke="rgba(239, 68, 68, 0.6)" strokeWidth="4" />
              <line x1="5" y1="50" x2="15" y2="50" stroke="rgba(239, 68, 68, 0.6)" strokeWidth="4" />
              <line x1="95" y1="50" x2="85" y2="50" stroke="rgba(239, 68, 68, 0.6)" strokeWidth="4" />
              <line 
                x1="50" y1="50" x2="50" y2="15" 
                stroke="#ffffff" strokeWidth="4" strokeLinecap="round"
                style={{ 
                  transform: `rotate(${((5 - timeLeft) / 5) * 360}deg)`, 
                  transformOrigin: '50px 50px',
                  transition: 'transform 0.1s linear'
                }}
              />
              <circle cx="50" cy="50" r="4" fill="#ffffff" />
            </svg>
            <span className="absolute animate-ping w-full h-full rounded-full border-2 border-red-500/30"></span>
          </div>
        </div>
      )}

      {/* 35% Overlap Warning */}
      {shadowOverlapPercent >= 35 && (
        <div className="absolute top-24 right-6 pointer-events-none z-50 animate-pulse">
           <div className="bg-red-600/80 backdrop-blur-md border-2 border-red-400 text-white font-bold px-4 py-2 rounded-lg shadow-[0_0_15px_rgba(239,68,68,0.8)]">
              ⚠️ THREAT: {Math.round(shadowOverlapPercent)}%
           </div>
        </div>
      )}
    </>
  );
}
