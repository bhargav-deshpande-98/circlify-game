import type { Particle, GameConfig } from './types'
import { RING_COLORS } from './constants'

export function createEscapeParticles(
  angle: number,
  radius: number,
  color: string,
  config: GameConfig
): Particle[] {
  const particles: Particle[] = []
  const x = config.centerX + Math.cos(angle) * radius
  const y = config.centerY + Math.sin(angle) * radius
  
  for (let i = 0; i < 15; i++) {
    const particleAngle = angle + (Math.random() - 0.5) * 0.8
    const speed = 3 + Math.random() * 5
    particles.push({
      x,
      y,
      vx: Math.cos(particleAngle) * speed,
      vy: Math.sin(particleAngle) * speed,
      radius: 2 + Math.random() * 5,
      alpha: 1,
      color,
    })
  }
  return particles
}

export function createDeathParticles(config: GameConfig): Particle[] {
  const particles: Particle[] = []
  for (let i = 0; i < 40; i++) {
    const angle = Math.random() * Math.PI * 2
    const speed = 1 + Math.random() * 4
    particles.push({
      x: config.centerX,
      y: config.centerY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      radius: 3 + Math.random() * 6,
      alpha: 1,
      color: RING_COLORS[Math.floor(Math.random() * RING_COLORS.length)],
    })
  }
  return particles
}

export function updateParticles(particles: Particle[], dt: number): Particle[] {
  return particles
    .map(p => ({
      ...p,
      x: p.x + p.vx * dt,
      y: p.y + p.vy * dt,
      alpha: p.alpha - 0.02 * dt,
      radius: p.radius * 0.98,
    }))
    .filter(p => p.alpha > 0)
}
