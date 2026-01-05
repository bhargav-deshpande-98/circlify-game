import type { GameData, GameConfig, Ring, Particle } from './types'
import { COLORS } from './constants'
import { isSearchlightInGap } from './physics'

export function drawBackground(ctx: CanvasRenderingContext2D, config: GameConfig) {
  const gradient = ctx.createRadialGradient(
    config.centerX, config.centerY, 0,
    config.centerX, config.centerY, config.maxRingRadius
  )
  gradient.addColorStop(0, '#2d3561')
  gradient.addColorStop(1, COLORS.background)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, config.width, config.height)
}

export function drawRing(
  ctx: CanvasRenderingContext2D,
  ring: Ring,
  config: GameConfig,
  isInnermost = false
) {
  ctx.save()
  ctx.translate(config.centerX, config.centerY)
  
  ctx.beginPath()
  ctx.strokeStyle = ring.color
  ctx.lineWidth = ring.thickness
  ctx.lineCap = 'round'
  
  const gapEnd = ring.gapStart + ring.gapSize
  ctx.arc(0, 0, ring.radius, gapEnd, ring.gapStart + Math.PI * 2, false)
  ctx.stroke()
  
  ctx.shadowColor = ring.color
  ctx.shadowBlur = isInnermost ? 20 : 10
  ctx.stroke()
  ctx.shadowBlur = 0
  
  // Gap markers for innermost ring
  if (isInnermost) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
    ctx.beginPath()
    ctx.arc(Math.cos(ring.gapStart) * ring.radius, Math.sin(ring.gapStart) * ring.radius, 5, 0, Math.PI * 2)
    ctx.fill()
    ctx.beginPath()
    ctx.arc(Math.cos(gapEnd) * ring.radius, Math.sin(gapEnd) * ring.radius, 5, 0, Math.PI * 2)
    ctx.fill()
    
    // Subtle green arc showing safe zone
    ctx.strokeStyle = 'rgba(0, 255, 136, 0.2)'
    ctx.lineWidth = ring.thickness
    ctx.beginPath()
    ctx.arc(0, 0, ring.radius, ring.gapStart, gapEnd, false)
    ctx.stroke()
  }
  
  ctx.restore()
}

export function drawSearchlight(
  ctx: CanvasRenderingContext2D,
  angle: number,
  config: GameConfig,
  innerRadius: number,
  isAligned: boolean
) {
  const length = Math.min(config.searchlightLength, innerRadius + 20)
  const endX = config.centerX + Math.cos(angle) * length
  const endY = config.centerY + Math.sin(angle) * length
  
  const beamColor = isAligned ? COLORS.searchlightAligned : COLORS.searchlight
  const glowColor = isAligned ? COLORS.searchlightGlowAligned : COLORS.searchlightGlow
  
  ctx.save()
  
  // Outer glow
  ctx.strokeStyle = glowColor
  ctx.lineWidth = config.searchlightWidth * 4
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(config.centerX, config.centerY)
  ctx.lineTo(endX, endY)
  ctx.stroke()
  
  // Main beam
  ctx.strokeStyle = beamColor
  ctx.lineWidth = config.searchlightWidth
  ctx.shadowColor = beamColor
  ctx.shadowBlur = 25
  ctx.beginPath()
  ctx.moveTo(config.centerX, config.centerY)
  ctx.lineTo(endX, endY)
  ctx.stroke()
  
  // Beam tip
  ctx.fillStyle = beamColor
  ctx.beginPath()
  ctx.arc(endX, endY, config.searchlightWidth, 0, Math.PI * 2)
  ctx.fill()
  
  // Center dot
  ctx.shadowBlur = 15
  ctx.fillStyle = beamColor
  ctx.beginPath()
  ctx.arc(config.centerX, config.centerY, 10, 0, Math.PI * 2)
  ctx.fill()
  
  ctx.restore()
}

