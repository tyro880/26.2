<template>
  <div class="game-container" :class="{ 'game-over': gameState.isGameOver }">
    <div class="canvas-wrapper">
      <GameCanvas
        :worldMap="worldMap"
        :player="player"
        :dayNightCycle="dayNightCycle"
        :gameState="gameState"
        :animalSystem="animalSystem"
        @move="handleMove"
        @gather="handleGather"
        @sleep="handleSleep"
        @catchRabbit="handleCatchRabbit"
        @attackWolf="handleAttackWolf"
      />
    </div>
    <GameUI
      :stats="survivalStats"
      :inventory="inventory"
      :player="player"
      :craftingSystem="craftingSystem"
      :eventEngine="eventEngine"
      :dayNightCycle="dayNightCycle"
      :worldMap="worldMap"
      :currentEvent="currentEvent"
      :combatEnemy="combatEnemy"
      @build="handleBuild"
      @craft="handleCraft"
      @eventChoice="handleEventChoice"
      @fight="handleFight"
      @flee="handleFlee"
      @restart="restartGame"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, reactive } from 'vue'
import GameCanvas from './components/GameCanvas.vue'
import GameUI from './components/GameUI.vue'
import { WorldMap, ZONE_TYPES, RESOURCE_TYPES } from './game/WorldMap.js'
import { SurvivalStats } from './game/SurvivalStats.js'
import { Inventory } from './game/Inventory.js'
import { Player, ENEMY_TYPES } from './game/Player.js'
import { CraftingSystem } from './game/CraftingSystem.js'
import { ExploreSystem } from './game/ExploreSystem.js'
import { EventEngine } from './game/EventEngine.js'
import { DayNightCycle } from './game/DayNightCycle.js'
import { AnimalSystem } from './game/AnimalSystem.js'

function initGameData() {
  const wm = new WorldMap()
  const ss = new SurvivalStats()
  const inv = new Inventory(20)
  const p = new Player()
  const cs = new CraftingSystem()
  const es = new ExploreSystem()
  const ee = new EventEngine()
  const dnc = new DayNightCycle()
  const as = new AnimalSystem(3)

  inv.addItem('wood', 5)
  inv.addItem('stone', 3)
  inv.addItem('stone_axe', 1)

  ee.generateWeather()

  return {
    worldMap: wm,
    survivalStats: ss,
    inventory: inv,
    player: p,
    craftingSystem: cs,
    exploreSystem: es,
    eventEngine: ee,
    dayNightCycle: dnc,
    animalSystem: as
  }
}

const initialData = initGameData()

const worldMap = ref(initialData.worldMap)
const survivalStats = ref(initialData.survivalStats)
const inventory = ref(initialData.inventory)
const player = ref(initialData.player)
const craftingSystem = ref(initialData.craftingSystem)
const exploreSystem = ref(initialData.exploreSystem)
const eventEngine = ref(initialData.eventEngine)
const dayNightCycle = ref(initialData.dayNightCycle)
const animalSystem = ref(initialData.animalSystem)

const gameState = reactive({
  isPaused: false,
  isGameOver: false
})

const currentEvent = ref(null)
const combatEnemy = ref(null)

const dailyData = reactive({
  actions: [],
  events: [],
  resourcesGathered: [],
  buildingsBuilt: []
})

let gameLoopInterval = null
let moveCooldown = false

function initGame() {
  const newData = initGameData()
  worldMap.value = newData.worldMap
  survivalStats.value = newData.survivalStats
  inventory.value = newData.inventory
  player.value = newData.player
  craftingSystem.value = newData.craftingSystem
  exploreSystem.value = newData.exploreSystem
  eventEngine.value = newData.eventEngine
  dayNightCycle.value = newData.dayNightCycle
  animalSystem.value = newData.animalSystem

  resetDailyData()
  gameState.isGameOver = false
}

function resetDailyData() {
  dailyData.actions = []
  dailyData.events = []
  dailyData.resourcesGathered = []
  dailyData.buildingsBuilt = []
}

function startGameLoop() {
  gameLoopInterval = setInterval(() => {
    if (gameState.isPaused || gameState.isGameOver) return

    updateGame()
  }, 1000)
}

function stopGameLoop() {
  if (gameLoopInterval) {
    clearInterval(gameLoopInterval)
    gameLoopInterval = null
  }
}

function updateGame() {
  const timeResult = dayNightCycle.value.updateTime(10)
  
  if (timeResult.dayPassed) {
    generateDiary()
    eventEngine.value.generateWeather()
    exploreSystem.value.resetDaily()
    resetDailyData()
  }

  survivalStats.value.update(
    1,
    dayNightCycle.value.isNight,
    player.value.isInCamp,
    eventEngine.value.currentWeather
  )

  if (player.value.isGathering) {
    const gatherResult = player.value.updateGathering(survivalStats.value, 1)
    if (gatherResult && gatherResult.complete) {
      handleGatherComplete(gatherResult)
    }
  }

  const currentTime = Date.now()
  const animalResult = animalSystem.value.update(
    player.value,
    worldMap.value,
    survivalStats.value,
    inventory.value,
    currentTime
  )

  if (animalResult && animalResult.damageTaken > 0) {
    addDailyAction(`被狼攻击，受到 ${animalResult.damageTaken} 点伤害`)
  }

  if (survivalStats.value.isDead) {
    gameState.isGameOver = true
    stopGameLoop()
  }
}

