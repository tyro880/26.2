import { ZONE_TYPES, ZONE_CONFIG } from './WorldMap.js'

const ZONE_EXPLORE_COST = {
  [ZONE_TYPES.STREAM]: 5,
  [ZONE_TYPES.FOREST]: 15,
  [ZONE_TYPES.BAMBOO]: 12,
  [ZONE_TYPES.REEF]: 18
}

const ZONE_RESOURCE_DISTRIBUTION = {
  [ZONE_TYPES.STREAM]: {
    fish: { chance: 0.6, min: 1, max: 3 },
    stone: { chance: 0.5, min: 1, max: 2 },
    water: { chance: 0.8, min: 2, max: 5 }
  },
  [ZONE_TYPES.FOREST]: {
    wood: { chance: 0.8, min: 2, max: 5 },
    herb: { chance: 0.4, min: 1, max: 2 },
    fruit: { chance: 0.5, min: 2, max: 4 },
    rope: { chance: 0.3, min: 1, max: 2 }
  },
  [ZONE_TYPES.BAMBOO]: {
    bamboo: { chance: 0.9, min: 3, max: 6 },
    fruit: { chance: 0.4, min: 1, max: 3 },
    rope: { chance: 0.2, min: 1, max: 1 }
  },
  [ZONE_TYPES.REEF]: {
    metal: { chance: 0.4, min: 1, max: 2 },
    shell: { chance: 0.7, min: 2, max: 5 },
    stone: { chance: 0.3, min: 1, max: 2 }
  }
}

class ExploreSystem {
  constructor() {
    this.currentExploreZone = null
    this.exploreProgress = 0
    this.isExploring = false
    this.actionPointsSpent = 0
    this.maxActionPoints = 100
  }

  canExplore(zoneType, survivalStats, worldMap) {
    if (this.isExploring) {
      return { canExplore: false, reason: '正在探索中' }
    }
    
    if (!worldMap.isZoneRevealed(zoneType)) {
      return { canExplore: false, reason: '该区域尚未发现' }
    }
    
    const cost = ZONE_EXPLORE_COST[zoneType] || 10
    if (survivalStats.stamina < cost) {
      return { canExplore: false, reason: '体力不足' }
    }
    
    return { canExplore: true, cost }
  }

  startExplore(zoneType, survivalStats) {
    const cost = ZONE_EXPLORE_COST[zoneType] || 10
    survivalStats.consumeStamina(cost)
    this.actionPointsSpent += cost
    this.currentExploreZone = zoneType
    this.exploreProgress = 0
    this.isExploring = true
    
    return {
      success: true,
      zone: zoneType,
      staminaSpent: cost
    }
  }

  updateExplore(deltaTime = 1) {
    if (!this.isExploring) return null
    
    this.exploreProgress += 5 * deltaTime
    
    if (this.exploreProgress >= 100) {
      const result = this.completeExplore()
      this.isExploring = false
      this.exploreProgress = 0
      this.currentExploreZone = null
      return result
    }
    
    return {
      progress: this.exploreProgress,
      complete: false
    }
  }

  completeExplore() {
    if (!this.currentExploreZone) return null
    
    const zoneConfig = ZONE_CONFIG[this.currentExploreZone]
    const resourceDistribution = ZONE_RESOURCE_DISTRIBUTION[this.currentExploreZone]
    
    const collectedResources = []
    const encounterChance = zoneConfig?.danger || 0
    let encountered = false
    let encounterType = null
    
    if (resourceDistribution) {
      for (const [resourceType, distribution] of Object.entries(resourceDistribution)) {
        if (Math.random() < distribution.chance) {
          const amount = distribution.min + Math.floor(Math.random() * (distribution.max - distribution.min + 1))
          collectedResources.push({ type: resourceType, quantity: amount })
        }
      }
    }
    
    if (Math.random() < encounterChance) {
      encountered = true
      const encounters = ['wolf', 'snake', 'boar']
      encounterType = encounters[Math.floor(Math.random() * encounters.length)]
    }
    
    return {
      success: true,
      complete: true,
      zone: this.currentExploreZone,
      resources: collectedResources,
      encountered,
      encounterType
    }
  }

  cancelExplore() {
    this.isExploring = false
    this.exploreProgress = 0
    this.currentExploreZone = null
  }

  addResourcesToInventory(resources, inventory) {
    const results = []
    for (const resource of resources) {
      const added = inventory.addItem(resource.type, resource.quantity)
      results.push({
        type: resource.type,
        quantity: resource.quantity,
        success: added
      })
    }
    return results
  }

  resetDaily() {
    this.actionPointsSpent = 0
  }

  getRemainingStamina(survivalStats) {
    return survivalStats.stamina
  }

  canAffordExplore(zoneType, survivalStats) {
    const cost = ZONE_EXPLORE_COST[zoneType] || 10
    return survivalStats.stamina >= cost
  }

  reset() {
    this.currentExploreZone = null
    this.exploreProgress = 0
    this.isExploring = false
    this.actionPointsSpent = 0
  }

  toJSON() {
    return {
      currentExploreZone: this.currentExploreZone,
      exploreProgress: this.exploreProgress,
      isExploring: this.isExploring,
      actionPointsSpent: this.actionPointsSpent
    }
  }

  fromJSON(data) {
    this.currentExploreZone = data.currentExploreZone || null
    this.exploreProgress = data.exploreProgress || 0
    this.isExploring = data.isExploring || false
    this.actionPointsSpent = data.actionPointsSpent || 0
  }
}

export { ExploreSystem, ZONE_EXPLORE_COST }
