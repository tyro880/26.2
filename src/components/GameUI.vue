<template>
  <div class="game-ui">
    <div class="top-left-panel">
      <div class="quick-info-row">
        <div class="info-item">
          <span>位置: </span>
          <span class="value">{{ currentZoneName }}</span>
        </div>
        <div class="info-item">
          <span>第 </span>
          <span class="value">{{ dayNightCycle.getDay() }} 天</span>
          <span> | </span>
          <span class="value">{{ dayNightCycle.getTimeDisplay() }}</span>
        </div>
      </div>
      <div class="status-bar-container">
        <div class="status-bar hunger">
          <span class="icon">🍖</span>
          <div class="bar">
            <div class="fill" :style="{ width: stats.hunger + '%' }"></div>
          </div>
          <span class="value">{{ Math.round(stats.hunger) }}%</span>
        </div>
        <div class="status-bar thirst">
          <span class="icon">💧</span>
          <div class="bar">
            <div class="fill" :style="{ width: stats.thirst + '%' }"></div>
          </div>
          <span class="value">{{ Math.round(stats.thirst) }}%</span>
        </div>
        <div class="status-bar spirit">
          <span class="icon">🧠</span>
          <div class="bar">
            <div class="fill" :style="{ width: stats.spirit + '%' }"></div>
          </div>
          <span class="value">{{ Math.round(stats.spirit) }}%</span>
        </div>
        <div class="status-bar health">
          <span class="icon">❤️</span>
          <div class="bar">
            <div class="fill" :style="{ width: stats.health + '%' }"></div>
          </div>
          <span class="value">{{ Math.round(stats.health) }}%</span>
        </div>
        <div class="status-bar stamina">
          <span class="icon">⚡</span>
          <div class="bar">
            <div class="fill" :style="{ width: stats.stamina + '%' }"></div>
          </div>
          <span class="value">{{ Math.round(stats.stamina) }}%</span>
        </div>
      </div>
    </div>

    <div class="top-right-panel">
      <div class="weather-display">
        <span class="weather-icon">{{ weatherConfig?.icon }}</span>
        <span class="weather-name">{{ weatherConfig?.name }}</span>
      </div>
      <div class="control-buttons">
        <button @click="toggleInventory" class="btn btn-primary">
          🎒 背包
        </button>
        <button @click="toggleCrafting" class="btn btn-success" :disabled="!player.isInCamp">
          🔨 建造
        </button>
        <button @click="toggleDiary" class="btn btn-info">
          📖 日记
        </button>
      </div>
    </div>

    <div class="hint-box" v-if="showHint">
      {{ hintText }}
    </div>

    <div v-if="showInventory" class="modal-overlay" @click.self="toggleInventory">
      <div class="modal inventory-modal">
        <div class="modal-header">
          <h3>🎒 背包</h3>
          <button @click="toggleInventory" class="close-btn">✕</button>
        </div>
        <div class="modal-body">
          <div class="inventory-grid">
            <div
              v-for="(item, index) in inventory.items"
              :key="index"
              class="inventory-slot"
              :class="{ empty: !item }"
            >
              <div v-if="item" class="slot-content">
                <span 
                  v-if="hasBlockIcon(item.type)" 
                  class="item-block-icon" 
                  :class="getIconTypeClass(item.type)"
                  :style="{ backgroundColor: getBlockColor(item.type) }"
                ></span>
                <span v-else class="item-icon">{{ getItemIcon(item.type) }}</span>
                <span class="item-name">{{ getItemName(item.type) }}</span>
                <span class="item-count" v-if="item.quantity > 1">{{ item.quantity }}</span>
                <div v-if="item.durability !== null" class="durability-bar">
                  <div class="durability-fill" :style="{ width: (item.durability / item.maxDurability) * 100 + '%' }"></div>
                </div>
              </div>
            </div>
          </div>
          <div class="inventory-info">
            <p>点击物品可以使用（消耗品）</p>
            <p>当前容量: {{ usedSlots }} / {{ inventory.slots }}</p>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showCrafting" class="modal-overlay" @click.self="toggleCrafting">
      <div class="modal crafting-modal">
        <div class="modal-header">
          <h3>🔨 建造与制作</h3>
          <button @click="toggleCrafting" class="close-btn">✕</button>
        </div>
        <div class="modal-body">
          <div class="tabs">
            <button
              :class="{ active: craftingTab === 'buildings' }"
              @click="craftingTab = 'buildings'"
              class="tab-btn"
            >
              建造设施
            </button>
            <button
              :class="{ active: craftingTab === 'items' }"
              @click="craftingTab = 'items'"
              class="tab-btn"
            >
              制作物品
            </button>
          </div>

          <div v-if="craftingTab === 'buildings'" class="building-list">
            <div
              v-for="building in availableBuildings"
              :key="building.type"
              class="building-item"
              :class="{ built: building.built }"
            >
              <div class="building-info">
                <span class="building-icon">{{ building.icon }}</span>
                <div class="building-details">
                  <h4>{{ building.name }}</h4>
                  <p class="description">{{ building.description }}</p>
                  <p class="level" v-if="building.built">等级: {{ building.level }} / {{ building.maxLevel }}</p>
                </div>
              </div>
              <div class="building-actions">
                <div class="cost-display">
                  <span
                    v-for="(amount, material) in getBuildingCost(building)"
                    :key="material"
                    class="cost-item"
                    :class="{ insufficient: !inventory.hasItem(material, amount) }"
                  >
                    {{ getItemName(material) }}×{{ amount }}
                  </span>
                </div>
                <button
                  @click="buildStructure(building.type)"
                  class="btn btn-small"
                  :disabled="!canBuild(building.type)"
                >
                  {{ building.built ? '升级' : '建造' }}
                </button>
              </div>
            </div>
          </div>

          <div v-if="craftingTab === 'items'" class="recipe-list">
            <div
              v-for="recipe in availableRecipes"
              :key="recipe.type"
              class="recipe-item"
            >
              <div class="recipe-info">
                <span class="recipe-icon">{{ recipe.icon }}</span>
                <div class="recipe-details">
                  <h4>{{ recipe.name }}</h4>
                  <p class="description">{{ recipe.description }}</p>
                </div>
              </div>
              <div class="recipe-actions">
                <div class="cost-display">
                  <span
                    v-for="(amount, material) in recipe.cost"
                    :key="material"
                    class="cost-item"
                    :class="{ insufficient: !inventory.hasItem(material, amount) }"
                  >
                    {{ getItemName(material) }}×{{ amount }}
                  </span>
                </div>
                <button
                  @click="craftItem(recipe.type)"
                  class="btn btn-small"
                  :disabled="!canCraft(recipe.type)"
                >
                  制作
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showDiary" class="modal-overlay" @click.self="toggleDiary">
      <div class="modal diary-modal">
        <div class="modal-header">
          <h3>📖 生存日记</h3>
          <button @click="toggleDiary" class="close-btn">✕</button>
        </div>
        <div class="modal-body">
          <div v-if="diaries.length === 0" class="empty-diary">
            <p>暂无日记记录</p>
          </div>
          <div v-else class="diary-list">
            <div
              v-for="entry in diaries"
              :key="entry.day"
              class="diary-entry"
            >
              <pre>{{ entry.summary }}</pre>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showEvent" class="modal-overlay">
      <div class="modal event-modal">
        <div class="modal-header">
          <h3>{{ currentEvent?.name }}</h3>
        </div>
        <div class="modal-body">
          <div class="event-icon">{{ currentEvent?.icon }}</div>
          <p class="event-description">{{ currentEvent?.description }}</p>
          <div class="event-options">
            <button
              v-for="option in currentEvent?.options"
              :key="option.id"
              @click="handleEventChoice(option.id)"
              class="btn btn-option"
            >
              {{ option.text }}
            </button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showCombat" class="modal-overlay">
      <div class="modal combat-modal">
        <div class="modal-header">
          <h3>⚔️ 遭遇战斗!</h3>
        </div>
        <div class="modal-body">
          <div class="combat-info">
            <p>你遇到了 <strong>{{ combatEnemy?.name }}</strong>!</p>
            <div class="enemy-health">
              <span>敌人生命值: </span>
              <div class="health-bar">
                <div
                  class="health-fill"
                  :style="{ width: ((combatEnemy?.health || 0) / (combatEnemy?.maxHealth || 50)) * 100 + '%' }"
                ></div>
              </div>
              <span>{{ combatEnemy?.health || 0 }}</span>
            </div>
          </div>
          <div class="combat-actions">
            <button @click="fight" class="btn btn-danger">⚔️ 战斗</button>
            <button @click="flee" class="btn btn-warning">🏃 逃跑</button>
          </div>
        </div>
      </div>
    </div>

    <div v-if="showGameOver" class="modal-overlay">
      <div class="modal gameover-modal">
        <div class="modal-header">
          <h2>💀 游戏结束</h2>
        </div>
        <div class="modal-body">
          <p class="death-reason">{{ deathReason }}</p>
          <p>你存活了 <strong>{{ dayNightCycle.getDay() }}</strong> 天</p>
          <button @click="restartGame" class="btn btn-primary btn-large">
            🔄 重新开始
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { RESOURCE_TYPES, ZONE_CONFIG } from '../game/WorldMap.js'
import { ENEMY_TYPES } from '../game/Player.js'

