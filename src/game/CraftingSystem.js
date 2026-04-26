const BUILDINGS = {
  workbench: {
    name: '工作台',
    description: '解锁高级配方',
    icon: '🔨',
    cost: { wood: 10, stone: 5 },
    unlocked: true,
    built: false,
    level: 0,
    maxLevel: 1,
    effects: {
      unlockRecipes: ['fish_spear', 'container']
    }
  },
  bed: {
    name: '床',
    description: '过夜时恢复更多精神',
    icon: '🛏️',
    cost: { wood: 8, rope: 2 },
    unlocked: true,
    built: false,
    level: 0,
    maxLevel: 2,
    upgradeCost: {
      1: { wood: 5, bamboo: 3 },
      2: { wood: 10, rope: 3, bamboo: 5 }
    },
    effects: {
      spiritBonus: [20, 35, 50]
    }
  },
  waterPurifier: {
    name: '净水装置',
    description: '每天自动产出淡水',
    icon: '💧',
    cost: { wood: 5, stone: 8, bamboo: 3 },
    unlocked: true,
    built: false,
    level: 0,
    maxLevel: 2,
    upgradeCost: {
      1: { stone: 5, bamboo: 2 },
      2: { stone: 10, metal: 2 }
    },
    effects: {
      waterPerDay: [3, 5, 8]
    }
  },
  trap: {
    name: '陷阱',
    description: '每天自动捕获食物',
    icon: '🪤',
    cost: { wood: 6, rope: 4 },
    unlocked: true,
    built: false,
    level: 0,
    maxLevel: 2,
    upgradeCost: {
      1: { wood: 4, rope: 2 },
      2: { wood: 8, rope: 4, metal: 1 }
    },
    effects: {
      foodPerDay: [1, 2, 4]
    }
  },
  storage: {
    name: '储物柜',
    description: '增加背包容量',
    icon: '📦',
    cost: { wood: 12, rope: 3 },
    unlocked: false,
    requiresWorkbench: true,
    built: false,
    level: 0,
    maxLevel: 1,
    effects: {
      inventorySlots: 10
    }
  }
}

const RECIPES = {
  stone_axe: {
    name: '石斧',
    description: '用于砍伐树木和竹子',
    icon: '🪓',
    cost: { wood: 2, stone: 3 },
    unlocked: true,
    type: 'tool'
  },
  fish_spear: {
    name: '鱼叉',
    description: '用于在溪流捕鱼',
    icon: '🔱',
    cost: { wood: 3, stone: 1 },
    unlocked: false,
    requiresWorkbench: true,
    type: 'tool'
  },
  rope: {
    name: '绳索',
    description: '用于建造和制作',
    icon: '🪢',
    cost: { bamboo: 2 },
    unlocked: true,
    type: 'material'
  },
  container: {
    name: '竹制容器',
    description: '可以装更多水',
    icon: '🎍',
    cost: { bamboo: 3, rope: 1 },
    unlocked: false,
    requiresWorkbench: true,
    type: 'tool'
  }
}

class CraftingSystem {
  constructor() {
    this.buildings = JSON.parse(JSON.stringify(BUILDINGS))
    this.recipes = JSON.parse(JSON.stringify(RECIPES))
  }

  canBuild(buildingType, inventory) {
    const building = this.buildings[buildingType]
    if (!building) return { canBuild: false, reason: '建筑不存在' }
    if (building.built && building.level >= building.maxLevel) {
      return { canBuild: false, reason: '已达到最高等级' }
    }
    
    let cost
    if (!building.built) {
      cost = building.cost
    } else {
      cost = building.upgradeCost[building.level]
    }
    
    if (!cost) {
      return { canBuild: false, reason: '无法升级' }
    }
    
    const missingMaterials = []
    for (const [material, amount] of Object.entries(cost)) {
      if (!inventory.hasItem(material, amount)) {
        missingMaterials.push({ material, amount })
      }
    }
    
    if (missingMaterials.length > 0) {
      return { canBuild: false, reason: '材料不足', missingMaterials }
    }
    
    return { canBuild: true }
  }

