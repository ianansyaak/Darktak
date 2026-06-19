/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Scene } from './components/Scene';
import { Joystick } from './components/Joystick';
import { ShadowWarning } from './components/ShadowWarning';
import { HUD } from './components/HUD';
import { useGameStore } from './store/gameStore';

export default function App() {
  const showRoundStats = useGameStore(s => s.showRoundStats);

  return (
    <div className="w-full h-screen relative overflow-hidden bg-gray-900 font-sans text-white">
      {/* 3D Canvas Context */}
      <Scene />
      
      {/* HUD overlay */}
      <HUD />
      <ShadowWarning />
      
      {!showRoundStats && (
        <>
          <Joystick />
        </>
      )}
    </div>
  );
}
