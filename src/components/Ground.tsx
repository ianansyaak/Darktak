import { Box } from '@react-three/drei';

export function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow position={[0, -0.05, 0]}>
      <planeGeometry args={[100, 100]} />
      <meshStandardMaterial color="#2d3036" roughness={0.9} />
    </mesh>
  );
}
