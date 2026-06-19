import { useFrame, useThree } from '@react-three/fiber';
import { useEffect, useRef } from 'react';
import { useGameStore } from '../store/gameStore';
import * as THREE from 'three';
import { playerStore } from '../store';

export function CinematicCamera() {
  const { isReplaying, replayData, replayTime, showRoundStats, opponentLampPosition, isGameActive, isPenaltyMode, penaltyRole } = useGameStore();
  const { camera } = useThree();
  const resetting = useRef(false);
  
  useEffect(() => {
    if (!isReplaying && !showRoundStats && isGameActive && !isPenaltyMode) {
      // Game just returned to active (after replay or round stats)
      resetting.current = true;
      setTimeout(() => { resetting.current = false; }, 1000); // Lerp back over 1 second
    }
  }, [isReplaying, showRoundStats, isGameActive, isPenaltyMode]);

  useFrame((state, delta) => {
    if (isPenaltyMode) {
        // Camera above the tower looking at the field, or just isometric
        // If tower player is role "player", we can look from their tower: (-7, 10, 6.5)
        // If tower player is role "opponent", we can look from their tower: (7, 10, -6.5) or anywhere nice
        const rx = penaltyRole === 'player' ? -7 : 7;
        const rz = penaltyRole === 'player' ? 6.5 : -6.5;
        
        state.camera.position.lerp(new THREE.Vector3(rx, 15, rz), 4 * delta);
        
        const lookTarget = new THREE.Vector3(0, 0, 0);
        const currentLookAt = new THREE.Vector3(0, 0, -1).applyQuaternion(state.camera.quaternion).add(state.camera.position);
        currentLookAt.lerp(lookTarget, 4 * delta);
        state.camera.lookAt(currentLookAt);
    } else if (isReplaying && replayData) {
        // Slow-motion camera, top-down with slight angle
        const cx = replayData.x;
        const cz = replayData.z;
        
        // Progress defines how slow motion evolves (4 seconds total)
        const progress = Math.max(0, Math.min(1, 1 - (replayTime / 4))); 
        
        // Slowly rotate from a slight angle 
        const currentAngle = Math.PI / 4 + progress * 0.4; 
        
        const radius = 5;
        const camX = cx + Math.cos(currentAngle) * radius;
        const camZ = cz + Math.sin(currentAngle) * radius;
        const camY = 4 + Math.sin(progress * Math.PI) * 1.5; 

        state.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 8 * delta);
        state.camera.lookAt(cx, 0.5, cz);
    } else if (showRoundStats) {
        // Look at the blue Guard (player's lamp), from an angle facing towards opponent Guard
        const gx = playerStore.lampPosition.x;
        const gz = playerStore.lampPosition.z;
        
        const ogx = opponentLampPosition.x;
        const ogz = opponentLampPosition.z;
        
        // Direction from guard to opponent guard
        const dirX = ogx - gx;
        const dirZ = ogz - gz;
        const length = Math.max(1, Math.sqrt(dirX*dirX + dirZ*dirZ));
        
        // Camera behind the blue guard, looking towards opponent guard
        const camX = gx - (dirX / length) * 8;
        const camZ = gz - (dirZ / length) * 8;
        const camY = 12; // High angle
        
        state.camera.position.lerp(new THREE.Vector3(camX, camY, camZ), 4 * delta);
        
        // Look exactly at the guard
        const lookTarget = new THREE.Vector3(gx, 2, gz);
        
        // Simple manual lookAt lerp logic
        const currentLookAt = new THREE.Vector3(0, 0, -1).applyQuaternion(state.camera.quaternion).add(state.camera.position);
        currentLookAt.lerp(lookTarget, 4 * delta);
        state.camera.lookAt(currentLookAt);
    } else if (resetting.current) {
        // Lerp back to start position, slightly higher
        state.camera.position.lerp(new THREE.Vector3(15, 14, 15), 5 * delta);
        const lookTarget = new THREE.Vector3(0, 0, 0);
        const currentLookAt = new THREE.Vector3(0, 0, -1).applyQuaternion(state.camera.quaternion).add(state.camera.position);
        currentLookAt.lerp(lookTarget, 5 * delta);
        state.camera.lookAt(currentLookAt);
    }
  });

  return null;
}
