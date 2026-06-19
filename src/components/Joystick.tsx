import { useEffect, useRef, useState } from 'react';
import { Zap, Play } from 'lucide-react';
import { playerStore } from '../store';

export function Joystick() {
  const baseRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(false);
  const activePointerId = useRef<number | null>(null);

  useEffect(() => {
    const handleUp = (e: PointerEvent) => {
      if (activePointerId.current !== null && e.pointerId !== activePointerId.current) return;
      setActive(false);
      activePointerId.current = null;
      playerStore.movement = { x: 0, y: 0 };
      if (stickRef.current) {
        stickRef.current.style.transform = `translate(0px, 0px)`;
        stickRef.current.style.transition = `transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275)`;
      }
    };
    
    // Instead of touchend, we can just rely on pointerup and pointercancel
    window.addEventListener('pointerup', handleUp);
    window.addEventListener('pointercancel', handleUp);
    return () => {
      window.removeEventListener('pointerup', handleUp);
      window.removeEventListener('pointercancel', handleUp);
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent) => {
    if (activePointerId.current !== null) return;
    
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    activePointerId.current = e.pointerId;
    setActive(true);
    if (stickRef.current) {
      stickRef.current.style.transition = 'none';
    }
    updateStick(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (active && activePointerId.current === e.pointerId) {
      updateStick(e.clientX, e.clientY);
    }
  };

  const updateStick = (clientX: number, clientY: number) => {
    if (!baseRef.current || !stickRef.current) return;
    const rect = baseRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    
    let dx = clientX - centerX;
    let dy = clientY - centerY;
    
    const maxDistance = rect.width / 2;
    const distance = Math.sqrt(dx * dx + dy * dy);
    
    if (distance > maxDistance) {
      dx = (dx / distance) * maxDistance;
      dy = (dy / distance) * maxDistance;
    }
    
    stickRef.current.style.transform = `translate(${dx}px, ${dy}px)`;
    
    // Normalize to -1 to 1
    playerStore.movement = { 
      x: dx / maxDistance, 
      y: dy / maxDistance 
    };
  };

  return (
    <>
      <div className="absolute bottom-12 right-12 flex items-center gap-4 z-50 pointer-events-none">
        {/* Action Button: Dive / Jump */}
        <button
          className="w-16 h-16 bg-white/20 backdrop-blur-md rounded-full border-2 border-white/50 shadow-lg flex items-center justify-center text-white active:bg-white/40 active:scale-95 transition-all pointer-events-auto touch-none"
          onPointerDown={(e) => { 
            e.stopPropagation(); 
            e.preventDefault();
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            playerStore.triggerDive(); 
          }}
        >
          <Play className="w-6 h-6 transform rotate-90 fill-current" />
        </button>

        {/* Action Button: Roll */}
        <button
          className="w-16 h-16 bg-white/10 backdrop-blur-md rounded-full border-2 border-white/20 shadow-xl flex items-center justify-center text-white active:bg-white/40 active:scale-95 transition-colors pointer-events-auto touch-none"
          onPointerDown={(e) => { 
            e.stopPropagation(); 
            (e.target as HTMLElement).setPointerCapture(e.pointerId);
            playerStore.triggerRoll(); 
          }}
        >
          <Zap className="w-6 h-6 fill-white text-white" />
        </button>
      </div>

      <div className="absolute bottom-12 left-12 flex items-center gap-6 z-50 pointer-events-none">
        {/* Joystick */}
        <div 
          className="w-32 h-32 bg-white/10 rounded-full border-2 border-white/20 backdrop-blur-md touch-none cursor-pointer shadow-xl flex items-center justify-center p-2 pointer-events-auto"
          ref={baseRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
        >
          <div 
            className="w-14 h-14 bg-white/40 rounded-full shadow-[0_4px_12px_rgba(0,0,0,0.3)] touch-none pointer-events-none"
            style={{ transformOrigin: 'center center' }}
            ref={stickRef} 
          />
        </div>
      </div>
    </>
  );
}
