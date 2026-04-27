<template>
  <canvas
    ref="canvas"
    :width="canvasWidth"
    :height="canvasHeight"
    class="game-canvas"
  ></canvas>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { ZONE_TYPES, RESOURCE_TYPES } from '../game/WorldMap.js'
import { ANIMAL_TYPES } from '../game/AnimalSystem.js'

const props = defineProps({
  worldMap: {
    type: Object,
    required: true
  },
  player: {
    type: Object,
    required: true
  },
  dayNightCycle: {
    type: Object,
    required: true
  },
  gameState: {
    type: Object,
    required: true
  },
  animalSystem: {
    type: Object,
    default: null
  }
})

const canvas = ref(null)
const canvasWidth = 800
const canvasHeight = 600
let ctx = null
let animationFrame = null
let keysPressed = new Set()
let isLoopRunning = false

const emit = defineEmits(['move', 'gather', 'sleep', 'catchRabbit', 'attackWolf'])

function initCanvas() {
  if (canvas.value) {
    ctx = canvas.value.getContext('2d')
    if (!ctx) {
      console.error('Failed to get canvas 2D context')
      return false
    }
    ctx.imageSmoothingEnabled = false
    return true
  }
  return false
}

function canRender() {
  return ctx && 
         props.worldMap && 
         props.player && 
         props.dayNightCycle &&
         props.worldMap.zones &&
         props.worldMap.resourcePoints
}

onMounted(async () => {
  await nextTick()
  
  if (!initCanvas()) {
    console.error('Canvas initialization failed')
    return
  }
  
  window.addEventListener('keydown', handleKeyDown)
  window.addEventListener('keyup', handleKeyUp)
  
  const checkAndStart = () => {
    if (canRender()) {
      startGameLoop()
    } else {
      setTimeout(checkAndStart, 100)
    }
  }
  checkAndStart()
})

onUnmounted(() => {
  stopGameLoop()
  window.removeEventListener('keydown', handleKeyDown)
  window.removeEventListener('keyup', handleKeyUp)
})

function handleKeyDown(e) {
  keysPressed.add(e.key.toLowerCase())
  
  if (e.key === ' ' || e.key === 'Space') {
    e.preventDefault()
    if (props.animalSystem) {
      const animals = props.animalSystem.getVisibleAnimals(props.worldMap)
      let hasWolfNearby = false
      let hasRabbitNearby = false
      
      for (const animal of animals) {
        const distance = Math.abs(animal.col - props.player.col) + Math.abs(animal.row - props.player.row)
        if (animal.type === 'wolf' && distance <= 2) {
          hasWolfNearby = true
        }
        if (animal.type === 'rabbit' && distance <= 1) {
          hasRabbitNearby = true
        }
      }
      
      if (hasWolfNearby) {
        emit('attackWolf')
        return
      }
      
      if (hasRabbitNearby) {
        emit('catchRabbit')
        return
      }
    }
    emit('gather')
  }
  
  if (e.key.toLowerCase() === 'r') {
    emit('sleep')
  }
}

function handleKeyUp(e) {
  keysPressed.delete(e.key.toLowerCase())
}

function handleInput() {
  if (!props.player || props.player.isGathering) return
  
  if (keysPressed.has('w') || keysPressed.has('arrowup')) {
    emit('move', 'up')
  }
  if (keysPressed.has('s') || keysPressed.has('arrowdown')) {
    emit('move', 'down')
  }
  if (keysPressed.has('a') || keysPressed.has('arrowleft')) {
    emit('move', 'left')
  }
  if (keysPressed.has('d') || keysPressed.has('arrowright')) {
    emit('move', 'right')
  }
}

function startGameLoop() {
  if (isLoopRunning) return
  isLoopRunning = true
  
  function gameLoop() {
    if (!isLoopRunning) return
    
    if (canRender() && !props.gameState.isPaused) {
      handleInput()
      render()
    }
    
    animationFrame = requestAnimationFrame(gameLoop)
  }
  gameLoop()
}

function stopGameLoop() {
  isLoopRunning = false
  if (animationFrame) {
    cancelAnimationFrame(animationFrame)
    animationFrame = null
  }
}

function render() {
  if (!canRender()) return
  
  ctx.fillStyle = '#1a1a2e'
  ctx.fillRect(0, 0, canvasWidth, canvasHeight)
  
  try {
    renderZones()
    renderResourcePoints()
    renderAnimals()
    renderFog()
    renderPlayer()
    renderGatheringProgress()
    renderTimeIndicator()
  } catch (e) {
    console.error('Render error:', e)
  }
}

