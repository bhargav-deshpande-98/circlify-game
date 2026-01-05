import type { GameConfig, Ring } from './types'
import { RING_COLORS } from './constants'

export function generateRing(radius: number, index: number, config: GameConfig): Ring {
  const gapAngle = config.gapAngle - Math.min(index * 0.012, 0.15)
  const rotationSpeed = (0.01 + Math.random() * 0.015) * (index % 2 === 0 ? 1 : -1)
  
  return {
    radius,
    thickness: config.ringThickness,
    gapStart: Math.random() * Math.PI * 2,
    gapSize: Math.max(0.3, gapAngle),
    rotationSpeed,
    color: RING_COLORS[index % RING_COLORS.length],
    index,
  }
}

// Normalize angle to [0, 2PI)
function normalizeAngle(angle: number): number {
  let a = angle % (Math.PI * 2)
  if (a < 0) a += Math.PI * 2
  return a
}

export function isSearchlightInGap(searchlightAngle: number, ring: Ring): boolean {
  const lightAngle = normalizeAngle(searchlightAngle)
  const gapStart = normalizeAngle(ring.gapStart)
  const gapEnd = normalizeAngle(ring.gapStart + ring.gapSize)
  
  if (gapStart <= gapEnd) {
    return lightAngle >= gapStart && lightAngle <= gapEnd
  } else {
    return lightAngle >= gapStart || lightAngle <= gapEnd
  }
}
