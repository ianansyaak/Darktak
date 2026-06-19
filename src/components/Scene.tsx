import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Sky, Environment, ContactShadows, Grid } from '@react-three/drei';
import { Suspense, useRef, useEffect } from 'react';
import { Ground } from './Ground';
import { LWall } from './LWall';
import { RedFrame } from './RedFrame';
import { ScaleFigure } from './ScaleFigure';

import { Player } from './Player';
import { Opponent } from './Opponent';
import { Guard } from './Guard';
import { OpponentGuard } from './OpponentGuard';
import { GameCollisions } from './GameCollisions';
import { CinematicCamera } from './CinematicCamera';
import { useGameStore } from '../store/gameStore';
import * as THREE from 'three';

function PenaltySpotlight() {
  const { isPenaltyMode, penaltyPhase, penaltyLampPosition, penaltyRole } = useGameStore();
  const spotlightRef = useRef<THREE.SpotLight>(null);
  const { scene } = useThree();

  useEffect(() => {
    if (spotlightRef.current) {
        scene.add(spotlightRef.current.target);
    }
    return () => {
        if (spotlightRef.current) scene.remove(spotlightRef.current.target);
    }
  }, [scene]);

  useFrame(() => {
      if (!spotlightRef.current) return;
      spotlightRef.current.target.position.set(penaltyLampPosition.x, 0, penaltyLampPosition.z);
      // Determine origin based on penaltyRole
      const lx = penaltyRole === 'player' ? -7 : 7;
      const lz = penaltyRole === 'player' ? 6.5 : -6.5;
      spotlightRef.current.position.set(lx, 6, lz);
  });

  if (!isPenaltyMode) return null;

  const showLight = isPenaltyMode;

  return (
    <>
        <mesh position={[penaltyLampPosition.x, 0.1, penaltyLampPosition.z]}>
            <circleGeometry args={[0.5, 32]} />
            <meshBasicMaterial color="red" transparent opacity={0.5} />
        </mesh>
        {showLight && (
            <spotLight
                ref={spotlightRef}
                color="red"
                intensity={50}
                angle={0.2}
                penumbra={0.5}
                castShadow
                distance={20}
            />
        )}
    </>
  );
}

function CameraRig() {
  const isReplaying = useGameStore(s => s.isReplaying);
  const showRoundStats = useGameStore(s => s.showRoundStats);
  return (
    <>
      <CinematicCamera />
      <OrbitControls makeDefault maxPolarAngle={Math.PI / 2 - 0.05} enabled={!isReplaying && !showRoundStats} />
    </>
  );
}

function LightingSetup() {
  const { isPenaltyMode } = useGameStore();
  
  const isDark = isPenaltyMode;
  const ambientObj = isDark ? { intensity: 0.05 } : { intensity: 0.8 };
  const dirObj = isDark ? { intensity: 0 } : { intensity: 0.6 };
  
  return (
    <>
      <ambientLight intensity={ambientObj.intensity} onUpdate={(self) => self.layers.enableAll()} />
      <directionalLight
        position={[10, 20, 10]}
        intensity={dirObj.intensity}
        onUpdate={(self) => self.layers.enableAll()}
      />
      {!isDark && <Environment preset="night" environmentIntensity={0.2} />}
    </>
  );
}

export function Scene() {
  return (
    <div className="w-full h-full min-h-screen bg-gray-900 absolute inset-0">
      <Canvas shadows camera={{ position: [15, 12, 15], fov: 45 }} onCreated={({ camera }) => camera.layers.enableAll()}>
        <color attach="background" args={['#1a1b1e']} />
        
        <LightingSetup />

        <Suspense fallback={null}>
          <GameCollisions />
          
          <group position={[0, 0, 0]}>
            <Ground />
            
            {/* L-Walls */}
            {/* Bottom-left wall (from sketch perspective) */}
            <LWall
              position={[0, 0, 0]}
              color="#ffffff"
              boxes={[
                { pos: [-6, 2, 8], size: [6, 4, 2] },
                { pos: [-8, 2, 5], size: [2, 4, 4] }
              ]}
            />
            
            {/* Top-right wall */}
            <LWall
              position={[0, 0, 0]}
              color="#ffffff"
              boxes={[
                { pos: [6, 2, -8], size: [6, 4, 2] },
                { pos: [8, 2, -5], size: [2, 4, 4] }
              ]}
            />
            
            {/* Red structural outline / field markings */}
            <RedFrame />
            
            {/* White figures on top of the walls for penalty mode */}
            <ScaleFigure position={[-7, 4, 6.5]} />
            <ScaleFigure position={[7, 4, -6.5]} />
            
            <PenaltySpotlight />
            
            <Player />
            <Opponent />
            <Guard />
            <OpponentGuard />
          </group>

          <Grid
            infiniteGrid
            fadeDistance={50}
            sectionColor={'#666'}
            cellColor={'#333'}
            position={[0, -0.01, 0]}
          />
          <ContactShadows position={[0, 0, 0]} opacity={0.4} scale={50} blur={2} />
        </Suspense>

        <CameraRig />
      </Canvas>
    </div>
  );
}