function handleMove(direction) {
  if (moveCooldown || player.value.isGathering) return
  if (survivalStats.value.stamina < 1) return

  moveCooldown = true
  
  const moved = player.value.move(direction, worldMap.value)
  
  if (moved) {
    player.value.updatePosition()
    survivalStats.value.consumeStamina(1)
    
    const zoneChange = player.value.checkZoneChange(worldMap.value)
    if (zoneChange) {
      if (zoneChange.type === 'zone_revealed') {
        addDailyAction(`发现了新区域：${zoneChange.zoneName}`)
      }
    }
  }

  setTimeout(() => {
    moveCooldown = false
  }, 150)
}

function handleGather() {
  if (player.value.isGathering) return

  const resourcePoint = worldMap.value.getResourcePointAt(player.value.col, player.value.row)
  
  if (resourcePoint) {
    if (resourcePoint.type === 'shelter') {
      return
    }
    
    const result = player.value.startGathering(resourcePoint, inventory.value, survivalStats.value)
    if (!result.success) {
      console.log(result.reason)
    }
  }
}

function handleGatherComplete(result) {
  if (!result.success) return

  worldMap.value.collectResource(result.pointId)

  const added = inventory.value.addItem(result.resourceType, result.quantity)
  
  if (added) {
    addDailyAction(`采集了 ${result.quantity} 个 ${getItemName(result.resourceType)}`)
    addResourceGathered(result.resourceType, result.quantity)
  }

  if (result.extraItems && result.extraItems.length > 0) {
    result.extraItems.forEach(item => {
      inventory.value.addItem(item.type, item.quantity)
      addResourceGathered(item.type, item.quantity)
    })
  }

  if (result.resourceType === 'wood' || result.resourceType === 'bamboo') {
    const toolResult = inventory.value.useTool('stone_axe')
    if (toolResult === 'broken') {
      addDailyAction('石斧损坏了')
    }
  }

  if (result.resourceType === 'fish') {
    const toolResult = inventory.value.useTool('fish_spear')
    if (toolResult === 'broken') {
      addDailyAction('鱼叉损坏了')
    }
  }

  if (Math.random() < 0.15) {
    triggerRandomEvent()
  }
}

function handleCatchRabbit() {
  const result = animalSystem.value.tryCatchRabbit(player.value, inventory.value)
  
  if (result.success) {
    addDailyAction('捕获了一只兔子')
    result.loot.forEach(item => {
      addResourceGathered(item.type, item.quantity)
    })
  }
}

function handleAttackWolf() {
  const result = animalSystem.value.attackWolf(player.value, inventory.value, survivalStats.value)
  
  if (result.success) {
    if (result.killed) {
      addDailyAction('击败了一只狼')
      result.loot.forEach(item => {
        addResourceGathered(item.type, item.quantity)
      })
      if (result.toolBroken) {
        addDailyAction('石斧在战斗中损坏了')
      }
    } else {
      addDailyAction(`攻击了狼，造成 ${Math.round(result.damageDealt)} 点伤害，狼还剩 ${Math.round(result.remainingHealth)} 生命值`)
    }
  } else {
    console.log(result.reason)
  }
}

function handleSleep() {
  if (!player.value.isInCamp) return
  
  const shelterPoint = worldMap.value.resourcePoints.find(p => p.type === 'shelter')
  if (!shelterPoint) return
  
  const atShelter = (player.value.col === shelterPoint.col && player.value.row === shelterPoint.row) ||
                    (Math.abs(player.value.col - shelterPoint.col) <= 1 && 
                     Math.abs(player.value.row - shelterPoint.row) <= 1)
  
  if (!atShelter) return

  if (!dayNightCycle.value.canSleep(player.value)) {
    return
  }

  const sleepResult = dayNightCycle.value.sleep(
    player.value,
    survivalStats.value,
    craftingSystem.value,
    inventory.value,
    worldMap.value
  )

  if (sleepResult.success) {
    addDailyAction('在营地休息过夜')
    if (sleepResult.effects.waterProduced > 0) {
      addDailyAction(`净水装置产出 ${sleepResult.effects.waterProduced} 淡水`)
    }
    if (sleepResult.effects.foodProduced > 0) {
      addDailyAction(`陷阱捕获 ${sleepResult.effects.foodProduced} 条鱼`)
    }
  }
}

