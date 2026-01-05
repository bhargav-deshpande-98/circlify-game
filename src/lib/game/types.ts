export type GameState = 'idle' | 'playing' | 'gameover'
export type DeathReason = 'wrong_tap' | 'swallowed' | null

export interface GameConfig {
  width: number
  height: number
  centerX: number
  centerY: number
  searchlightSpeed: number
  searchlightLength: number
  searchlightWidth: number
  ringThickness: number
  ringGap: number
  minRingRadius: number
  maxRingRadius: number
  gapAngle: number
  shrinkSpeed: number
  shrinkAcceleration: number
  spawnRadius: number
}

export interface Ring {
  radius: number
  thickness: number
  gapStart: number
  gapSize: number
  rotationSpeed: number
  color: string
  index: number
}

export interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
  alpha: number
  color: string
}

export interface GameData {
  state: GameState
  config: GameConfig
  searchlightAngle: number
  rings: Ring[]
  particles: Particle[]
  score: number
  highScore: number
  shrinkSpeed: number
  nextRingIndex: number
  deathReason: DeathReason
}
