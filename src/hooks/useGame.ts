import { useCallback, useEffect, useRef, useState } from 'react'
import {
  type GameData,
  createGameConfig,
  generateRing,
  isSearchlightInGap,
  updateParticles,
  createEscapeParticles,
  createDeathParticles,
  renderGame,
  playEscapeSound,
  playDeathSound,
  playMissSound,
  initAudio,
} from '@/lib/game'

// Flutter Bridge type definition
declare global {
  interface Window {
    FlutterBridge?: {
      postMessage: (message: string) => void
    }
  }
}

const STORAGE_KEY = 'circlify-highscore'

function loadHighScore(): number {
  try {
    return parseInt(localStorage.getItem(STORAGE_KEY) || '0', 10)
  } catch {
    return 0
  }
}

function saveHighScore(score: number) {
  try {
    localStorage.setItem(STORAGE_KEY, score.toString())
  } catch {
    // Storage not available
  }
}

export function useGame(canvasRef: React.RefObject<HTMLCanvasElement | null>) {
  const [dimensions, setDimensions] = useState({ width: 360, height: 640 })
  const gameRef = useRef<GameData | null>(null)
  const animationRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number>(0)
  
  const initGame = useCallback((width: number, height: number): GameData => {
    const config = createGameConfig(width, height)
    
    const rings = []
    const numRings = 5
    const radiusStep = (config.maxRingRadius - config.minRingRadius - 60) / numRings
    
    for (let i = 0; i < numRings; i++) {
      const radius = config.minRingRadius + 70 + i * radiusStep
      rings.push(generateRing(radius, i, config))
    }
    
    return {
      state: 'idle',
      config,
      searchlightAngle: -Math.PI / 2,
      rings,
      particles: [],
      score: 0,
      highScore: loadHighScore(),
      shrinkSpeed: config.shrinkSpeed,
      nextRingIndex: numRings,
      deathReason: null,
    }
  }, [])
  
  const handleTap = useCallback(() => {
    if (!gameRef.current) return
    const game = gameRef.current
    
    initAudio()
    
    // Restart on game over
    if (game.state === 'gameover') {
      const { width, height } = game.config
      gameRef.current = initGame(width, height)
      return
    }
    
    // Start game from idle
    if (game.state === 'idle') {
      game.state = 'playing'
      return
    }
    
    // PLAYING STATE - Check alignment
    if (game.state === 'playing') {
      if (game.rings.length === 0) {
        return
      }
      
      const innerRing = game.rings[0]
      const aligned = isSearchlightInGap(game.searchlightAngle, innerRing)
      
      if (aligned) {
        // SUCCESS! Escape through the gap
        game.score += 1
        playEscapeSound(game.score)
        
        // Create particles
        game.particles = [
          ...game.particles,
          ...createEscapeParticles(game.searchlightAngle, innerRing.radius, innerRing.color, game.config)
        ]
        
        // Remove escaped ring
        game.rings.shift()
        
        // Spawn new outer ring
        if (game.rings.length < 7) {
          const outerRadius = game.rings.length > 0
            ? game.rings[game.rings.length - 1].radius + game.config.ringThickness + game.config.ringGap + 35
            : game.config.spawnRadius
          
          if (outerRadius < game.config.maxRingRadius + 100) {
            game.rings.push(generateRing(outerRadius, game.nextRingIndex, game.config))
            game.nextRingIndex++
          }
        }
        
        // Increase difficulty
        game.shrinkSpeed += game.config.shrinkAcceleration
        
        // Update high score
        if (game.score > game.highScore) {
          game.highScore = game.score
          saveHighScore(game.score)
        }
      } else {
        // FAIL! Tapped at wrong time - GAME OVER
        game.state = 'gameover'
        game.deathReason = 'wrong_tap'
        game.particles = [...game.particles, ...createDeathParticles(game.config)]
        playMissSound()

        // Notify Flutter app about game end
        if (window.FlutterBridge) {
          window.FlutterBridge.postMessage(JSON.stringify({
            event: 'gameEnd',
            score: game.score,
            highScore: game.highScore,
            deathReason: game.deathReason
          }))
        }
      }
    }
  }, [initGame])
  
  const gameLoop = useCallback((timestamp: number) => {
    if (!gameRef.current || !canvasRef.current) {
      animationRef.current = requestAnimationFrame(gameLoop)
      return
    }
    
    const ctx = canvasRef.current.getContext('2d')
    if (!ctx) {
      animationRef.current = requestAnimationFrame(gameLoop)
      return
    }
    
    const deltaTime = lastTimeRef.current ? timestamp - lastTimeRef.current : 16.67
    lastTimeRef.current = timestamp
    const dt = deltaTime / 16.67
    
    const game = gameRef.current
    const { config } = game
    
    if (game.state === 'playing' || game.state === 'idle') {
      // Rotate searchlight
      game.searchlightAngle += config.searchlightSpeed * dt
      
      // Rotate rings
      game.rings.forEach(ring => {
        ring.gapStart += ring.rotationSpeed * dt
      })
      
      if (game.state === 'playing') {
        // Shrink rings (closing in!)
        game.rings.forEach(ring => {
          ring.radius -= game.shrinkSpeed * dt
        })
        
        // Check if swallowed
        if (game.rings.length > 0) {
          const innerRing = game.rings[0]
          const innerEdge = innerRing.radius - innerRing.thickness / 2
          
          if (innerEdge < config.minRingRadius) {
            game.state = 'gameover'
            game.deathReason = 'swallowed'
            game.particles = [...game.particles, ...createDeathParticles(config)]
            playDeathSound()

            // Notify Flutter app about game end
            if (window.FlutterBridge) {
              window.FlutterBridge.postMessage(JSON.stringify({
                event: 'gameEnd',
                score: game.score,
                highScore: game.highScore,
                deathReason: game.deathReason
              }))
            }
          }
        }
        
        // Clean up collapsed rings
        game.rings = game.rings.filter(ring => ring.radius > config.minRingRadius - 20)
        
        // Spawn new outer rings
        if (game.rings.length > 0 && game.rings.length < 6) {
          const outerRing = game.rings[game.rings.length - 1]
          if (outerRing.radius < config.maxRingRadius - 60) {
            const newRadius = config.maxRingRadius + 20
            game.rings.push(generateRing(newRadius, game.nextRingIndex, config))
            game.nextRingIndex++
          }
        }
      }
    }
    
    // Update particles
    game.particles = updateParticles(game.particles, dt)
    
    // Render
    renderGame(ctx, game)
    
    animationRef.current = requestAnimationFrame(gameLoop)
  }, [canvasRef])
  
  // Handle resize
  useEffect(() => {
    const updateDimensions = () => {
      const width = Math.min(window.innerWidth, 400)
      const height = Math.min(window.innerHeight, 700)
      setDimensions({ width, height })
    }
    
    updateDimensions()
    window.addEventListener('resize', updateDimensions)
    return () => window.removeEventListener('resize', updateDimensions)
  }, [])
  
  // Initialize game
  useEffect(() => {
    gameRef.current = initGame(dimensions.width, dimensions.height)
  }, [dimensions, initGame])
  
  // Start game loop
  useEffect(() => {
    animationRef.current = requestAnimationFrame(gameLoop)
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current)
      }
    }
  }, [gameLoop])
  
  return {
    dimensions,
    handleTap,
  }
}
