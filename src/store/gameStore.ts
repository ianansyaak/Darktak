import { create } from 'zustand';

export interface PlayerStats {
  dives: number;
  touches: number;
  zone2Touches: number;
}

interface GameState {
  playerScore: number;
  opponentScore: number;
  round: number;
  timeLeft: number; 
  isGameActive: boolean;
  isGameOver: boolean;
  
  playerWhiteCards: number;
  opponentWhiteCards: number;
  addPlayerWhiteCard: () => void;
  addOpponentWhiteCard: () => void;

  isPenaltyMode: boolean;
  penaltyType: 'foul' | 'tiebreaker' | 'test' | null;
  penaltyRole: 'player' | 'opponent' | null; // who is on the tower
  penaltyPhase: 'waiting_ready' | 'watch' | 'hide' | 'reveal' | 'result' | null;
  penaltyTimer: number;
  penaltyHit: boolean;
  triggerPenalty: (type: 'foul' | 'tiebreaker' | 'test', forceRole?: 'player' | 'opponent') => void;
  setPenaltyReady: () => void;
  updatePenaltyPhase: (phase: 'waiting_ready' | 'watch' | 'hide' | 'reveal' | 'result') => void;
  tickPenalty: (dt: number) => void;
  penaltySuccess: (towerPlayerWon: boolean) => void;
  
  isReplaying: boolean;
  replayTime: number;
  replayData: { x: number, z: number, scorer: 'player' | 'opponent' } | null;
  
  shadowOverlapPercent: number;
  setShadowOverlapPercent: (percent: number) => void;
  
  showRoundStats: boolean;
  roundStats: { player: number, opponent: number }[];
  
  stats: {
    player: PlayerStats;
    opponent: PlayerStats;
  };

  playerPosition: { x: number, z: number };
  playerRotation: number;
  playerDivingScale: number; // 0 to 1 scaling, meaning how deep in dive (to touch shadow)
  
  opponentPosition: { x: number, z: number };
  opponentRotation: number;
  opponentDivingScale: number;
  
  opponentLampPosition: { x: number, y: number, z: number };
  penaltyLampPosition: { x: number, z: number };
  updateOpponentLamp: (x: number, y: number, z: number) => void;
  updatePenaltyLamp: (x: number, z: number) => void;
  
  updatePlayer: (x: number, z: number, dive: number, r?: number) => void;
  updateOpponent: (x: number, z: number, dive: number, r?: number) => void;
  incrementDive: (player: 'player' | 'opponent') => void;
  
  addScore: (player: 'player' | 'opponent', points: number, x: number, z: number) => void;
  tickTime: (dt: number) => void;
  startGame: () => void;
  resetGame: () => void;
  nextRound: () => void;
  resumeFromReplay: () => void;
}

