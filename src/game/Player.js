import { ZONE_TYPES } from './WorldMap.js'

class Player {
  constructor(startCol = 10, startRow = 7) {
    this.col = startCol
    this.row = startRow
    this.targetCol = startCol
    this.targetRow = startRow
    this.isMoving = false
    this.direction = 'down'
    
    this.currentZone = ZONE_TYPES.CAMP
    this.isInCamp = true
    
    this.equippedTool = null
    
    this.gatheringProgress = 0
    this.isGathering = false
    this.gatheringTarget = null
    
    this.inCombat = false
    this.combatEnemy = null
  }

  move(direction, worldMap) {
    if (this.isGathering || this.inCombat) return false
    
    let newCol = this.col
    let newRow = this.row
    
    switch (direction) {
      case 'up':
        newRow--
        this.direction = 'up'
        break
      case 'down':
        newRow++
        this.direction = 'down'
        break
      case 'left':
        newCol--
        this.direction = 'left'
        break
      case 'right':
        newCol++
        this.direction = 'right'
        break
    }
    
    if (this.canMoveTo(newCol, newRow, worldMap)) {
      this.targetCol = newCol
      this.targetRow = newRow
      this.isMoving = true
      return true
    }
    
    return false
  }

  canMoveTo(col, row, worldMap) {
    if (col < 0 || col >= worldMap.cols || row < 0 || row >= worldMap.rows) {
      return false
    }
    
    const zone = worldMap.getZoneAt(col, row)
    if (!zone) return false
    
    return true
  }

  updatePosition() {
    if (this.isMoving) {
      this.col = this.targetCol
      this.row = this.targetRow
      this.isMoving = false
      return true
    }
    return false
  }

  checkZoneChange(worldMap) {
    const zone = worldMap.getZoneAt(this.col, this.row)
    if (zone && zone.type !== this.currentZone) {
      const oldZone = this.currentZone
      this.currentZone = zone.type
      this.isInCamp = zone.type === ZONE_TYPES.CAMP
      
      if (!zone.revealed) {
        worldMap.revealZone(zone.type)
        return {
          type: 'zone_revealed',
          oldZone,
          newZone: zone.type,
          zoneName: zone.name
        }
      }
      
      return {
        type: 'zone_changed',
        oldZone,
        newZone: zone.type,
        zoneName: zone.name
      }
    }
    return null
  }

  startGathering(resourcePoint, inventory, survivalStats) {
    if (this.isGathering || this.inCombat) return false
    if (!resourcePoint || resourcePoint.collected) return false
    if (resourcePoint.type === 'shelter') return false
    
    if (resourcePoint.type === 'wood' || resourcePoint.type === 'bamboo') {
      if (!inventory.hasTool('stone_axe')) {
        return { success: false, reason: '需要石斧才能砍伐' }
      }
    }
    
    if (resourcePoint.type === 'fish') {
      if (!inventory.hasTool('fish_spear')) {
        return { success: false, reason: '需要鱼叉才能捕鱼' }
      }
    }
    
    this.isGathering = true
    this.gatheringTarget = resourcePoint
    this.gatheringProgress = 0
    
    return { success: true, progress: 0 }
  }

  updateGathering(survivalStats, deltaTime = 1) {
    if (!this.isGathering || !this.gatheringTarget) return null
    
    const speedMultiplier = survivalStats.getGatheringSpeedMultiplier()
    const gatherSpeed = 10 * speedMultiplier * deltaTime
    
    this.gatheringProgress += gatherSpeed
    
    if (this.gatheringProgress >= 100) {
      const result = this.completeGathering()
      this.isGathering = false
      this.gatheringProgress = 0
      this.gatheringTarget = null
      return result
    }
    
    return { progress: this.gatheringProgress, complete: false }
  }

