import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { useGameStore } from '../store/gameStore';
import { playerStore } from '../store';
import { Cylinder, Sphere } from '@react-three/drei';

function lerpAngle(a: number, b: number, t: number) {
  let delta = b - a;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return a + delta * t;
}

export function Opponent() {
  const groupRef = useRef<THREE.Group>(null!);
  const bodyRef = useRef<THREE.Group>(null!);
  const leftLeg = useRef<THREE.Group>(null!);
  const rightLeg = useRef<THREE.Group>(null!);
  const leftArm = useRef<THREE.Group>(null!);
  const rightArm = useRef<THREE.Group>(null!);

  const isRolling = useRef(false);
  const rollTime = useRef(0);
  const rollDir = useRef(new THREE.Vector3());

  const isDiving = useRef(false);
  const diveTime = useRef(0);
  const diveDir = useRef(new THREE.Vector3());

  const moveDir = useRef(new THREE.Vector3());
  const nextActionTimer = useRef(2);
  const currentRound = useRef(1);

  useFrame((state, delta) => {
    if (!groupRef.current) return;
    
    const gameStoreState = useGameStore.getState();
    const { playerPosition, isGameActive, round, opponentLampPosition, isReplaying, opponentPosition: oTargetPos } = gameStoreState;

    if (currentRound.current !== round) {
        currentRound.current = round;
        groupRef.current.position.set(6, 0, -6);
        groupRef.current.rotation.set(0, -Math.PI / 4 + Math.PI, 0); // face center
    }
    
    const dxForce = groupRef.current.position.x - oTargetPos.x;
    const dzForce = groupRef.current.position.z - oTargetPos.z;
    if (Math.abs(dxForce) > 2 || Math.abs(dzForce) > 2) {
         const y = (gameStoreState.isPenaltyMode && gameStoreState.penaltyRole === 'opponent') ? 4 : 0;
         groupRef.current.position.set(oTargetPos.x, y, oTargetPos.z);
    }

    const dt = isReplaying ? delta * 0.1 : delta;

    const Px = playerPosition.x;
    const Pz = playerPosition.z;
    
    const Ox = groupRef.current.position.x;
    const Oz = groupRef.current.position.z;
    
    const t = state.clock.getElapsedTime();
    
    // AI Logic
    if (gameStoreState.isPenaltyMode) {
      if (gameStoreState.penaltyRole === 'opponent') {
        // Opponent on tower: moves lamp towards player
        const speed = 15;
        let nx = gameStoreState.penaltyLampPosition.x;
        let nz = gameStoreState.penaltyLampPosition.z;

        // Where is the player?
        // Note: during 'hide' phase we could make it predict, but let's just make it slowly track or wander
        const targetX = gameStoreState.penaltyPhase === 'hide' ? Px + Math.sin(t*3)*3 : Px;
        const targetZ = gameStoreState.penaltyPhase === 'hide' ? Pz + Math.cos(t*2)*3 : Pz;
        
        let dx = targetX - nx;
        let dz = targetZ - nz;
        const dist = Math.sqrt(dx*dx + dz*dz);
        if (dist > 0.1) {
            nx += (dx / dist) * speed * dt;
            nz += (dz / dist) * speed * dt;
        }
        
        const limit = 6.8;
        if (nx > limit) nx = limit;
        if (nx < -limit) nx = -limit;
        if (nz > limit) nz = limit;
        if (nz < -limit) nz = -limit;
        
        gameStoreState.updatePenaltyLamp(nx, nz);
        
        // Rotate body to lamp
        const targetAngle = Math.atan2(nx - Ox, nz - Oz);
        groupRef.current.rotation.y = lerpAngle(groupRef.current.rotation.y, targetAngle, 10 * dt);
        
        moveDir.current.set(0, 0, 0);
      } else {
        // Opponent on field: tries to dodge
        moveDir.current.set(-Math.sin(t), 0, -Math.cos(t)).normalize();
        if (Math.random() < 0.01 && !isRolling.current && !isDiving.current) {
            isRolling.current = true;
            rollTime.current = 0;
            rollDir.current.copy(moveDir.current);
        }
      }
    } else if (isGameActive && !isRolling.current && !isDiving.current) {
      // Calculate shadows
      const Py = 1.6;
      const { x: Lx, y: Ly, z: Lz } = playerStore.lampPosition;
      const PSx = Lx + (Px - Lx) * (Ly / (Ly - Py));
      const PSz = Lz + (Pz - Lz) * (Ly / (Ly - Py));

      const { x: OLx, y: OLy, z: OLz } = opponentLampPosition;
      const OSx = OLx + (Ox - OLx) * (OLy / (OLy - Py));
      const OSz = OLz + (Oz - OLz) * (OLy / (OLy - Py));

      const distToPlayerShadow = Math.sqrt((PSx - Ox)**2 + (PSz - Oz)**2);
      const distToOwnShadowDanger = Math.sqrt((Px - OSx)**2 + (Pz - OSz)**2);
      
      nextActionTimer.current -= dt;
      
      if (distToOwnShadowDanger < 3) {
        // Run away! Player is close to our shadow
        moveDir.current.set(Ox - Px, 0, Oz - Pz).normalize();
        
        if (nextActionTimer.current <= 0 && Math.random() > 0.4) {
          nextActionTimer.current = 1 + Math.random() * 2;
          isRolling.current = true;
          rollTime.current = 0;
          rollDir.current.copy(moveDir.current);
        }
      } else {
        // Try to attack player's shadow
        moveDir.current.set(PSx - Ox, 0, PSz - Oz).normalize();
        
        if (nextActionTimer.current <= 0) {
          nextActionTimer.current = 0.5 + Math.random() * 1.5;
          
          if (distToPlayerShadow < 3 && Math.random() > 0.2) {
            isDiving.current = true;
            diveTime.current = 0;
            useGameStore.getState().incrementDive('opponent');
            diveDir.current.copy(moveDir.current);
          } else if (distToPlayerShadow > 5 && Math.random() > 0.6) {
            isRolling.current = true;
            rollTime.current = 0;
            rollDir.current.copy(moveDir.current);
          }
        }
      }
    } else if (!isGameActive && !gameStoreState.isPenaltyMode) {
      moveDir.current.set(0, 0, 0);
    }

    let currentSpeed = 4.5;
    let inputMagnitude = (isGameActive || gameStoreState.isPenaltyMode) ? 1 : 0;

    if (isDiving.current) {
        moveDir.current.copy(diveDir.current);
        if (diveTime.current < 0.35) {
            currentSpeed = 6;
            inputMagnitude = 1;
        } else {
            currentSpeed = 0;
            inputMagnitude = 0;
        }
    } else if (isRolling.current) {
        moveDir.current.copy(rollDir.current);
        currentSpeed = 7.5;
        inputMagnitude = 1;
    }

    const isMoving = inputMagnitude > 0.01 || isRolling.current || (isDiving.current && diveTime.current < 0.4);

    if (isMoving) {
        const vel = moveDir.current.clone().multiplyScalar(currentSpeed * Math.max(0.5, inputMagnitude) * dt);
        let nextX = Ox + vel.x;
        let nextZ = Oz + vel.z;

        const limit = 6.8; 
        if (nextX > limit) nextX = limit;
        if (nextX < -limit) nextX = -limit;
        if (nextZ > limit) nextZ = limit;
        if (nextZ < -limit) nextZ = -limit;

        groupRef.current.position.x = nextX;
        groupRef.current.position.z = nextZ;

        const targetAngle = Math.atan2(moveDir.current.x, moveDir.current.z); 
        groupRef.current.rotation.y = lerpAngle(groupRef.current.rotation.y, targetAngle, 10 * dt);
    }

    // Animations
    let currentDivingScale = 0;

    if (isRolling.current) {
        rollTime.current += dt;
        const duration = 0.35;
        if (rollTime.current >= duration) {
            isRolling.current = false;
            bodyRef.current.rotation.x = 0;
            bodyRef.current.position.y = 0.9;
        } else {
            const progress = rollTime.current / duration;
            bodyRef.current.rotation.x = progress * Math.PI * 2;
            bodyRef.current.position.y = 0.9 - Math.sin(progress * Math.PI) * 0.5;
            leftArm.current.rotation.set(Math.PI / 2, 0, Math.PI / 4);
            rightArm.current.rotation.set(Math.PI / 2, 0, -Math.PI / 4);
            leftLeg.current.rotation.set(-Math.PI / 2, 0, 0);
            rightLeg.current.rotation.set(-Math.PI / 2, 0, 0);
        }
    } else if (isDiving.current) {
        diveTime.current += dt;
        const totalDuration = 0.8;
        const dashTime = 0.35;
        
        if (diveTime.current >= totalDuration) {
            isDiving.current = false;
            bodyRef.current.rotation.x = 0;
            bodyRef.current.position.y = 0.9;
        } else {
            if (diveTime.current < dashTime) {
                const progress = diveTime.current / dashTime;
                const easeOut = 1 - Math.pow(1 - progress, 3);
                currentDivingScale = easeOut;
                bodyRef.current.rotation.x = Math.PI / 2 * easeOut;
                bodyRef.current.position.y = 0.9 + (Math.sin(progress * Math.PI) * 1.2) - (0.75 * easeOut); 
                leftArm.current.rotation.set(Math.PI * easeOut * 0.9, 0, 0);
                rightArm.current.rotation.set(Math.PI * easeOut * 0.9, 0, 0);
                leftLeg.current.rotation.set(-Math.PI / 8 * easeOut, 0, 0);
                rightLeg.current.rotation.set(-Math.PI / 8 * easeOut, 0, 0);
            } else {
                const recoveryProg = (diveTime.current - dashTime) / (totalDuration - dashTime);
                const standEase = 1 - Math.pow(recoveryProg, 2);
                bodyRef.current.rotation.x = Math.PI / 2 * standEase;
                bodyRef.current.position.y = 0.9 - 0.75 * standEase;
                leftArm.current.rotation.set(Math.PI * standEase, 0, 0);
                rightArm.current.rotation.set(Math.PI * standEase, 0, 0);
                leftLeg.current.rotation.set(-Math.PI / 8 * standEase, 0, 0);
                rightLeg.current.rotation.set(-Math.PI / 8 * standEase, 0, 0);
            }
        }
    } else {
        bodyRef.current.rotation.x = 0;
        bodyRef.current.position.y = 0.9;

        if (isMoving) {
            const walkSpeed = 15;
            const walkAmp = 0.7;
            leftArm.current.rotation.set(Math.sin(t * walkSpeed) * walkAmp, 0, lerpAngle(leftArm.current.rotation.z, 0, 10 * dt));
            rightArm.current.rotation.set(Math.sin(t * walkSpeed + Math.PI) * walkAmp, 0, lerpAngle(rightArm.current.rotation.z, 0, 10 * dt));
            leftLeg.current.rotation.set(Math.sin(t * walkSpeed + Math.PI) * walkAmp, 0, 0);
            rightLeg.current.rotation.set(Math.sin(t * walkSpeed) * walkAmp, 0, 0);
        } else {
            leftArm.current.rotation.set(lerpAngle(leftArm.current.rotation.x, 0, 10 * dt), 0, lerpAngle(leftArm.current.rotation.z, 0, 10 * dt));
            rightArm.current.rotation.set(lerpAngle(rightArm.current.rotation.x, 0, 10 * dt), 0, lerpAngle(rightArm.current.rotation.z, 0, 10 * dt));
            leftLeg.current.rotation.set(lerpAngle(leftLeg.current.rotation.x, 0, 10 * dt), 0, 0);
            rightLeg.current.rotation.set(lerpAngle(rightLeg.current.rotation.x, 0, 10 * dt), 0, 0);
        }
    }
    
    const isHidden = false;
    groupRef.current.visible = !isHidden;

    useGameStore.getState().updateOpponent(groupRef.current.position.x, groupRef.current.position.z, currentDivingScale, groupRef.current.rotation.y);
  });

  return (
    <group ref={groupRef} position={[0, 0, -5]}>
      <group ref={bodyRef} position={[0, 0.9, 0]}>
        {/* Torso */}
        <Cylinder args={[0.2, 0.2, 1.0]} position={[0, 0, 0]} castShadow>
          <meshStandardMaterial color="#af2e2e" />
        </Cylinder>
        {/* Head */}
        <Sphere args={[0.2]} position={[0, 0.7, 0]} castShadow>
          <meshStandardMaterial color="#c24444" />
        </Sphere>
        
        {/* Arms */}
        <group position={[-0.3, 0.4, 0]} ref={leftArm}>
          <Cylinder args={[0.06, 0.06, 0.8]} position={[0, -0.4, 0]} castShadow>
            <meshStandardMaterial color="#af2e2e" />
          </Cylinder>
        </group>
        <group position={[0.3, 0.4, 0]} ref={rightArm}>
          <Cylinder args={[0.06, 0.06, 0.8]} position={[0, -0.4, 0]} castShadow>
            <meshStandardMaterial color="#af2e2e" />
          </Cylinder>
        </group>
        
        {/* Legs */}
        <group position={[-0.1, -0.45, 0]} ref={leftLeg}>
          <Cylinder args={[0.08, 0.08, 0.9]} position={[0, -0.45, 0]} castShadow>
            <meshStandardMaterial color="#555" />
          </Cylinder>
        </group>
        <group position={[0.1, -0.45, 0]} ref={rightLeg}>
          <Cylinder args={[0.08, 0.08, 0.9]} position={[0, -0.45, 0]} castShadow>
            <meshStandardMaterial color="#555" />
          </Cylinder>
        </group>
      </group>
    </group>
  );
}