function handleBuild(buildingType) {
  const result = craftingSystem.value.build(buildingType, inventory.value)
  
  if (result.success) {
    if (result.isUpgrade) {
      addDailyAction(`升级了 ${getBuildingName(buildingType)} 到 ${result.newLevel} 级`)
    } else {
      addDailyAction(`建造了 ${getBuildingName(buildingType)}`)
    }
    dailyData.buildingsBuilt.push(getBuildingName(buildingType))

    if (buildingType === 'workbench') {
      craftingSystem.value.unlockRecipesByWorkbench()
    }
  }
}

function handleCraft(recipeType) {
  const result = craftingSystem.value.craft(recipeType, inventory.value)
  
  if (result.success) {
    addDailyAction(`制作了 ${getItemName(recipeType)}`)
  }
}

function triggerRandomEvent() {
  const event = eventEngine.value.triggerRandomEvent(player.value.currentZone)
  currentEvent.value = event
  gameState.isPaused = true
}

function handleEventChoice(optionId) {
  const result = eventEngine.value.handleEventChoice(
    optionId,
    inventory.value,
    survivalStats.value
  )

  if (result) {
    addDailyAction(result.message)
    
    if (result.items && result.items.length > 0) {
      result.items.forEach(item => {
        if (item.added) {
          addResourceGathered(item.type, item.quantity)
        }
      })
    }

    if (result.encounter) {
      currentEvent.value = null
      startCombat(result.encounterType)
      return
    }
  }

  currentEvent.value = null
  gameState.isPaused = false
}

function startCombat(enemyType) {
  const enemyConfig = ENEMY_TYPES[enemyType]
  if (!enemyConfig) return

  combatEnemy.value = {
    ...enemyConfig,
    maxHealth: enemyConfig.health
  }

  player.value.startCombat(combatEnemy.value)
  gameState.isPaused = true
}

function handleFight() {
  const result = player.value.fight(inventory.value, survivalStats.value)
  
  if (result.result === 'victory') {
    addDailyAction(`击败了 ${combatEnemy.value.name}`)
    
    if (result.loot) {
      result.loot.forEach(item => {
        inventory.value.addItem(item.type, item.quantity)
        addResourceGathered(item.type, item.quantity)
      })
    }

    combatEnemy.value = null
    gameState.isPaused = false
  } else {
    combatEnemy.value.health = result.enemyHealth
    addDailyAction(`战斗中，受到 ${result.damageTaken} 点伤害`)
  }

  if (survivalStats.value.isDead) {
    gameState.isGameOver = true
    combatEnemy.value = null
    gameState.isPaused = false
  }
}

function handleFlee() {
  const result = player.value.flee(survivalStats.value)
  
  if (result.success) {
    addDailyAction('成功逃跑')
    combatEnemy.value = null
    gameState.isPaused = false
  } else {
    addDailyAction(`逃跑失败，受到 ${result.damageTaken} 点伤害`)
  }

  if (survivalStats.value.isDead) {
    gameState.isGameOver = true
    combatEnemy.value = null
    gameState.isPaused = false
  }
}

function generateDiary() {
  eventEngine.value.addDiaryEntry(
    dayNightCycle.value.getDay() - 1,
    {
      actions: dailyData.actions,
      events: dailyData.events,
      resourcesGathered: dailyData.resourcesGathered,
      buildingsBuilt: dailyData.buildingsBuilt,
      survivalStats: {
        hunger: survivalStats.value.hunger,
        thirst: survivalStats.value.thirst,
        spirit: survivalStats.value.spirit,
        health: survivalStats.value.health,
        stamina: survivalStats.value.stamina
      }
    }
  )
}

function addDailyAction(action) {
  dailyData.actions.push(action)
}

function addResourceGathered(type, quantity) {
  const existing = dailyData.resourcesGathered.find(r => r.type === type)
  if (existing) {
    existing.quantity += quantity
  } else {
    dailyData.resourcesGathered.push({
      type,
      name: getItemName(type),
      quantity
    })
  }
}

function getItemName(itemType) {
  const config = RESOURCE_TYPES[itemType]
  return config?.name || itemType
}

function getBuildingName(buildingType) {
  const building = craftingSystem.value?.buildings?.[buildingType]
  return building?.name || buildingType
}

function restartGame() {
  stopGameLoop()
  initGame()
  startGameLoop()
}

onMounted(() => {
  initGame()
  startGameLoop()
})

onUnmounted(() => {
  stopGameLoop()
})
</script>

<style>
* {
  box-sizing: border-box;
}

html, body, #app {
  margin: 0;
  padding: 0;
  width: 100%;
  height: 100%;
  overflow: hidden;
}

.game-container {
  width: 100%;
  height: 100%;
  position: relative;
  background: #1a1a2e;
  display: flex;
  align-items: center;
  justify-content: center;
}

.canvas-wrapper {
  position: relative;
  box-shadow: 0 0 30px rgba(0, 0, 0, 0.5);
}

.game-over {
  filter: grayscale(0.7);
}
</style>
