import { Cylinder, Sphere } from '@react-three/drei';

interface ScaleFigureProps {
  position: [number, number, number];
}

export function ScaleFigure({ position }: ScaleFigureProps) {
  // Simple "stick figure" geometry for scale referencing
  // Average human height ~ 1.8 units
  return (
    <group position={position}>
      {/* Body / Torso */}
      <Cylinder args={[0.2, 0.2, 1.0]} position={[0, 0.9, 0]} castShadow>
        <meshStandardMaterial color="#888" />
      </Cylinder>
      {/* Legs */}
      <Cylinder args={[0.08, 0.08, 0.9]} position={[-0.1, 0.45, 0]} castShadow>
        <meshStandardMaterial color="#555" />
      </Cylinder>
      <Cylinder args={[0.08, 0.08, 0.9]} position={[0.1, 0.45, 0]} castShadow>
        <meshStandardMaterial color="#555" />
      </Cylinder>
      {/* Head */}
      <Sphere args={[0.2]} position={[0, 1.6, 0]} castShadow>
        <meshStandardMaterial color="#aaa" />
      </Sphere>
      {/* Arms */}
      <Cylinder args={[0.06, 0.06, 0.8]} position={[-0.3, 1.0, 0]} rotation={[0, 0, 0.2]} castShadow>
        <meshStandardMaterial color="#888" />
      </Cylinder>
      <Cylinder args={[0.06, 0.06, 0.8]} position={[0.3, 1.0, 0]} rotation={[0, 0, -0.2]} castShadow>
        <meshStandardMaterial color="#888" />
      </Cylinder>
    </group>
  );
}
