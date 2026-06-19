import { useFrame } from '@react-three/fiber';
import { useGameStore } from '../store/gameStore';
import { playerStore } from '../store';
import { useRef } from 'react';

export function GameCollisions() {
  const lastScoreTime = useRef(0);

  const inBlueTriangle = (sx: number, sz: number) => {
    return sx >= -7 && sx <= -3 && sz >= 3 && sz <= 7 && (sz - sx >= 10);
  };

  const inRedTriangle = (sx: number, sz: number) => {
    return sx >= 3 && sx <= 7 && sz >= -7 && sz <= -3 && (sx - sz >= 10);
  };

  useFrame((state, delta) => {
    const game = useGameStore.getState();
    
    // Always tick time so replays and timeouts can be processed
    game.tickTime(delta);
    
    if (game.isPenaltyMode) {
      game.tickPenalty(delta);
      if (game.penaltyPhase === 'reveal') {
          // Check collision between lamp and field figure
          const lampX = game.penaltyLampPosition.x;
          const lampZ = game.penaltyLampPosition.z;
          const fieldX = game.penaltyRole === 'player' ? game.opponentPosition.x : game.playerPosition.x;
          const fieldZ = game.penaltyRole === 'player' ? game.opponentPosition.z : game.playerPosition.z;
          
          const dist = Math.sqrt((lampX - fieldX)**2 + (lampZ - fieldZ)**2);
          if (dist < 1.5) {
             useGameStore.setState({ penaltyHit: true });
          }
      }
      return;
    }
    
    if (!game.isGameActive) return;

    const t = state.clock.getElapsedTime();
    if (t - lastScoreTime.current < 2) return; // Cooldown after scoring

    const Px = game.playerPosition.x;
    const Pz = game.playerPosition.z;
    const PScale = game.playerDivingScale; // 0 to 1

    const Ox = game.opponentPosition.x;
    const Oz = game.opponentPosition.z;
    const OScale = game.opponentDivingScale;

    // Light position gives shadow
    const { x: Lx, y: Ly, z: Lz } = playerStore.lampPosition;
    const { x: OLx, y: OLy, z: OLz } = game.opponentLampPosition;
    const Py = 1.6;

    // Calculate Opponent Shadow (cast by opponent's lamp)
    const OSx = OLx + (Ox - OLx) * (OLy / (OLy - Py));
    const OSz = OLz + (Oz - OLz) * (OLy / (OLy - Py));

    // Calculate Player Shadow (cast by player's lamp)
    const PSx = Lx + (Px - Lx) * (Ly / (Ly - Py));
    const PSz = Lz + (Pz - Lz) * (Ly / (Ly - Py));

    // Check overlap of opponent hand proximity to player shadow
    // If opponent is closer than 4 units, calculate overlap percentage
    const oHandXP = Ox + Math.sin(game.opponentRotation) * 1.2;
    const oHandZP = Oz + Math.cos(game.opponentRotation) * 1.2;
    const distToPS = Math.sqrt((oHandXP - PSx)**2 + (oHandZP - PSz)**2);
    
    // Let's say shadow radius is ~2.0.
    // If distance is 2.0, overlap is 0%. If distance is 1.2, overlap is 100% (touch).
    // The warning triggers at 35% overlap.
    const maxDist = 2.5;
    const minDist = 1.2;
    if (distToPS < maxDist) {
        let percent = ((maxDist - distToPS) / (maxDist - minDist)) * 100;
        percent = Math.min(100, Math.max(0, percent));
        game.setShadowOverlapPercent(percent);
    } else {
        game.setShadowOverlapPercent(0);
    }

    // Hands reach approx 1.0m forward when diving
    
    // If player is diving deep (hands near ground)
    if (PScale > 0.8) {
      const pHandX = Px + Math.sin(game.playerRotation) * 1.2;
      const pHandZ = Pz + Math.cos(game.playerRotation) * 1.2;
      
      const distToOpponentShadow = Math.sqrt((pHandX - OSx)**2 + (pHandZ - OSz)**2);
      if (distToOpponentShadow < 1.2) {
        // Player touched opponent's shadow with hand!
        let points = 1;
        if (inRedTriangle(OSx, OSz)) { // foreign triangle
          points = 2;
        }
        game.addScore('player', points, OSx, OSz);
        lastScoreTime.current = t;
        return;
      }
    }

    // If opponent is diving deep
    if (OScale > 0.8) {
      const oHandX = Ox + Math.sin(game.opponentRotation) * 1.2;
      const oHandZ = Oz + Math.cos(game.opponentRotation) * 1.2;
      
      const distToPlayerShadow = Math.sqrt((oHandX - PSx)**2 + (oHandZ - PSz)**2);
      if (distToPlayerShadow < 1.2) {
        let points = 1;
        if (inBlueTriangle(PSx, PSz)) { // foreign triangle
          points = 2;
        }
        game.addScore('opponent', points, PSx, PSz);
        lastScoreTime.current = t;
        return;
      }
    }
  });

  return null;
}