export const useGameStore = create<GameState>((set, get) => ({
  playerScore: 0,
  opponentScore: 0,
  round: 1,
  timeLeft: 60, // 1 minute = 60 seconds
  isGameActive: false,
  isGameOver: false,
  
  playerWhiteCards: 0,
  opponentWhiteCards: 0,
  isPenaltyMode: false,
  penaltyType: null,
  penaltyRole: null,
  penaltyPhase: null,
  penaltyTimer: 0,
  penaltyHit: false,
  
  isReplaying: false,
  replayTime: 0,
  replayData: null,
  
  shadowOverlapPercent: 0,
  setShadowOverlapPercent: (p) => set({ shadowOverlapPercent: p }),
  
  showRoundStats: false,
  roundStats: [],
  
  stats: {
    player: { dives: 0, touches: 0, zone2Touches: 0 },
    opponent: { dives: 0, touches: 0, zone2Touches: 0 }
  },

  playerPosition: { x: -6, z: 6 },
  playerRotation: 0,
  playerDivingScale: 0,
  
  opponentPosition: { x: 6, z: -6 },
  opponentRotation: 0,
  opponentDivingScale: 0,

  opponentLampPosition: { x: -7, y: 4, z: -7 },
  penaltyLampPosition: { x: 0, z: 0 },

  updatePlayer: (x, z, dive, r) => set(s => ({ playerPosition: { x, z }, playerDivingScale: dive, playerRotation: r ?? s.playerRotation })),
  updateOpponent: (x, z, dive, r) => set(s => ({ opponentPosition: { x, z }, opponentDivingScale: dive, opponentRotation: r ?? s.opponentRotation })),
  updateOpponentLamp: (x, y, z) => set({ opponentLampPosition: { x, y, z } }),
  updatePenaltyLamp: (x, z) => set({ penaltyLampPosition: { x, z } }),

  addPlayerWhiteCard: () => {
    const state = get();
    const newCards = state.playerWhiteCards + 1;
    if (newCards >= 2) {
      set({ playerWhiteCards: 0 });
      get().triggerPenalty('foul');
    } else {
      set({ playerWhiteCards: newCards });
    }
  },

  addOpponentWhiteCard: () => {
    const state = get();
    const newCards = state.opponentWhiteCards + 1;
    if (newCards >= 2) {
        set({ opponentWhiteCards: 0 });
        get().triggerPenalty('foul');
    } else {
        set({ opponentWhiteCards: newCards });
    }
  },

  triggerPenalty: (type, forceRole) => {
    // Determine role randomly 
    const role = forceRole || (Math.random() > 0.5 ? 'player' : 'opponent');
    set({
      isPenaltyMode: true,
      penaltyType: type,
      penaltyRole: role,
      penaltyPhase: 'waiting_ready',
      penaltyTimer: 0,
      penaltyHit: false,
      isGameActive: false,
      // Tower player goes to (-7, 6.5), field player goes to (0, 0)
      playerPosition: role === 'player' ? { x: -7, z: 6.5 } : { x: 0, z: 0 },
      opponentPosition: role === 'opponent' ? { x: -7, z: 6.5 } : { x: 0, z: 0 }
    });
  },

  setPenaltyReady: () => {
    set({ penaltyPhase: 'watch', penaltyTimer: 0 });
  },

  updatePenaltyPhase: (phase) => {
    set({ penaltyPhase: phase, penaltyTimer: 0 });
  },

  tickPenalty: (dt) => {
    const state = get();
    if (!state.isPenaltyMode) return;

    if (state.penaltyPhase === 'waiting_ready') {
      // Do nothing, wait for user to hit Ready
    } else if (state.penaltyPhase === 'watch') {
      const newTimer = state.penaltyTimer + dt;
      if (newTimer >= 2) {
         get().updatePenaltyPhase('hide');
      } else {
         set({ penaltyTimer: newTimer });
      }
    } else if (state.penaltyPhase === 'hide') {
      const newTimer = state.penaltyTimer + dt;
      if (newTimer >= 3) {
         get().updatePenaltyPhase('reveal');
      } else {
         set({ penaltyTimer: newTimer });
      }
    } else if (state.penaltyPhase === 'reveal') {
      const newTimer = state.penaltyTimer + dt;
      if (newTimer >= 2) {
        get().updatePenaltyPhase('result');
      } else {
        set({ penaltyTimer: newTimer });
      }
    } else if (state.penaltyPhase === 'result') {
      const newTimer = state.penaltyTimer + dt;
      if (newTimer >= 2) {
        get().penaltySuccess(get().penaltyHit);
      } else {
        set({ penaltyTimer: newTimer });
      }
    }
  },

  penaltySuccess: (towerPlayerWon) => {
    const state = get();
    if (!state.isPenaltyMode) return;
    
    if (state.penaltyType === 'test') {
      // Just test over, return to main menu
      set({ 
        isPenaltyMode: false, 
        isGameActive: false,
        penaltyRole: null,
        penaltyPhase: null,
      });
      return;
    }
    
    if (state.penaltyType === 'foul') {
      // Foul penalty is one attempt only.
      if (towerPlayerWon) {
        if (state.penaltyRole === 'player') set({ playerScore: state.playerScore + 1 });
        else set({ opponentScore: state.opponentScore + 1 });
      }
      // End penalty mode and return to normal game
      set({ 
        isPenaltyMode: false, 
        isGameActive: true,
        playerPosition: { x: -6, z: 6 },
        opponentPosition: { x: 6, z: -6 }
      });
    } else {
      // Tiebreaker penalty - play until someone wins
      if (towerPlayerWon) {
        if (state.penaltyRole === 'player') set({ playerScore: state.playerScore + 1 });
        else set({ opponentScore: state.opponentScore + 1 });
        // Game Over!
        set({
            isPenaltyMode: false,
            isGameOver: true
        });
      } else {
        // Swap roles for next round of tiebreaker
        const newRole = state.penaltyRole === 'player' ? 'opponent' : 'player';
        set({
           penaltyRole: newRole,
           penaltyPhase: 'waiting_ready',
           penaltyTimer: 0,
           playerPosition: newRole === 'player' ? { x: -7, z: 6.5 } : { x: 0, z: 0 },
           opponentPosition: newRole === 'opponent' ? { x: -7, z: 6.5 } : { x: 0, z: 0 }
        });
      }
    }
  },

  incrementDive: (player) => set(state => ({
    stats: {
       ...state.stats,
       [player]: {
          ...state.stats[player],
          dives: state.stats[player].dives + 1
       }
    }
  })),

  addScore: (player, points, x, z) => {
    set((state) => {
      const isZone2 = points === 2;
      const newPlayerScore = state.playerScore + (player === 'player' ? points : 0);
      const newOpponentScore = state.opponentScore + (player === 'opponent' ? points : 0);
      
      const isPenaltyWinner = state.round === 5;
      
      return {
        playerScore: newPlayerScore,
        opponentScore: newOpponentScore,
        stats: {
          ...state.stats,
          [player]: {
             ...state.stats[player],
             touches: state.stats[player].touches + 1,
             zone2Touches: state.stats[player].zone2Touches + (isZone2 ? 1 : 0)
          }
        },
        isReplaying: true,
        replayTime: 4, // 4 seconds of highlight
        replayData: { x, z, scorer: player },
        isGameActive: false
      };
    });
  },
  
  resumeFromReplay: () => {
    const { round, timeLeft } = get();
    if (round === 5) {
        set({
            isReplaying: false,
            isGameOver: true,
            replayData: null
        });
        return;
    }
    // Also forces positions by changing round somewhat or just the positions
    set({
      isReplaying: false,
      isGameActive: true,
      replayData: null,
      playerPosition: { x: -6, z: 6 },
      opponentPosition: { x: 6, z: -6 }
    });
  },

  tickTime: (dt) => {
    const { isGameActive, timeLeft, round, isReplaying, replayTime, playerScore, opponentScore } = get();
    
    if (isReplaying) {
        const newReplayTime = replayTime - dt;
        if (newReplayTime <= 0) {
            get().resumeFromReplay();
        } else {
            set({ replayTime: newReplayTime });
        }
        return;
    }
    
    if (!isGameActive) return;
    
    const newTime = timeLeft - dt;
    if (newTime <= 0) {
      set((state) => ({
         showRoundStats: true, 
         isGameActive: false,
         roundStats: [...state.roundStats, { player: playerScore, opponent: opponentScore }]
      }));
    } else {
      set({ timeLeft: newTime });
    }
  },

  startGame: () => {
    set({
      playerScore: 0,
      opponentScore: 0,
      round: 1,
      timeLeft: 60,
      isGameActive: true,
      isGameOver: false,
      playerWhiteCards: 0,
      showRoundStats: false,
      roundStats: [],
      stats: {
        player: { dives: 0, touches: 0, zone2Touches: 0 },
        opponent: { dives: 0, touches: 0, zone2Touches: 0 }
      },
      playerPosition: { x: -6, z: 6 },
      opponentPosition: { x: 6, z: -6 },
    });
  },

  nextRound: () => {
    set((state) => {
      const nextR = state.round + 1;
      if (nextR > 4) {
        if (state.playerScore === state.opponentScore) {
            // Sudden death penalty
            setTimeout(() => get().triggerPenalty('tiebreaker'), 0);
            return {
                round: 5, // 5 represents penalty
                timeLeft: 999, // practically infinite for sudden death
                isGameActive: false,
                showRoundStats: false
            };
        } else {
            return { isGameOver: true, showRoundStats: false, isGameActive: false };
        }
      }
      return {
        round: nextR,
        timeLeft: 60,
        isGameActive: true,
        showRoundStats: false,
        playerPosition: { x: -6, z: 6 },
        opponentPosition: { x: 6, z: -6 },
        playerWhiteCards: 0,
        opponentWhiteCards: 0,
      };
    });
  },

  resetGame: () => {
    set({
      playerScore: 0,
      opponentScore: 0,
      round: 1,
      timeLeft: 60,
      isGameActive: false,
      isGameOver: false,
      playerWhiteCards: 0,
      showRoundStats: false,
      roundStats: []
    });
  }
}));
