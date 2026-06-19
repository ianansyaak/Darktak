import { useFrame, useThree } from '@react-three/fiber';
import { useRef, useEffect } from 'react';
import * as THREE from 'three';
import { Cylinder, Sphere } from '@react-three/drei';
import { playerStore } from '../store';
import { useGameStore } from '../store/gameStore';

function lerpAngle(a: number, b: number, t: number) {
  let delta = b - a;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return a + delta * t;
}

export function Guard() {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const spotLightRef = useRef<THREE.SpotLight>(null);
  const lanternRef = useRef<THREE.Mesh>(null);
  const lightTargetRef = useRef<THREE.Object3D>(null);
  
  const { scene } = useThree();
  const isPenaltyMode = useGameStore(s => s.isPenaltyMode);

  useEffect(() => {
    if (spotLightRef.current) {
        scene.add(spotLightRef.current.target);
    }
    return () => {
        if (spotLightRef.current) {
            scene.remove(spotLightRef.current.target);
        }
    }
  }, [scene]);

  // We no longer need these static patrol coordinates
  // Instead, the Guard will smoothly follow a parameterized curve along the L-wall

  useFrame((state, delta) => {
    if (!groupRef.current || !bodyRef.current || !leftArm.current || !rightArm.current || !leftLeg.current || !rightLeg.current || !spotLightRef.current) return;
    
    const t = state.clock.getElapsedTime();
    
    // Player diagonal logic
    const v = playerStore.position.x + playerStore.position.z;
    let targetX, targetZ;

    if (v > 0) {
      // Player on +v side (towards top-right): Guard moves towards right edge
      const tParam = Math.min(1, v / 14); 
      targetX = -6.8 + tParam * 4.2; // Move slightly inward from bounds
      targetZ = 6.8;
    } else {
      // Player on -v side (towards bottom-left): Guard moves towards left edge
      const tParam = Math.max(0, Math.min(1, -v / 14));
      targetX = -6.8;
      targetZ = 6.8 - tParam * 4.2; 
    }
    
    // Smoothly interpolate guard towards the target coordinate
    const guardPos = groupRef.current.position;
    const velX = targetX - guardPos.x;
    const velZ = targetZ - guardPos.z;
    guardPos.x += velX * 4 * delta;
    guardPos.z += velZ * 4 * delta;

    playerStore.lampPosition.x = guardPos.x;
    playerStore.lampPosition.y = guardPos.y;
    playerStore.lampPosition.z = guardPos.z;

    const dx = playerStore.position.x - groupRef.current.position.x;
    const dz = playerStore.position.z - groupRef.current.position.z;
    const targetAngle = Math.atan2(dx, dz);
    groupRef.current.rotation.y = lerpAngle(groupRef.current.rotation.y, targetAngle, 8 * delta);

    // Transparency: independent occlusion check
    let occludes = false;
    const Cx = state.camera.position.x;
    const Cz = state.camera.position.z;
    const Px = playerStore.position.x;
    const Pz = playerStore.position.z;
    const steps = 15;
    for (let i = 0; i <= steps; i++) {
        const tx = Cx + (Px - Cx) * (i / steps);
        const tz = Cz + (Pz - Cz) * (i / steps);
        if (Math.abs(tx - guardPos.x) < 1.0 && Math.abs(tz - guardPos.z) < 1.0) {
            occludes = true;
            break;
        }
    }

    const targetOpacity = occludes ? 0.3 : 1.0;
    groupRef.current.traverse((child) => {
      if (child instanceof THREE.Mesh && child.material) {
        if (!child.material.transparent) {
            child.material.transparent = true;
            child.material.needsUpdate = true;
        }
        child.material.opacity += (targetOpacity - child.material.opacity) * 10 * delta;
      }
    });

    // 2. Aim spotlight exactly at the player's position
    spotLightRef.current.target.position.set(playerStore.position.x, 0.5, playerStore.position.z);
    spotLightRef.current.target.updateMatrixWorld();

    if (rightArm.current) {
        // Find position of player relative to the lantern
        let worldPlayerInfo = new THREE.Vector3(playerStore.position.x, 0.5, playerStore.position.z);
        rightArm.current.lookAt(worldPlayerInfo);
    }

    // 3. Animations (Walking)
    const speedOut = Math.sqrt(velX*velX + velZ*velZ);
    const isMoving = speedOut > 0.1;
    
    const walkSpeed = 12;
    const walkAmp = Math.min(0.5, speedOut); 

    if (isMoving) {
      leftArm.current.rotation.x = Math.sin(t * walkSpeed) * walkAmp;
      leftLeg.current.rotation.x = Math.sin(t * walkSpeed + Math.PI) * walkAmp;
      rightLeg.current.rotation.x = Math.sin(t * walkSpeed) * walkAmp;
    } else {
      leftArm.current.rotation.x = lerpAngle(leftArm.current.rotation.x, 0, 10 * delta);
      leftLeg.current.rotation.x = lerpAngle(leftLeg.current.rotation.x, 0, 10 * delta);
      rightLeg.current.rotation.x = lerpAngle(rightLeg.current.rotation.x, 0, 10 * delta);
    }
  });

  if (isPenaltyMode) return null;

  return (
      <group ref={groupRef} position={[-6, 4, 8]}>
        <group ref={bodyRef} position={[0, 0.9, 0]}>
          {/* Torso */}
          <Cylinder args={[0.2, 0.2, 1.0]} position={[0, 0, 0]} castShadow>
            <meshStandardMaterial color="#1976d2" />
          </Cylinder>
          {/* Head */}
          <Sphere args={[0.2]} position={[0, 0.7, 0]} castShadow>
            <meshStandardMaterial color="#1976d2" />
          </Sphere>
          
          {/* Arms */}
          <group position={[-0.3, 0.4, 0]} ref={leftArm}>
            <Cylinder args={[0.06, 0.06, 0.8]} position={[0, -0.4, 0]} castShadow>
              <meshStandardMaterial color="#1976d2" />
            </Cylinder>
          </group>
          <group position={[0.3, 0.4, 0]} ref={rightArm}>
            <Cylinder args={[0.06, 0.06, 0.8]} position={[0, 0, 0.4]} rotation={[Math.PI / 2, 0, 0]} castShadow>
              <meshStandardMaterial color="#1976d2" />
            </Cylinder>
            
            {/* Lantern holding */}
            <mesh position={[0, 0, 0.85]} ref={lanternRef} castShadow={false}>
              <boxGeometry args={[0.15, 0.2, 0.15]} />
              <meshStandardMaterial color="yellow" emissive="yellow" emissiveIntensity={0.5} />
              
              <spotLight
                ref={spotLightRef}
                position={[0, 0, 0.2]}
                angle={0.20}
                penumbra={0.2}
                intensity={400}
                castShadow
                distance={60}
                decay={1.2}
                color="#ffebbb"
                shadow-mapSize={[1024, 1024]}
                shadow-bias={-0.0001}
              />
            </mesh>
          </group>
          
          {/* Legs */}
          <group position={[-0.1, -0.45, 0]} ref={leftLeg}>
            <Cylinder args={[0.08, 0.08, 0.9]} position={[0, -0.45, 0]} castShadow>
              <meshStandardMaterial color="#115293" />
            </Cylinder>
          </group>
          <group position={[0.1, -0.45, 0]} ref={rightLeg}>
            <Cylinder args={[0.08, 0.08, 0.9]} position={[0, -0.45, 0]} castShadow>
              <meshStandardMaterial color="#115293" />
            </Cylinder>
          </group>
        </group>
      </group>
  );
}
