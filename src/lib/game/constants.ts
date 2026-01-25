import type { GameConfig } from './types'

export const createGameConfig = (width: number, height: number): GameConfig => {
  const scale = Math.min(width / 400, height / 700)
  return {
    width,
    height,
    centerX: width / 2,
    centerY: height / 2,
    searchlightSpeed: 0.04,
    searchlightLength: 250 * scale,
    searchlightWidth: 8 * scale,
    ringThickness: 18 * scale,
    ringGap: 8 * scale,
    minRingRadius: 45 * scale,
    maxRingRadius: 280 * scale,
    gapAngle: 0.45,
    shrinkSpeed: 0.25 * scale,
    shrinkAcceleration: 0.005 * scale,
    spawnRadius: 300 * scale,
  }
}

export const RING_COLORS = [
  '#ff6b6b', '#feca57', '#48dbfb', '#ff9ff3', '#54a0ff',
  '#5f27cd', '#00d2d3', '#ff9f43', '#10ac84', '#ee5a24',
]

export const COLORS = {
  background: '#1a1a2e',
  searchlight: '#ffffff',
  searchlightAligned: '#00ff88',
  searchlightGlow: 'rgba(255, 255, 255, 0.3)',
  searchlightGlowAligned: 'rgba(0, 255, 136, 0.4)',
  centerDot: '#ffffff',
  scoreText: '#ffffff',
}