function renderZones() {
  const tileSize = props.worldMap.tileSize
  
  props.worldMap.zones.forEach(zone => {
    if (!zone.revealed) return
    
    const b = zone.bounds
    const config = props.worldMap.getZoneConfig(zone.type)
    
    let color = config.color
    if (props.dayNightCycle.isNight) {
      color = darkenColor(color, 0.4)
    }
    
    ctx.fillStyle = color
    ctx.fillRect(
      b.startCol * tileSize,
      b.startRow * tileSize,
      (b.endCol - b.startCol + 1) * tileSize,
      (b.endRow - b.startRow + 1) * tileSize
    )
    
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'
    ctx.lineWidth = 1
    for (let row = b.startRow; row <= b.endRow; row++) {
      for (let col = b.startCol; col <= b.endCol; col++) {
        ctx.strokeRect(col * tileSize, row * tileSize, tileSize, tileSize)
      }
    }
    
    ctx.fillStyle = 'rgba(255,255,255,0.3)'
    ctx.font = '14px Microsoft YaHei'
    ctx.textAlign = 'center'
    const centerX = (b.startCol + (b.endCol - b.startCol) / 2) * tileSize + tileSize / 2
    const centerY = (b.startRow + (b.endRow - b.startRow) / 2) * tileSize + tileSize / 2
    ctx.fillText(config.name, centerX, centerY)
  })
}

function renderResourcePoints() {
  const tileSize = props.worldMap.tileSize
  
  props.worldMap.resourcePoints.forEach(point => {
    if (!props.worldMap.isTileRevealed(point.col, point.row)) return
    if (point.collected && point.type !== 'shelter') return
    
    const x = point.col * tileSize + tileSize / 2
    const y = point.row * tileSize + tileSize / 2
    
    ctx.font = '20px Arial'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    
    let icon = ''
    switch (point.type) {
      case 'shelter':
        icon = '🏕️'
        break
      case 'wood':
        icon = '🌲'
        break
      case 'stone':
        icon = '🪨'
        break
      case 'fish':
        icon = '🐟'
        break
      case 'bamboo':
        icon = '🎋'
        break
      case 'fruit':
        icon = '🍎'
        break
      case 'herb':
        icon = '🌿'
        break
      case 'metal':
        icon = '⚙️'
        break
      case 'shell':
        icon = '🐚'
        break
      case 'water':
        icon = '💧'
        break
      default:
        icon = '❓'
    }
    
    ctx.fillText(icon, x, y)
  })
}

function renderFog() {
  const tileSize = props.worldMap.tileSize
  
  for (let row = 0; row < props.worldMap.rows; row++) {
    for (let col = 0; col < props.worldMap.cols; col++) {
      if (props.worldMap.fog[row][col]) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.85)'
        ctx.fillRect(col * tileSize, row * tileSize, tileSize, tileSize)
        
        ctx.fillStyle = 'rgba(50, 50, 50, 0.5)'
        ctx.fillRect(col * tileSize + 2, row * tileSize + 2, tileSize - 4, tileSize - 4)
      }
    }
  }
}

function renderPlayer() {
  const tileSize = props.worldMap.tileSize
  const x = props.player.col * tileSize + tileSize / 2
  const y = props.player.row * tileSize + tileSize / 2
  
  ctx.beginPath()
  ctx.arc(x, y, tileSize / 3, 0, Math.PI * 2)
  ctx.fillStyle = props.player.isInCamp ? '#FFD700' : '#FF6B6B'
  ctx.fill()
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 2
  ctx.stroke()
  
  ctx.fillStyle = '#fff'
  ctx.font = '16px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  
  let directionIcon = '●'
  switch (props.player.direction) {
    case 'up':
      directionIcon = '▲'
      break
    case 'down':
      directionIcon = '▼'
      break
    case 'left':
      directionIcon = '◀'
      break
    case 'right':
      directionIcon = '▶'
      break
  }
  ctx.fillText(directionIcon, x, y)
}

