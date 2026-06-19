export const playerStore = {
  movement: { x: 0, y: 0 },
  position: { x: 0, z: 0 },
  lampPosition: { x: -7, y: 4, z: 7 },
  shadowTimer: 0,
  rollTrigger: 0,
  diveTrigger: 0,
  occluded: false,
  triggerRoll: () => {
    playerStore.rollTrigger = Date.now();
  },
  triggerDive: () => {
    playerStore.diveTrigger = Date.now();
  }
};