const props = defineProps({
  stats: {
    type: Object,
    required: true
  },
  inventory: {
    type: Object,
    required: true
  },
  player: {
    type: Object,
    required: true
  },
  craftingSystem: {
    type: Object,
    required: true
  },
  eventEngine: {
    type: Object,
    required: true
  },
  dayNightCycle: {
    type: Object,
    required: true
  },
  worldMap: {
    type: Object,
    required: true
  },
  currentEvent: {
    type: Object,
    default: null
  },
  combatEnemy: {
    type: Object,
    default: null
  }
})

const emit = defineEmits([
  'build',
  'craft',
  'eventChoice',
  'fight',
  'flee',
  'restart'
])

const showInventory = ref(false)
const showCrafting = ref(false)
const showDiary = ref(false)
const showEvent = ref(false)
const showCombat = ref(false)
const showGameOver = ref(false)
const craftingTab = ref('buildings')
const hintText = ref('WASD移动，空格采集，R睡觉')
const showHint = ref(true)
const deathReason = ref('')

const weatherConfig = computed(() => {
  return props.eventEngine.getWeatherConfig()
})

const currentZoneName = computed(() => {
  const config = ZONE_CONFIG[props.player.currentZone]
  return config?.name || '未知区域'
})

const diaries = computed(() => {
  return props.eventEngine.getAllDiaries()
})

