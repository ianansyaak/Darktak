import { useGameStore } from '../store/gameStore';
import { motion, AnimatePresence } from 'motion/react';

export function HUD() {
  const { 
    playerScore, opponentScore, round, timeLeft, isGameActive, isGameOver, 
    startGame, nextRound, isReplaying, showRoundStats, roundStats, stats, 
    playerWhiteCards, opponentWhiteCards, isPenaltyMode, penaltyPhase, penaltyTimer, penaltyRole
  } = useGameStore();

  if (isGameOver) {
    return (
      <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 text-white z-50">
        <h1 className="text-5xl font-bold mb-4">Game Over!</h1>
        <p className="text-2xl mb-2">Player Overall: {playerScore}</p>
        <p className="text-2xl mb-8">Opponent Overall: {opponentScore}</p>
        <button 
          onClick={startGame}
          className="px-6 py-3 bg-blue-600 hover:bg-blue-500 rounded-lg text-xl font-bold pointer-events-auto"
        >
          Play Again
        </button>
      </div>
    );
  }

  return (
    <>
    <AnimatePresence>
      {showRoundStats && (
        <motion.div 
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="absolute inset-0 flex flex-col items-center justify-center bg-black/60 backdrop-blur-sm z-40 pointer-events-auto"
        >
          <div className="bg-gray-800 p-8 rounded-2xl shadow-2xl border border-gray-700 text-center min-w-[400px]">
              <h2 className="text-4xl font-black text-white mb-6 uppercase tracking-wider">Round {round} Stats</h2>
              
              <div className="flex justify-between items-center mb-8 bg-gray-900 rounded-lg p-6">
                 <div className="flex flex-col items-center w-1/3">
                    <span className="text-blue-400 font-bold mb-2">BLUE TEAM</span>
                    <span className="text-5xl font-black text-white">{playerScore}</span>
                 </div>
                 <div className="text-3xl font-bold text-gray-500 w-1/3 text-center">-</div>
                 <div className="flex flex-col items-center w-1/3">
                    <span className="text-red-400 font-bold mb-2">RED TEAM</span>
                    <span className="text-5xl font-black text-white">{opponentScore}</span>
                 </div>
              </div>

              <div className="grid grid-cols-3 gap-y-4 mb-8 text-lg font-medium text-gray-300 items-center justify-items-center w-full bg-gray-900/50 p-6 rounded-lg">
                  <span className="text-blue-300">{stats.player.dives}</span>
                  <span className="text-gray-500 text-sm tracking-wider uppercase">Attempts</span>
                  <span className="text-red-300">{stats.opponent.dives}</span>

                  <span className="text-blue-300">{Math.round((stats.player.touches / Math.max(1, stats.player.dives)) * 100)}%</span>
                  <span className="text-gray-500 text-sm tracking-wider uppercase">Contact %</span>
                  <span className="text-red-300">{Math.round((stats.opponent.touches / Math.max(1, stats.opponent.dives)) * 100)}%</span>

                  <span className="text-blue-300">{stats.player.zone2Touches}</span>
                  <span className="text-gray-500 text-sm tracking-wider uppercase">2-Pt Touches</span>
                  <span className="text-red-300">{stats.opponent.zone2Touches}</span>

                  <span className="text-blue-300">{stats.player.touches}</span>
                  <span className="text-gray-500 text-sm tracking-wider uppercase">Total Touches</span>
                  <span className="text-red-300">{stats.opponent.touches}</span>
              </div>

              <motion.button 
                onClick={nextRound}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.8, type: 'spring' }}
                className="relative w-full py-4 bg-gradient-to-r from-blue-600 to-blue-500 hover:from-blue-500 hover:to-blue-400 rounded-xl font-bold text-2xl text-white shadow-[0_0_15px_rgba(59,130,246,0.5)] transform transition-transform hover:scale-105 active:scale-95 group overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/20 animate-pulse opacity-50" />
                <span className="relative z-10 block animate-[bounce_2s_infinite]">► START ROUND {round + 1} ◄</span>
              </motion.button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>

    {!showRoundStats && (
      <div className="absolute top-0 left-0 w-full p-4 flex justify-between items-start pointer-events-none z-10 overflow-hidden">
        <div className="flex flex-col gap-2">
          <div className="text-3xl font-bold text-white drop-shadow-md">Player: {playerScore}</div>
          <div className="flex flex-col gap-1 items-end">
            <div className="text-3xl font-bold text-red-400 drop-shadow-md">Opponent: {opponentScore}</div>
            {opponentWhiteCards > 0 && (
              <div className="flex gap-1 mt-1 justify-end">
                {Array.from({ length: opponentWhiteCards }).map((_, i) => (
                  <div key={i} className="w-8 h-12 bg-white rounded border-2 border-gray-300 shadow shadow-white/50 -rotate-6" />
                ))}
              </div>
            )}
          </div>
          {playerWhiteCards > 0 && (
            <div className="flex gap-1 mt-1">
              {Array.from({ length: playerWhiteCards }).map((_, i) => (
                <div key={i} className="w-8 h-12 bg-white rounded border-2 border-gray-300 shadow shadow-white/50 rotate-6" />
              ))}
            </div>
          )}
        </div>
        
        <div className="flex flex-col items-center relative">
          <AnimatePresence>
              {isReplaying && (
                  <motion.div 
                      initial={{ y: -100, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      exit={{ y: -100, opacity: 0 }}
                      className="absolute -bottom-20 left-1/2 -translate-x-1/2 flex gap-2 items-center text-red-500 font-black text-4xl italic tracking-wider drop-shadow-[0_0_8px_rgba(255,0,0,0.8)]"
                  >
                      <div className="w-4 h-4 rounded-full bg-red-500 animate-pulse" />
                      REPLAY
                  </motion.div>
              )}
          </AnimatePresence>

          {!isGameActive && round === 1 && !showRoundStats && !isPenaltyMode && (
              <div className="flex gap-4 mb-2 pointer-events-auto">
                  <button 
                      className="px-6 py-2 bg-blue-600 hover:bg-blue-500 rounded-lg text-xl font-bold shadow-lg text-white"
                      onClick={startGame}
                  >
                      Start Game
                  </button>
                  <div className="flex flex-col gap-2">
                      <button 
                          className="px-6 py-2 bg-red-600 hover:bg-red-500 rounded-lg text-lg font-bold shadow-lg text-white"
                          onClick={() => useGameStore.getState().triggerPenalty('test', 'player')}
                      >
                          Test Penalty (Seeker)
                      </button>
                      <button 
                          className="px-6 py-2 bg-orange-600 hover:bg-orange-500 rounded-lg text-lg font-bold shadow-lg text-white"
                          onClick={() => useGameStore.getState().triggerPenalty('test', 'opponent')}
                      >
                          Test Penalty (Hider)
                      </button>
                  </div>
              </div>
          )}
          {isPenaltyMode ? (
            <div className="flex flex-col items-center">
                <div className="text-3xl font-black text-red-500 drop-shadow-md bg-black/60 px-6 py-2 rounded-lg animate-pulse uppercase">
                    PENALTY! {penaltyRole === 'player' ? "(You are on the tower)" : "(You are on the field)"}
                </div>
                {penaltyPhase === 'waiting_ready' ? (
                   <button 
                       className="px-8 py-4 bg-green-600 hover:bg-green-500 rounded-lg text-2xl font-bold shadow-lg text-white mt-4 pointer-events-auto animate-bounce"
                       onClick={() => useGameStore.getState().setPenaltyReady()}
                   >
                       I'm Ready
                   </button>
                ) : penaltyPhase === 'result' ? (
                   <div className={`text-5xl font-black drop-shadow-[0_0_15px_rgba(0,0,0,1)] px-6 py-4 mt-4 rounded-xl ${useGameStore.getState().penaltyHit ? 'text-green-400 bg-green-900/50' : 'text-red-400 bg-red-900/50'}`}>
                       {useGameStore.getState().penaltyHit ? "SUCCESS" : "FAILED"}
                   </div>
                ) : (
                   <div className="text-2xl font-bold text-yellow-400 drop-shadow-md bg-black/30 px-4 py-2 mt-2 rounded-lg">
                       Phase: {penaltyPhase?.toUpperCase()} {Math.max(0, (penaltyPhase === 'hide' ? 3 : 2) - penaltyTimer).toFixed(1)}s
                   </div>
                )}
            </div>
          ) : (
            <>
              <div className="text-2xl font-bold text-white drop-shadow-md bg-black/30 px-4 py-2 rounded-lg">
                Round: {round} / 4
              </div>
              <div className="text-2xl font-bold text-yellow-400 drop-shadow-md bg-black/30 px-4 py-2 mt-2 rounded-lg">
                {Math.floor(timeLeft / 60)}:{(Math.floor(timeLeft) % 60).toString().padStart(2, '0')}
              </div>
            </>
          )}
        </div>
      </div>
    )}
    </>
  );
}