  completeGathering() {
    if (!this.gatheringTarget) return null
    
    const resourceType = this.gatheringTarget.type
    let quantity = 1
    let extraItems = []
    
    switch (resourceType) {
      case 'wood':
        quantity = 2 + Math.floor(Math.random() * 2)
        break
      case 'stone':
        quantity = 1 + Math.floor(Math.random() * 2)
        break
      case 'bamboo':
        quantity = 2 + Math.floor(Math.random() * 3)
        break
      case 'fish':
        quantity = 1 + Math.floor(Math.random() * 2)
        break
      case 'fruit':
        quantity = 2 + Math.floor(Math.random() * 3)
        break
      case 'herb':
        quantity = 1 + Math.floor(Math.random() * 2)
        break
      case 'water':
        quantity = 3 + Math.floor(Math.random() * 3)
        break
      case 'metal':
        quantity = 1
        break
      case 'shell':
        quantity = 2 + Math.floor(Math.random() * 3)
        break
    }
    
    if (resourceType === 'wood' || resourceType === 'bamboo') {
      if (Math.random() < 0.3) {
        extraItems.push({ type: 'rope', quantity: 1 })
      }
    }
    
    return {
      success: true,
      complete: true,
      resourceType,
      quantity,
      extraItems,
      pointId: this.gatheringTarget.id
    }
  }

  cancelGathering() {
    this.isGathering = false
    this.gatheringProgress = 0
    this.gatheringTarget = null
  }

  startCombat(enemy) {
    this.inCombat = true
    this.combatEnemy = enemy
  }

  fight(inventory, survivalStats) {
    if (!this.inCombat || !this.combatEnemy) return null
    
    const playerDamage = 10 * survivalStats.getCombatMultiplier()
    const enemyDamage = this.combatEnemy.damage
    
    this.combatEnemy.health -= playerDamage
    survivalStats.health -= enemyDamage
    
    if (this.combatEnemy.health <= 0) {
      const loot = this.combatEnemy.loot || []
      this.inCombat = false
      this.combatEnemy = null
      return {
        result: 'victory',
        loot,
        damageTaken: enemyDamage
      }
    }
    
    return {
      result: 'continue',
      enemyHealth: this.combatEnemy.health,
      damageTaken: enemyDamage
    }
  }

  flee(survivalStats) {
    if (!this.inCombat) return false
    
    const fleeChance = 0.6 * survivalStats.getCombatMultiplier()
    if (Math.random() < fleeChance) {
      this.inCombat = false
      this.combatEnemy = null
      return { success: true }
    }
    
    const damage = Math.floor(this.combatEnemy.damage * 1.5)
    survivalStats.health -= damage
    
    return {
      success: false,
      damageTaken: damage
    }
  }

  reset() {
    this.col = 10
    this.row = 7
    this.targetCol = 10
    this.targetRow = 7
    this.isMoving = false
    this.direction = 'down'
    this.currentZone = ZONE_TYPES.CAMP
    this.isInCamp = true
    this.equippedTool = null
    this.gatheringProgress = 0
    this.isGathering = false
    this.gatheringTarget = null
    this.inCombat = false
    this.combatEnemy = null
  }

  toJSON() {
    return {
      col: this.col,
      row: this.row,
      currentZone: this.currentZone,
      isInCamp: this.isInCamp,
      direction: this.direction
    }
  }

  fromJSON(data) {
    this.col = data.col || 10
    this.row = data.row || 7
    this.targetCol = this.col
    this.targetRow = this.row
    this.currentZone = data.currentZone || ZONE_TYPES.CAMP
    this.isInCamp = data.isInCamp !== false
    this.direction = data.direction || 'down'
  }
}

const ENEMY_TYPES = {
  wolf: {
    name: '野狼',
    health: 50,
    damage: 15,
    loot: [{ type: 'rope', quantity: 1 }, { type: 'herb', quantity: 2 }]
  },
  snake: {
    name: '毒蛇',
    health: 30,
    damage: 20,
    loot: [{ type: 'herb', quantity: 3 }]
  },
  boar: {
    name: '野猪',
    health: 70,
    damage: 12,
    loot: [{ type: 'rope', quantity: 2 }, { type: 'fruit', quantity: 3 }]
  }
}

export { Player, ENEMY_TYPES }