const availableBuildings = computed(() => {
  return props.craftingSystem.getAvailableBuildings()
})

const availableRecipes = computed(() => {
  return props.craftingSystem.getAvailableRecipes()
})

const usedSlots = computed(() => {
  return props.inventory.items.filter(item => item !== null).length
})

function toggleInventory() {
  showInventory.value = !showInventory.value
}

function toggleCrafting() {
  if (props.player.isInCamp) {
    showCrafting.value = !showCrafting.value
  }
}

function toggleDiary() {
  showDiary.value = !showDiary.value
}

function getItemIcon(itemType) {
  const config = RESOURCE_TYPES[itemType]
  return config?.icon || '❓'
}

function getItemName(itemType) {
  const config = RESOURCE_TYPES[itemType]
  return config?.name || itemType
}

function hasBlockIcon(itemType) {
  const config = RESOURCE_TYPES[itemType]
  return config?.iconType !== undefined
}

function getIconTypeClass(itemType) {
  const config = RESOURCE_TYPES[itemType]
  return config?.iconType || ''
}

function getBlockColor(itemType) {
  const config = RESOURCE_TYPES[itemType]
  return config?.blockColor || '#808080'
}

function getBuildingCost(building) {
  if (!building.built) {
    return building.cost
  }
  if (building.upgradeCost && building.upgradeCost[building.level]) {
    return building.upgradeCost[building.level]
  }
  return {}
}

function canBuild(buildingType) {
  const result = props.craftingSystem.canBuild(buildingType, props.inventory)
  return result.canBuild
}

function canCraft(recipeType) {
  const result = props.craftingSystem.canCraft(recipeType, props.inventory)
  return result.canCraft
}

function buildStructure(buildingType) {
  emit('build', buildingType)
}

function craftItem(recipeType) {
  emit('craft', recipeType)
}

function handleEventChoice(optionId) {
  emit('eventChoice', optionId)
  showEvent.value = false
}

function fight() {
  emit('fight')
}

function flee() {
  emit('flee')
}

function restartGame() {
  emit('restart')
  showGameOver.value = false
}

watch(() => props.currentEvent, (newVal) => {
  showEvent.value = !!newVal
}, { deep: true })

watch(() => props.combatEnemy, (newVal) => {
  showCombat.value = !!newVal
}, { deep: true })

watch(() => props.stats.isDead, (isDead) => {
  if (isDead) {
    showGameOver.value = true
    deathReason.value = props.stats.deathReason || '你死亡了'
  }
}, { deep: true })
</script>

<style scoped>
.game-ui {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  pointer-events: none;
  z-index: 10;
}

.game-ui > * {
  pointer-events: auto;
}