function renderAnimals() {
  if (!props.animalSystem) return
  
  const tileSize = props.worldMap.tileSize
  const visibleAnimals = props.animalSystem.getVisibleAnimals(props.worldMap)
  
  visibleAnimals.forEach(animal => {
    if (!animal.isAlive) return
    
    const x = animal.col * tileSize + tileSize / 2
    const y = animal.row * tileSize + tileSize / 2
    const radius = tileSize / 3
    
    if (animal.shape === 'circle') {
      ctx.beginPath()
      ctx.arc(x, y, radius, 0, Math.PI * 2)
      ctx.fillStyle = animal.color
      ctx.fill()
      ctx.strokeStyle = animal.borderColor
      ctx.lineWidth = 2
      ctx.stroke()
      
      ctx.fillStyle = '#333'
      ctx.beginPath()
      ctx.arc(x - 3, y - 2, 2, 0, Math.PI * 2)
      ctx.arc(x + 3, y - 2, 2, 0, Math.PI * 2)
      ctx.fill()
      
      ctx.fillStyle = '#FFB6C1'
      ctx.beginPath()
      ctx.ellipse(x - 6, y - radius + 2, 3, 5, -0.3, 0, Math.PI * 2)
      ctx.ellipse(x + 6, y - radius + 2, 3, 5, 0.3, 0, Math.PI * 2)
      ctx.fill()
    } else if (animal.shape === 'triangle') {
      ctx.beginPath()
      ctx.moveTo(x, y - radius)
      ctx.lineTo(x - radius, y + radius * 0.8)
      ctx.lineTo(x + radius, y + radius * 0.8)
      ctx.closePath()
      ctx.fillStyle = animal.color
      ctx.fill()
      ctx.strokeStyle = animal.borderColor
      ctx.lineWidth = 2
      ctx.stroke()
      
      ctx.fillStyle = '#FF4444'
      ctx.beginPath()
      ctx.arc(x - 4, y - 2, 2, 0, Math.PI * 2)
      ctx.arc(x + 4, y - 2, 2, 0, Math.PI * 2)
      ctx.fill()
      
      if (animal.health < animal.maxHealth) {
        const barWidth = tileSize
        const barHeight = 5
        const barX = x - barWidth / 2
        const barY = y - radius - 10
        
        ctx.fillStyle = '#333'
        ctx.fillRect(barX, barY, barWidth, barHeight)
        
        const healthPercent = animal.health / animal.maxHealth
        ctx.fillStyle = '#FF4444'
        ctx.fillRect(barX, barY, barWidth * healthPercent, barHeight)
        
        ctx.strokeStyle = '#fff'
        ctx.lineWidth = 1
        ctx.strokeRect(barX, barY, barWidth, barHeight)
      }
    }
  })
}

function renderGatheringProgress() {
  if (!props.player.isGathering || !props.player.gatheringTarget) return
  
  const tileSize = props.worldMap.tileSize
  const targetX = props.player.gatheringTarget.col * tileSize
  const targetY = props.player.gatheringTarget.row * tileSize
  
  const barWidth = tileSize
  const barHeight = 8
  const barX = targetX
  const barY = targetY - 15
  
  ctx.fillStyle = '#333'
  ctx.fillRect(barX, barY, barWidth, barHeight)
  
  const progress = props.player.gatheringProgress / 100
  ctx.fillStyle = progress >= 1 ? '#4CAF50' : '#FFD700'
  ctx.fillRect(barX, barY, barWidth * progress, barHeight)
  
  ctx.strokeStyle = '#fff'
  ctx.lineWidth = 1
  ctx.strokeRect(barX, barY, barWidth, barHeight)
}

function renderTimeIndicator() {
  const timeDisplay = props.dayNightCycle.getTimeDisplay()
  const day = props.dayNightCycle.getDay()
  const isNight = props.dayNightCycle.isNight
  
  ctx.fillStyle = 'rgba(0, 0, 0, 0.7)'
  ctx.fillRect(10, 10, 120, 50)
  
  ctx.fillStyle = isNight ? '#87CEEB' : '#FFD700'
  ctx.font = '20px Arial'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'top'
  ctx.fillText(isNight ? '🌙' : '☀️', 20, 18)
  
  ctx.fillStyle = '#fff'
  ctx.font = '12px Microsoft YaHei'
  ctx.fillText(`第 ${day} 天`, 50, 15)
  ctx.fillText(timeDisplay, 50, 35)
}

function darkenColor(color, amount) {
  const hex = color.replace('#', '')
  const r = Math.max(0, Math.floor(parseInt(hex.substr(0, 2), 16) * (1 - amount)))
  const g = Math.max(0, Math.floor(parseInt(hex.substr(2, 2), 16) * (1 - amount)))
  const b = Math.max(0, Math.floor(parseInt(hex.substr(4, 2), 16) * (1 - amount)))
  return `rgb(${r}, ${g}, ${b})`
}

watch(() => props.gameState, () => {
  if (props.gameState.isPaused) {
    stopGameLoop()
  }
}, { deep: true })
</script>

<style scoped>
.game-canvas {
  display: block;
  background: #1a1a2e;
  image-rendering: pixelated;
}
</style>
