import { useFrame } from '@react-three/fiber';
import { useRef } from 'react';
import * as THREE from 'three';
import { playerStore } from '../store';
import { useGameStore } from '../store/gameStore';
import { Cylinder, Sphere } from '@react-three/drei';

function lerpAngle(a: number, b: number, t: number) {
  let delta = b - a;
  while (delta > Math.PI) delta -= Math.PI * 2;
  while (delta < -Math.PI) delta += Math.PI * 2;
  return a + delta * t;
}

export function Player() {
  const groupRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);

  const shadowOutTimer = useRef(0);

  const lastRollTrigger = useRef(0);
  const isRolling = useRef(false);
  const rollTime = useRef(0);
  const rollDir = useRef(new THREE.Vector3());

  const lastDiveTrigger = useRef(0);
  const isDiving = useRef(false);
  const diveTime = useRef(0);
  const diveDir = useRef(new THREE.Vector3());

  const currentRound = useRef(1);

  useFrame((state, delta) => {
    if (!groupRef.current || !bodyRef.current || !leftArm.current || !rightArm.current || !leftLeg.current || !rightLeg.current) return;
    
    // Check for replay active or round reset
    const { round, isReplaying, playerPosition } = useGameStore.getState();
    if (currentRound.current !== round) {
        currentRound.current = round;
        // force positions back
        groupRef.current.position.set(-6, 0, 6);
        groupRef.current.rotation.set(0, Math.PI / 4, 0); // face center
        playerStore.position.x = -6;
        playerStore.position.z = 6;
        isRolling.current = false;
        isDiving.current = false;
    }
    
    // Check if teleport needed after replay
    const dx = groupRef.current.position.x - playerPosition.x;
    const dz = groupRef.current.position.z - playerPosition.z;
    if (Math.abs(dx) > 2 || Math.abs(dz) > 2) {
         const game = useGameStore.getState();
         const y = (game.isPenaltyMode && game.penaltyRole === 'player') ? 4 : 0;
         groupRef.current.position.set(playerPosition.x, y, playerPosition.z);
         playerStore.position.x = playerPosition.x;
         playerStore.position.z = playerPosition.z;
    }

    const dt = isReplaying ? delta * 0.1 : delta;

    // Shadow checking logic
    const { x: Lx, y: Ly, z: Lz } = playerStore.lampPosition;
    const Px = groupRef.current.position.x;
    const Py = 1.6; // Approximate player top point
    const Pz = groupRef.current.position.z;
    
    if (Ly > Py) {
      const t_shadow = Ly / (Ly - Py);
      const Sx = Lx + (Px - Lx) * t_shadow;
      const Sz = Lz + (Pz - Lz) * t_shadow;
      
      // "если тень заходит за границу квадрата на 30%" 
      // If 30% of the shadow is beyond the square border, testing the point at 70% (1 - 0.30 = 0.70)
      const testX = Px + (Sx - Px) * 0.7;
      const testZ = Pz + (Sz - Pz) * 0.7;
      
      const redLineLimit = 7.0; // The RedFrame bounds are from -7 to 7
      const isInsideRedFrame = (testX >= -redLineLimit && testX <= redLineLimit && testZ >= -redLineLimit && testZ <= redLineLimit);
      
      // To check if shadow hits the white walls, we can sample the line segment from Player to Shadow
      // because the shadow ray goes from Y=1.6 downwards, passing through the 2D footprint of the walls means it hits them (since walls are Y=4 high)
      let hitsWall = false;
      const steps = 10;
      for (let i = 0; i <= steps; i++) {
        const tx = Px + (Sx - Px) * (i / steps);
        const tz = Pz + (Sz - Pz) * (i / steps);
        
        // LWall bottom-left
        const inLWall1 = (tx >= -9 && tx <= -3 && tz >= 7 && tz <= 9) || (tx >= -9 && tx <= -7 && tz >= 3 && tz <= 9);
        // LWall top-right
        const inLWall2 = (tx >= 3 && tx <= 9 && tz >= -9 && tz <= -7) || (tx >= 7 && tx <= 9 && tz >= -9 && tz <= -3);
        
        if (inLWall1 || inLWall2) {
          hitsWall = true;
          break;
        }
      }

      const isSafe = isInsideRedFrame || hitsWall;

      // Check if player is occluded by walls
      const inLWall1Bounds = (Px >= -9 && Px <= -3 && Pz >= 3 && Pz <= 9) && ((Px <= -7) || (Pz >= 7));
      const inLWall2Bounds = (Px >= 3 && Px <= 9 && Pz >= -9 && Pz <= -3) && ((Px >= 7) || (Pz <= -7));
      
      // Camera looks from Z=15, X=0, so if player is behind in Z and inside the bounding width
      // Actually we just check if ray from camera to player intersects the walls.
      // A quick check: camera is at X=0, Z=15. Ray to player goes through Z=9..3
      // By simpler geometric logic:
      let occluded = false;
      const steps2 = 10;
      const Cx = state.camera.position.x;
      const Cz = state.camera.position.z;
      for (let i = 0; i <= steps2; i++) {
        const tx = Cx + (Px - Cx) * (i / steps2);
        const tz = Cz + (Pz - Cz) * (i / steps2);
        
        const hitLWall1 = (tx >= -9 && tx <= -3 && tz >= 7 && tz <= 9) || (tx >= -9 && tx <= -7 && tz >= 3 && tz <= 9);
        const hitLWall2 = (tx >= 3 && tx <= 9 && tz >= -9 && tz <= -7) || (tx >= 7 && tx <= 9 && tz >= -9 && tz <= -3);
        
        const gx = playerStore.lampPosition.x;
        const gz = playerStore.lampPosition.z;
        const hitGuard = (tx >= gx - 1.5 && tx <= gx + 1.5 && tz >= gz - 1.5 && tz <= gz + 1.5);
        
        if (hitLWall1 || hitLWall2 || hitGuard) {
          occluded = true;
          break;
        }
      }
      playerStore.occluded = occluded;

      if (!isSafe && !useGameStore.getState().isPenaltyMode) {
        shadowOutTimer.current += dt;
        playerStore.shadowTimer = shadowOutTimer.current;
        if (shadowOutTimer.current > 3) {
            // Teleport character to the initial position
            groupRef.current.position.set(-6, 0, 6);
            playerStore.position.x = -6;
            playerStore.position.z = 6;
            useGameStore.getState().addPlayerWhiteCard();
            shadowOutTimer.current = 0;
            playerStore.shadowTimer = 0;
            // Interrupt roll
            isRolling.current = false;
        }
      } else {
        shadowOutTimer.current = 0;
        playerStore.shadowTimer = 0;
      }
    } else {
      shadowOutTimer.current = 0;
      playerStore.shadowTimer = 0;
    }

    // 1. Check for roll trigger
    if (playerStore.rollTrigger !== lastRollTrigger.current) {
        lastRollTrigger.current = playerStore.rollTrigger;
        if (!isRolling.current && !isDiving.current) {
            isRolling.current = true;
            rollTime.current = 0;
            
            let dx = playerStore.movement.x;
            let dy = playerStore.movement.y;
            
            const forward = new THREE.Vector3();
            state.camera.getWorldDirection(forward);
            forward.y = 0;
            if (forward.lengthSq() < 0.01) forward.set(0, 0, -1);
            else forward.normalize();
            
            const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
            
            let mDir = new THREE.Vector3();
            mDir.addScaledVector(forward, -dy);
            mDir.addScaledVector(right, dx);
            
            if (mDir.lengthSq() > 0.01) {
                mDir.normalize();
                rollDir.current.copy(mDir);
            } else {
                rollDir.current.set(Math.sin(groupRef.current.rotation.y), 0, Math.cos(groupRef.current.rotation.y));
            }
        }
    }

    if (playerStore.diveTrigger !== lastDiveTrigger.current) {
        lastDiveTrigger.current = playerStore.diveTrigger;
        if (!isDiving.current && !isRolling.current) {
            isDiving.current = true;
            diveTime.current = 0;
            useGameStore.getState().incrementDive('player');
            
            let dx = playerStore.movement.x;
            let dy = playerStore.movement.y;
            
            const forward = new THREE.Vector3();
            state.camera.getWorldDirection(forward);
            forward.y = 0;
            if (forward.lengthSq() < 0.01) forward.set(0, 0, -1);
            else forward.normalize();
            
            const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
            
            let mDir = new THREE.Vector3();
            mDir.addScaledVector(forward, -dy);
            mDir.addScaledVector(right, dx);
            
            if (mDir.lengthSq() > 0.01) {
                mDir.normalize();
                diveDir.current.copy(mDir);
            } else {
                diveDir.current.set(Math.sin(groupRef.current.rotation.y), 0, Math.cos(groupRef.current.rotation.y));
            }
        }
    }

    // 2. Movement direction based on camera
    const game = useGameStore.getState();
    if (game.isPenaltyMode && game.penaltyRole === 'player') {
       // Player is on tower, joystick moves lamp instead
       let dx = playerStore.movement.x;
       let dy = playerStore.movement.y;
       
       const lampSpeed = 10;
       
       const forward = new THREE.Vector3();
       state.camera.getWorldDirection(forward);
       forward.y = 0;
       if (forward.lengthSq() < 0.01) forward.set(0, 0, -1);
       else forward.normalize();
       
       const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();
       
       let ld = new THREE.Vector3();
       ld.addScaledVector(forward, -dy);
       ld.addScaledVector(right, dx);
       
       const limit = 6.8;
       let nx = game.penaltyLampPosition.x + ld.x * lampSpeed * dt;
       let nz = game.penaltyLampPosition.z + ld.z * lampSpeed * dt;
       if (nx > limit) nx = limit;
       if (nx < -limit) nx = -limit;
       if (nz > limit) nz = limit;
       if (nz < -limit) nz = -limit;
       
       game.updatePenaltyLamp(nx, nz);
       
       // Rotate tower player towards lamp
       const targetAngle = Math.atan2(nx - groupRef.current.position.x, nz - groupRef.current.position.z);
       groupRef.current.rotation.y = lerpAngle(groupRef.current.rotation.y, targetAngle, 10 * dt);
       
       return; // Skip normal movement
    }

    let moveDir = new THREE.Vector3();
    let currentSpeed = 5;
    let inputMagnitude = 0;

    if (isDiving.current) {
        moveDir.copy(diveDir.current);
        if (diveTime.current < 0.35) {
            currentSpeed = 6;
            inputMagnitude = 1;
        } else {
            currentSpeed = 0;
            inputMagnitude = 0;
        }
    } else if (!isRolling.current) {
        let dx = playerStore.movement.x;
        let dy = playerStore.movement.y;
        inputMagnitude = Math.min(1, Math.sqrt(dx*dx + dy*dy));

        const forward = new THREE.Vector3();
        state.camera.getWorldDirection(forward);
        forward.y = 0;
        if (forward.lengthSq() < 0.01) {
            forward.set(0, 0, -1);
        } else {
            forward.normalize();
        }

        const right = new THREE.Vector3().crossVectors(forward, new THREE.Vector3(0, 1, 0)).normalize();

        moveDir.addScaledVector(forward, -dy);
        moveDir.addScaledVector(right, dx);
        if (moveDir.lengthSq() > 0) moveDir.normalize();
    } else {
        moveDir.copy(rollDir.current);
        currentSpeed = 7.5;
        inputMagnitude = 1;
    }

    const isMoving = inputMagnitude > 0.01 || isRolling.current || (isDiving.current && diveTime.current < 0.4);

    if (isMoving) {
        const vel = moveDir.clone().multiplyScalar(currentSpeed * Math.max(0.5, inputMagnitude) * dt);
        let nextX = groupRef.current.position.x + vel.x;
        let nextZ = groupRef.current.position.z + vel.z;

        const limit = 6.8; 
        if (nextX > limit) nextX = limit;
        if (nextX < -limit) nextX = -limit;
        if (nextZ > limit) nextZ = limit;
        if (nextZ < -limit) nextZ = -limit;

        groupRef.current.position.x = nextX;
        groupRef.current.position.z = nextZ;
        
        playerStore.position.x = nextX;
        playerStore.position.z = nextZ;

        const targetAngle = Math.atan2(moveDir.x, moveDir.z); 
        groupRef.current.rotation.y = lerpAngle(groupRef.current.rotation.y, targetAngle, 15 * dt);
    }

    // Animations
    const t = state.clock.getElapsedTime();
    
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
            // Roll forward goes via positive X
            bodyRef.current.rotation.x = progress * Math.PI * 2;
            
            // Lower the body down instead of going up, mimicking a roll on the ground
            bodyRef.current.position.y = 0.9 - Math.sin(progress * Math.PI) * 0.5;

            // Tuck arms and legs in
            leftArm.current.rotation.x = Math.PI / 2; 
            rightArm.current.rotation.x = Math.PI / 2;
            leftArm.current.rotation.z = Math.PI / 4; 
            rightArm.current.rotation.z = -Math.PI / 4;
            // Tuck legs
            leftLeg.current.rotation.x = -Math.PI / 2;
            rightLeg.current.rotation.x = -Math.PI / 2;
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
                // Diving forward (dash)
                const progress = diveTime.current / dashTime;
                const easeOut = 1 - Math.pow(1 - progress, 3);
                currentDivingScale = easeOut; // max at 1 when hitting ground

                bodyRef.current.rotation.x = Math.PI / 2 * easeOut;
                // Add a jump up before hitting the ground using a sine wave
                bodyRef.current.position.y = 0.9 + (Math.sin(progress * Math.PI) * 1.2) - (0.75 * easeOut); 

                // Arms stretched forward directly into the shadow
                leftArm.current.rotation.x = Math.PI * easeOut * 0.9;
                rightArm.current.rotation.x = Math.PI * easeOut * 0.9;
                leftArm.current.rotation.z = 0;
                rightArm.current.rotation.z = 0;

                // Legs slightly bent backwards naturally
                leftLeg.current.rotation.x = -Math.PI / 8 * easeOut;
                rightLeg.current.rotation.x = -Math.PI / 8 * easeOut;
            } else {
                // Recovering
                const recoveryProg = (diveTime.current - dashTime) / (totalDuration - dashTime);
                const standEase = 1 - Math.pow(recoveryProg, 2);

                bodyRef.current.rotation.x = Math.PI / 2 * standEase;
                bodyRef.current.position.y = 0.9 - 0.75 * standEase;

                leftArm.current.rotation.x = Math.PI * standEase;
                rightArm.current.rotation.x = Math.PI * standEase;
                leftArm.current.rotation.z = 0;
                rightArm.current.rotation.z = 0;
                
                leftLeg.current.rotation.x = -Math.PI / 8 * standEase;
                rightLeg.current.rotation.x = -Math.PI / 8 * standEase;
            }
        }
    } else {
        bodyRef.current.rotation.x = 0;
        bodyRef.current.position.y = 0.9;

        if (isMoving) {
                const walkSpeed = 15;
                const walkAmp = 0.7;
                leftArm.current.rotation.x = Math.sin(t * walkSpeed) * walkAmp;
                leftArm.current.rotation.z = lerpAngle(leftArm.current.rotation.z, 0, 10 * dt);
                rightArm.current.rotation.x = Math.sin(t * walkSpeed + Math.PI) * walkAmp;
                rightArm.current.rotation.z = lerpAngle(rightArm.current.rotation.z, 0, 10 * dt);
                leftLeg.current.rotation.x = Math.sin(t * walkSpeed + Math.PI) * walkAmp;
                rightLeg.current.rotation.x = Math.sin(t * walkSpeed) * walkAmp;
            } else {
                leftArm.current.rotation.x = lerpAngle(leftArm.current.rotation.x, 0, 10 * dt);
                leftArm.current.rotation.z = lerpAngle(leftArm.current.rotation.z, 0, 10 * dt);
                rightArm.current.rotation.x = lerpAngle(rightArm.current.rotation.x, 0, 10 * dt);
                rightArm.current.rotation.z = lerpAngle(rightArm.current.rotation.z, 0, 10 * dt);
                leftLeg.current.rotation.x = lerpAngle(leftLeg.current.rotation.x, 0, 10 * dt);
                rightLeg.current.rotation.x = lerpAngle(rightLeg.current.rotation.x, 0, 10 * dt);
            }
    }
    
    const isHidden = false;
    groupRef.current.visible = !isHidden;

    useGameStore.getState().updatePlayer(groupRef.current.position.x, groupRef.current.position.z, currentDivingScale, groupRef.current.rotation.y);
  });

  return (
    <group ref={groupRef} position={[0, 0, 0]}>
      <group ref={bodyRef} position={[0, 0.9, 0]}>
        {/* Torso */}
        <Cylinder args={[0.2, 0.2, 1.0]} position={[0, 0, 0]} castShadow>
          <meshStandardMaterial color="#1976d2" />
        </Cylinder>
        {/* Head */}
        <Sphere args={[0.2]} position={[0, 0.7, 0]} castShadow>
          <meshStandardMaterial color="#1e88e5" />
        </Sphere>
        
        {/* Arms */}
        <group position={[-0.3, 0.4, 0]} ref={leftArm}>
          <Cylinder args={[0.06, 0.06, 0.8]} position={[0, -0.4, 0]} castShadow>
            <meshStandardMaterial color="#1976d2" />
          </Cylinder>
        </group>
        <group position={[0.3, 0.4, 0]} ref={rightArm}>
          <Cylinder args={[0.06, 0.06, 0.8]} position={[0, -0.4, 0]} castShadow>
            <meshStandardMaterial color="#1976d2" />
          </Cylinder>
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