export function drawDangerZone(
  ctx: CanvasRenderingContext2D,
  innerRadius: number,
  config: GameConfig
) {
  const threshold = config.minRingRadius + 40
  if (innerRadius < threshold) {
    const alpha = 1 - (innerRadius - config.minRingRadius) / 40
    const pulse = Math.sin(Date.now() / 100) * 0.1 + 0.15
    ctx.fillStyle = `rgba(255, 0, 0, ${alpha * pulse})`
    ctx.beginPath()
    ctx.arc(config.centerX, config.centerY, innerRadius, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawParticles(ctx: CanvasRenderingContext2D, particles: Particle[]) {
  particles.forEach(p => {
    ctx.globalAlpha = p.alpha
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2)
    ctx.fill()
  })
  ctx.globalAlpha = 1
}

export function drawUI(
  ctx: CanvasRenderingContext2D,
  score: number,
  highScore: number,
  state: GameData['state'],
  config: GameConfig,
  deathReason: string | null,
  isAligned: boolean
) {
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  
  // Score
  ctx.font = `bold ${Math.min(config.width * 0.12, 48)}px Arial`
  ctx.fillStyle = 'rgba(255,255,255,0.25)'
  ctx.fillText(score.toString(), config.width / 2, 60)
  
  // High score
  if (highScore > 0) {
    ctx.font = 'bold 14px Arial'
    ctx.fillStyle = 'rgba(255,255,255,0.2)'
    ctx.fillText(`BEST: ${highScore}`, config.width / 2, 100)
  }
  
  // Alignment indicator during play
  if (state === 'playing') {
    ctx.font = 'bold 16px Arial'
    ctx.fillStyle = isAligned ? 'rgba(0, 255, 136, 0.9)' : 'rgba(255, 100, 100, 0.5)'
    ctx.fillText(isAligned ? '✓ TAP NOW!' : '✗ WAIT...', config.width / 2, 130)
  }
  
  // Instructions
  if (state === 'idle') {
    ctx.font = 'bold 18px Arial'
    ctx.fillStyle = 'rgba(255,255,255,0.9)'
    ctx.fillText('TAP WHEN BEAM IS GREEN', config.width / 2, config.height - 110)
    
    ctx.font = '14px Arial'
    ctx.fillStyle = '#00ff88'
    ctx.fillText('Green beam = Safe to tap!', config.width / 2, config.height - 80)
    
    ctx.font = '14px Arial'
    ctx.fillStyle = '#ff6b6b'
    ctx.fillText('White beam = DO NOT tap!', config.width / 2, config.height - 55)
    
    ctx.font = '12px Arial'
    ctx.fillStyle = 'rgba(255,255,255,0.4)'
    ctx.fillText('Tap to start', config.width / 2, config.height - 30)
  }
  
  // Game over
  if (state === 'gameover') {
    ctx.fillStyle = 'rgba(0,0,0,0.7)'
    ctx.fillRect(0, 0, config.width, config.height)
    
    ctx.font = 'bold 36px Arial'
    ctx.fillStyle = '#ff6b6b'
    ctx.fillText(
      deathReason === 'wrong_tap' ? 'WRONG TIMING!' : 'SWALLOWED!',
      config.width / 2,
      config.height / 2 - 40
    )
    
    ctx.font = '16px Arial'
    ctx.fillStyle = 'rgba(255,255,255,0.6)'
    ctx.fillText(
      deathReason === 'wrong_tap' 
        ? 'You tapped when the beam was WHITE!' 
        : 'The rings closed in on you!',
      config.width / 2,
      config.height / 2
    )
    
    ctx.font = 'bold 28px Arial'
    ctx.fillStyle = COLORS.scoreText
    ctx.fillText(`SCORE: ${score}`, config.width / 2, config.height / 2 + 45)
    
    ctx.font = 'bold 16px Arial'
    ctx.fillStyle = 'rgba(255,255,255,0.7)'
    ctx.fillText('TAP TO RETRY', config.width / 2, config.height / 2 + 90)
  }
}

export function renderGame(ctx: CanvasRenderingContext2D, game: GameData) {
  const { config, state, searchlightAngle, rings, particles, score, highScore, deathReason } = game
  
  // Check alignment for visual feedback
  const isAligned = rings.length > 0 && isSearchlightInGap(searchlightAngle, rings[0])
  
  drawBackground(ctx, config)
  
  // Danger zone
  if (rings.length > 0) {
    const innerRadius = rings[0].radius - rings[0].thickness / 2
    drawDangerZone(ctx, innerRadius, config)
  }
  
  // Rings (outer to inner)
  for (let i = rings.length - 1; i >= 0; i--) {
    drawRing(ctx, rings[i], config, i === 0)
  }
  
  // Searchlight (with alignment color)
  const innerRadius = rings.length > 0
    ? rings[0].radius - rings[0].thickness / 2
    : config.searchlightLength
  if (state !== 'gameover') {
    drawSearchlight(ctx, searchlightAngle, config, innerRadius, isAligned)
  }
  
  // Particles
  drawParticles(ctx, particles)
  
  // UI
  drawUI(ctx, score, highScore, state, config, deathReason, isAligned)
}
