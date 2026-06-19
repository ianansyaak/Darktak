import { Box } from '@react-three/drei';
import { useRef, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { playerStore } from '../store';

type BoxDef = {
  pos: [number, number, number];
  size: [number, number, number];
};

interface LWallProps {
  position: [number, number, number];
  rotation?: [number, number, number];
  color?: string;
  boxes: BoxDef[];
}

export function LWall({ position, rotation = [0, 0, 0], color = '#f0f0f0', boxes }: LWallProps) {
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.7, metalness: 0.1, transparent: true }), [color]);

  useFrame((state, delta) => {
    // Check if THIS specific wall blocks the camera's view of the player
    let occludes = false;
    const Cx = state.camera.position.x;
    const Cz = state.camera.position.z;
    const Px = playerStore.position.x;
    const Pz = playerStore.position.z;

    const steps = 15;
    for (let i = 0; i <= steps; i++) {
        const tx = Cx + (Px - Cx) * (i / steps);
        const tz = Cz + (Pz - Cz) * (i / steps);
        
        for (const box of boxes) {
            const minX = box.pos[0] - box.size[0]/2 - 0.5;
            const maxX = box.pos[0] + box.size[0]/2 + 0.5;
            const minZ = box.pos[2] - box.size[2]/2 - 0.5;
            const maxZ = box.pos[2] + box.size[2]/2 + 0.5;
            if (tx >= minX && tx <= maxX && tz >= minZ && tz <= maxZ) {
                occludes = true;
                break;
            }
        }
        if (occludes) break;
    }

    const targetOpacity = occludes ? 0.3 : 1.0;
    material.opacity += (targetOpacity - material.opacity) * 10 * delta;
  });

  return (
    <group position={position} rotation={rotation}>
      {boxes.map((box, i) => (
        <Box
          key={i}
          args={box.size}
          position={box.pos}
          castShadow
          receiveShadow
          material={material}
          onUpdate={(self) => {
            self.layers.set(1);
          }}
        />
      ))}
    </group>
  );
}

