import { Box } from '@react-three/drei';
import { useGameStore } from '../store/gameStore';

export function RedFrame() {
  const width = 14;
  const depth = 14;
  const thickness = 0.4;
  const height = 0.02; // Flat painted line
  
  const yPos = 0.01;
  const redColor = "#d32f2f";
  const blueColor = "#1976d2";
  
  const { isPenaltyMode, penaltyPhase } = useGameStore();
  const isDark = isPenaltyMode;

  return (
    <group position={[0, yPos, 0]}>
      {/* Outer Rectangle Lines */}
      {/* Top Edge (Red) */}
      <Box args={[width, height, thickness]} position={[0, 0, -depth / 2]}>
        <meshStandardMaterial color={redColor} emissive={redColor} emissiveIntensity={isDark ? 0.5 : 0} />
      </Box>
      {/* Bottom Edge (Blue, from bottom-left corner) */}
      <Box args={[width, height, thickness]} position={[0, 0, depth / 2]}>
        <meshStandardMaterial color={blueColor} emissive={blueColor} emissiveIntensity={isDark ? 0.5 : 0} />
      </Box>
      {/* Left Edge (Blue, from bottom-left corner) */}
      <Box args={[thickness, height, depth - thickness*2]} position={[-width / 2, 0, 0]}>
        <meshStandardMaterial color={blueColor} emissive={blueColor} emissiveIntensity={isDark ? 0.5 : 0} />
      </Box>
      {/* Right Edge (Red) */}
      <Box args={[thickness, height, depth - thickness*2]} position={[width / 2, 0, 0]}>
        <meshStandardMaterial color={redColor} emissive={redColor} emissiveIntensity={isDark ? 0.5 : 0} />
      </Box>

      {/* Diagonal / Inner Bracing depending on how we interpret the red lines inside */}
      
      {/* Diagonal 1 - Connects ends of bottom-left white shape (Make this blue too) */}
      {(() => {
        const startX = -7;
        const startZ = 3;
        const endX = -3;
        const endZ = 7;
        
        const dx = endX - startX;
        const dz = endZ - startZ;
        const length = Math.sqrt(dx*dx + dz*dz) + thickness;
        const angle = Math.atan2(dz, dx);
        const cx = (startX + endX) / 2;
        const cz = (startZ + endZ) / 2;
        
        return (
          <Box args={[length, height, thickness]} position={[cx, 0, cz]} rotation={[0, -angle, 0]}>
            <meshStandardMaterial color={blueColor} emissive={blueColor} emissiveIntensity={isDark ? 0.5 : 0} />
          </Box>
        );
      })()}

      {/* Diagonal 2 - Connects ends of top-right white shape (Red) */}
      {(() => {
        const startX = 3;
        const startZ = -7;
        const endX = 7;
        const endZ = -3;
        
        const dx = endX - startX;
        const dz = endZ - startZ;
        const length = Math.sqrt(dx*dx + dz*dz) + thickness;
        const angle = Math.atan2(dz, dx);
        const cx = (startX + endX) / 2;
        const cz = (startZ + endZ) / 2;
        
        return (
          <Box args={[length, height, thickness]} position={[cx, 0, cz]} rotation={[0, -angle, 0]}>
            <meshStandardMaterial color={redColor} emissive={redColor} emissiveIntensity={isDark ? 0.5 : 0} />
          </Box>
        );
      })()}
    </group>
  );
}