  build(buildingType, inventory) {
    const canBuildResult = this.canBuild(buildingType, inventory)
    if (!canBuildResult.canBuild) {
      return canBuildResult
    }
    
    const building = this.buildings[buildingType]
    let cost
    let isUpgrade = false
    
    if (!building.built) {
      cost = building.cost
    } else {
      cost = building.upgradeCost[building.level]
      isUpgrade = true
    }
    
    for (const [material, amount] of Object.entries(cost)) {
      inventory.removeItem(material, amount)
    }
    
    if (!building.built) {
      building.built = true
      building.level = 1
      this.applyBuildingEffects(buildingType, 1)
      return {
        success: true,
        isUpgrade: false,
        building: buildingType,
        level: 1
      }
    } else {
      const oldLevel = building.level
      building.level++
      this.applyBuildingEffects(buildingType, building.level)
      return {
        success: true,
        isUpgrade: true,
        building: buildingType,
        oldLevel,
        newLevel: building.level
      }
    }
  }

  applyBuildingEffects(buildingType, level) {
    const building = this.buildings[buildingType]
    if (!building || !building.effects) return
    
    if (building.effects.unlockRecipes) {
      building.effects.unlockRecipes.forEach(recipeType => {
        if (this.recipes[recipeType]) {
          this.recipes[recipeType].unlocked = true
        }
      })
    }
  }

  canCraft(recipeType, inventory) {
    const recipe = this.recipes[recipeType]
    if (!recipe) return { canCraft: false, reason: '配方不存在' }
    if (!recipe.unlocked) return { canCraft: false, reason: '配方未解锁' }
    
    const missingMaterials = []
    for (const [material, amount] of Object.entries(recipe.cost)) {
      if (!inventory.hasItem(material, amount)) {
        missingMaterials.push({ material, amount })
      }
    }
    
    if (missingMaterials.length > 0) {
      return { canCraft: false, reason: '材料不足', missingMaterials }
    }
    
    return { canCraft: true }
  }

  craft(recipeType, inventory) {
    const canCraftResult = this.canCraft(recipeType, inventory)
    if (!canCraftResult.canCraft) {
      return canCraftResult
    }
    
    const recipe = this.recipes[recipeType]
    
    for (const [material, amount] of Object.entries(recipe.cost)) {
      inventory.removeItem(material, amount)
    }
    
    const addResult = inventory.addItem(recipeType, 1)
    if (!addResult) {
      for (const [material, amount] of Object.entries(recipe.cost)) {
        inventory.addItem(material, amount)
      }
      return { success: false, reason: '背包已满' }
    }
    
    return {
      success: true,
      item: recipeType,
      quantity: 1
    }
  }

  isBuildingBuilt(buildingType) {
    const building = this.buildings[buildingType]
    return building ? building.built : false
  }

  getBuildingLevel(buildingType) {
    const building = this.buildings[buildingType]
    return building ? building.level : 0
  }

  getBuildingEffect(buildingType) {
    const building = this.buildings[buildingType]
    if (!building || !building.built || !building.effects) return null
    
    const effects = {}
    if (building.effects.spiritBonus) {
      effects.spiritBonus = building.effects.spiritBonus[building.level - 1] || 0
    }
    if (building.effects.waterPerDay) {
      effects.waterPerDay = building.effects.waterPerDay[building.level - 1] || 0
    }
    if (building.effects.foodPerDay) {
      effects.foodPerDay = building.effects.foodPerDay[building.level - 1] || 0
    }
    if (building.effects.inventorySlots) {
      effects.inventorySlots = building.effects.inventorySlots
    }
    
    return effects
  }

  unlockRecipesByWorkbench() {
    for (const [recipeType, recipe] of Object.entries(this.recipes)) {
      if (recipe.requiresWorkbench) {
        recipe.unlocked = true
      }
    }
  }

  getAvailableBuildings() {
    const available = []
    for (const [type, building] of Object.entries(this.buildings)) {
      if (building.unlocked || (building.requiresWorkbench && this.isBuildingBuilt('workbench'))) {
        available.push({ type, ...building })
      }
    }
    return available
  }

  getAvailableRecipes() {
    const available = []
    for (const [type, recipe] of Object.entries(this.recipes)) {
      if (recipe.unlocked || (recipe.requiresWorkbench && this.isBuildingBuilt('workbench'))) {
        available.push({ type, ...recipe })
      }
    }
    return available
  }

  reset() {
    this.buildings = JSON.parse(JSON.stringify(BUILDINGS))
    this.recipes = JSON.parse(JSON.stringify(RECIPES))
  }

  toJSON() {
    return {
      buildings: this.buildings,
      recipes: this.recipes
    }
  }

  fromJSON(data) {
    this.buildings = data.buildings || JSON.parse(JSON.stringify(BUILDINGS))
    this.recipes = data.recipes || JSON.parse(JSON.stringify(RECIPES))
  }
}

export { CraftingSystem, BUILDINGS, RECIPES }