.top-left-panel {
  position: absolute;
  top: 10px;
  left: 10px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quick-info-row {
  background: rgba(40, 40, 60, 0.9);
  padding: 8px 15px;
  border-radius: 10px;
  color: #fff;
  display: flex;
  gap: 20px;
  font-size: 12px;
  border: 2px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.quick-info-row .info-item {
  display: flex;
  align-items: center;
}

.quick-info-row .value {
  color: #FFD54F;
  font-weight: bold;
}

.top-right-panel {
  position: absolute;
  top: 10px;
  right: 10px;
  display: flex;
  flex-direction: column;
  gap: 15px;
  align-items: flex-end;
}

.status-bar-container {
  display: flex;
  gap: 18px;
  padding: 12px 15px;
  background: rgba(40, 40, 60, 0.9);
  flex-wrap: wrap;
  border-radius: 10px;
  border: 2px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.status-bar {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 130px;
}

.status-bar .icon {
  font-size: 18px;
  width: 22px;
  text-align: center;
}

.status-bar .bar {
  flex: 1;
  height: 14px;
  background: #4a4a5a;
  border-radius: 7px;
  overflow: hidden;
  border: 1px solid #5a5a6a;
}

.status-bar .fill {
  height: 100%;
  transition: width 0.3s ease;
  box-shadow: inset 0 1px 2px rgba(255, 255, 255, 0.3);
}

.hunger .fill { background: #FFB74D; }
.thirst .fill { background: #64B5F6; }
.spirit .fill { background: #BA68C8; }
.health .fill { background: #EF5350; }
.stamina .fill { background: #FFF176; }

.status-bar .value {
  color: #fff;
  font-size: 11px;
  min-width: 35px;
  text-align: right;
}

.weather-display {
  background: rgba(40, 40, 60, 0.9);
  padding: 10px 18px;
  border-radius: 10px;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 2px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.weather-icon {
  font-size: 22px;
}

.weather-name {
  font-size: 12px;
  font-weight: 500;
}

.control-buttons {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.btn {
  padding: 8px 16px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-radius: 8px;
  cursor: pointer;
  font-size: 12px;
  font-family: inherit;
  transition: all 0.2s;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
}

.btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-primary {
  background: #42A5F5;
  color: white;
  border-color: #1E88E5;
}

.btn-primary:hover:not(:disabled) {
  background: #1E88E5;
  border-color: #1565C0;
}

.btn-success {
  background: #66BB6A;
  color: white;
  border-color: #43A047;
}

.btn-success:hover:not(:disabled) {
  background: #43A047;
  border-color: #2E7D32;
}

.btn-info {
  background: #AB47BC;
  color: white;
  border-color: #8E24AA;
}

.btn-info:hover:not(:disabled) {
  background: #8E24AA;
  border-color: #6A1B9A;
}

.btn-danger {
  background: #EF5350;
  color: white;
  border-color: #E53935;
}

.btn-danger:hover:not(:disabled) {
  background: #E53935;
  border-color: #C62828;
}

.btn-warning {
  background: #FFA726;
  color: white;
  border-color: #FB8C00;
}

.btn-warning:hover:not(:disabled) {
  background: #FB8C00;
  border-color: #F57C00;
}

.btn-small {
  padding: 5px 12px;
  font-size: 11px;
}

.btn-large {
  padding: 12px 30px;
  font-size: 14px;
}

.hint-box {
  position: absolute;
  bottom: 10px;
  right: 10px;
  background: rgba(40, 40, 60, 0.9);
  padding: 10px 18px;
  border-radius: 10px;
  color: #ccc;
  font-size: 11px;
  border: 2px solid rgba(255, 255, 255, 0.15);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
}

.modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.92);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 100;
}

.modal {
  background: #3a3a4e;
  border-radius: 16px;
  max-height: 80vh;
  max-width: 90vw;
  display: flex;
  flex-direction: column;
  color: #fff;
  border: 2px solid #5a5a7e;
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border-bottom: 1px solid #444;
}

.modal-header h3,
.modal-header h2 {
  margin: 0;
  font-size: 16px;
}

.close-btn {
  background: none;
  border: none;
  color: #fff;
  font-size: 20px;
  cursor: pointer;
  padding: 0;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.close-btn:hover {
  background: #444;
  border-radius: 4px;
}

.modal-body {
  padding: 20px;
  overflow-y: auto;
  max-height: 60vh;
}

.inventory-modal {
  width: 500px;
}

.inventory-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 8px;
  margin-bottom: 15px;
}

.inventory-slot {
  width: 80px;
  height: 80px;
  background: #3a3a4e;
  border: 2px solid #555;
  border-radius: 6px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}

.inventory-slot.empty {
  background: #2a2a3e;
  border-style: dashed;
}

.slot-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  height: 100%;
  justify-content: center;
  padding: 4px;
}

.item-icon {
  font-size: 24px;
  line-height: 1;
}

.item-block-icon {
  width: 32px;
  height: 32px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.3), inset 0 1px 2px rgba(255, 255, 255, 0.2);
}

.item-block-icon.block {
  border-radius: 4px;
  transform: rotate(-2deg);
}

.item-block-icon.circle {
  border-radius: 50%;
}

.item-block-icon.leaf {
  border-radius: 0 50% 50% 50%;
  transform: rotate(45deg);
  position: relative;
}

.item-block-icon.leaf::before {
  content: '';
  position: absolute;
  top: -2px;
  left: 50%;
  width: 3px;
  height: 10px;
  background: rgba(255, 255, 255, 0.5);
  transform: rotate(-45deg) translateX(-50%);
  border-radius: 2px;
}

.item-name {
  font-size: 9px;
  color: #fff;
  text-align: center;
  margin-top: 2px;
  line-height: 1.1;
  max-height: 20px;
  overflow: hidden;
}

.item-count {
  position: absolute;
  top: 2px;
  right: 4px;
  font-size: 10px;
  color: #fff;
  background: rgba(0, 0, 0, 0.6);
  padding: 1px 4px;
  border-radius: 3px;
}

.durability-bar {
  position: absolute;
  bottom: 2px;
  left: 4px;
  right: 4px;
  height: 4px;
  background: #333;
  border-radius: 2px;
}

.durability-fill {
  height: 100%;
  background: #4CAF50;
  border-radius: 2px;
}

.inventory-info {
  font-size: 11px;
  color: #aaa;
  text-align: center;
}

.crafting-modal {
  width: 600px;
}

.tabs {
  display: flex;
  gap: 5px;
  margin-bottom: 15px;
}

.tab-btn {
  padding: 8px 16px;
  background: #3a3a4e;
  border: none;
  color: #fff;
  cursor: pointer;
  border-radius: 4px 4px 0 0;
}

.tab-btn.active {
  background: #5a5a7e;
}

.building-list,
.recipe-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.building-item,
.recipe-item {
  background: #3a3a4e;
  padding: 12px;
  border-radius: 6px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.building-item.built {
  border-left: 3px solid #4CAF50;
}

.building-info,
.recipe-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.building-icon,
.recipe-icon {
  font-size: 32px;
}

.building-details h4,
.recipe-details h4 {
  margin: 0 0 3px 0;
  font-size: 13px;
}

.description {
  margin: 0;
  font-size: 11px;
  color: #aaa;
}

.level {
  margin: 2px 0 0 0;
  font-size: 10px;
  color: #4CAF50;
}

.building-actions,
.recipe-actions {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.cost-display {
  display: flex;
  gap: 8px;
  font-size: 11px;
}

.cost-item {
  color: #fff;
}

.cost-item.insufficient {
  color: #F44336;
  text-decoration: line-through;
}

.diary-modal {
  width: 500px;
}

.empty-diary {
  text-align: center;
  color: #aaa;
  padding: 20px;
}

.diary-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.diary-entry {
  background: #3a3a4e;
  padding: 12px;
  border-radius: 6px;
  font-size: 11px;
  white-space: pre-wrap;
}

.diary-entry pre {
  margin: 0;
  font-family: inherit;
  white-space: pre-wrap;
}

.event-modal {
  width: 450px;
}

.event-icon {
  font-size: 60px;
  text-align: center;
  margin: 20px 0;
}

.event-description {
  text-align: center;
  font-size: 13px;
  margin-bottom: 25px;
  line-height: 1.5;
}

.event-options {
  display: flex;
  gap: 10px;
  justify-content: center;
}

.btn-option {
  padding: 10px 20px;
  background: #5a5a7e;
  border: none;
  color: white;
  border-radius: 4px;
  cursor: pointer;
  font-size: 13px;
}

.btn-option:hover {
  background: #6a6a8e;
}

.combat-modal {
  width: 400px;
}

.combat-info {
  text-align: center;
  margin-bottom: 20px;
}

.combat-info strong {
  color: #FFD700;
}

.enemy-health {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  margin-top: 15px;
}

.health-bar {
  width: 150px;
  height: 15px;
  background: #333;
  border-radius: 7px;
  overflow: hidden;
}

.health-fill {
  height: 100%;
  background: #F44336;
  transition: width 0.3s;
}

.combat-actions {
  display: flex;
  gap: 15px;
  justify-content: center;
}

.gameover-modal {
  width: 400px;
  text-align: center;
}

.death-reason {
  font-size: 14px;
  color: #F44336;
  margin-bottom: 20px;
}

.gameover-modal p {
  margin-bottom: 25px;
  font-size: 13px;
}
</style>
