import { ZONE_TYPES } from './WorldMap.js'

const ANIMAL_TYPES = {
  rabbit: {
    name: '兔子',
    shape: 'circle',
    color: '#FFFFFF',
    borderColor: '#DDDDDD',
    alertRange: 3,
    moveSpeed: 1,
    health: 1,
    damage: 0,
    loot: [{ type: 'raw_meat', quantity: 1 }],
    isHostile: false
  },
  wolf: {
    name: '狼',
    shape: 'triangle',
    color: '#808080',
    borderColor: '#606060',
    alertRange: 5,
    moveSpeed: 1,
    health: 30,
    maxHealth: 30,
    damage: 5,
    loot: [
      { type: 'raw_meat', quantity: 2 },
      { type: 'animal_hide', quantity: 1 }
    ],
    isHostile: true
  }
}

class AnimalSystem {
  constructor(maxAnimals = 3) {
    this.animals = []
    this.maxAnimals = maxAnimals
    this.updateInterval = 500
    this.lastUpdateTime = 0
    this.spawnZones = [ZONE_TYPES.FOREST, ZONE_TYPES.BAMBOO]
  }

  getRandomPositionInZone(zone, worldMap) {
    const b = zone.bounds
    const col = Math.floor(b.startCol + Math.random() * (b.endCol - b.startCol + 1))
    const row = Math.floor(b.startRow + Math.random() * (b.endRow - b.startRow + 1))
    return { col, row }
  }

  spawnAnimal(worldMap, animalType = null) {
    if (this.animals.length >= this.maxAnimals) {
      return null
    }

    const availableZones = this.spawnZones.map(zoneType => 
      worldMap.zones.find(z => z.type === zoneType && z.revealed)
    ).filter(z => z)

    if (availableZones.length === 0) {
      return null
    }

    const zone = availableZones[Math.floor(Math.random() * availableZones.length)]
    const pos = this.getRandomPositionInZone(zone, worldMap)

    if (!animalType) {
      animalType = Math.random() < 0.6 ? 'rabbit' : 'wolf'
    }

    const config = ANIMAL_TYPES[animalType]
    const animal = {
      id: `animal_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type: animalType,
      col: pos.col,
      row: pos.row,
      targetCol: pos.col,
      targetRow: pos.row,
      zone: zone.type,
      ...config,
      health: config.health,
      maxHealth: config.maxHealth || config.health,
      isAlive: true,
      state: 'idle',
      direction: 'down'
    }

    this.animals.push(animal)
    return animal
  }

  removeAnimal(animalId) {
    const index = this.animals.findIndex(a => a.id === animalId)
    if (index !== -1) {
      this.animals.splice(index, 1)
      return true
    }
    return false
  }

  getDistance(col1, row1, col2, row2) {
    return Math.abs(col1 - col2) + Math.abs(row1 - row2)
  }

  isInZone(col, row, zone) {
    if (!zone) return false
    const b = zone.bounds
    return col >= b.startCol && col <= b.endCol && row >= b.startRow && row <= b.endRow
  }

  getRandomDirection() {
    const directions = ['up', 'down', 'left', 'right']
    return directions[Math.floor(Math.random() * directions.length)]
  }

  getDirectionTo(fromCol, fromRow, toCol, toRow) {
    const dCol = toCol - fromCol
    const dRow = toRow - fromRow

    if (Math.abs(dCol) > Math.abs(dRow)) {
      return dCol > 0 ? 'right' : 'left'
    } else {
      return dRow > 0 ? 'down' : 'up'
    }
  }

  getOppositeDirection(direction) {
    const opposites = {
      up: 'down',
      down: 'up',
      left: 'right',
      right: 'left'
    }
    return opposites[direction] || direction
  }

  getNextPosition(col, row, direction) {
    let newCol = col
    let newRow = row

    switch (direction) {
      case 'up':
        newRow--
        break
      case 'down':
        newRow++
        break
      case 'left':
        newCol--
        break
      case 'right':
        newCol++
        break
    }

    return { col: newCol, row: newRow }
  }

  canAnimalMoveTo(col, row, worldMap, currentZone) {
    if (col < 0 || col >= worldMap.cols || row < 0 || row >= worldMap.rows) {
      return false
    }

    const zone = worldMap.getZoneAt(col, row)
    if (!zone) return false

    if (zone.type !== currentZone) {
      return false
    }

    for (const animal of this.animals) {
      if (animal.col === col && animal.row === row) {
        return false
      }
    }

    return true
  }

  updateAnimalBehavior(animal, player, worldMap, currentTime) {
    if (!animal.isAlive) return

    const distanceToPlayer = this.getDistance(animal.col, animal.row, player.col, player.row)
    const isInPlayerZone = this.isInZone(player.col, player.row, worldMap.getZoneAt(animal.col, animal.row))

    if (animal.type === 'rabbit') {
      if (distanceToPlayer <= animal.alertRange && isInPlayerZone) {
        animal.state = 'flee'
        const directionToPlayer = this.getDirectionTo(animal.col, animal.row, player.col, player.row)
        const fleeDirection = this.getOppositeDirection(directionToPlayer)
        
        let nextPos = this.getNextPosition(animal.col, animal.row, fleeDirection)
        if (!this.canAnimalMoveTo(nextPos.col, nextPos.row, worldMap, animal.zone)) {
          const directions = ['up', 'down', 'left', 'right'].filter(d => d !== directionToPlayer)
          for (const dir of directions) {
            nextPos = this.getNextPosition(animal.col, animal.row, dir)
            if (this.canAnimalMoveTo(nextPos.col, nextPos.row, worldMap, animal.zone)) {
              animal.direction = dir
              animal.targetCol = nextPos.col
              animal.targetRow = nextPos.row
              animal.col = nextPos.col
              animal.row = nextPos.row
              break
            }
          }
        } else {
          animal.direction = fleeDirection
          animal.targetCol = nextPos.col
          animal.targetRow = nextPos.row
          animal.col = nextPos.col
          animal.row = nextPos.row
        }
      } else {
        animal.state = 'idle'
        if (Math.random() < 0.3) {
          const randomDir = this.getRandomDirection()
          const nextPos = this.getNextPosition(animal.col, animal.row, randomDir)
          if (this.canAnimalMoveTo(nextPos.col, nextPos.row, worldMap, animal.zone)) {
            animal.direction = randomDir
            animal.targetCol = nextPos.col
            animal.targetRow = nextPos.row
            animal.col = nextPos.col
            animal.row = nextPos.row
          }
        }
      }
    } else if (animal.type === 'wolf') {
      if (distanceToPlayer <= animal.alertRange && isInPlayerZone) {
        animal.state = 'chase'
        const chaseDirection = this.getDirectionTo(animal.col, animal.row, player.col, player.row)
        const nextPos = this.getNextPosition(animal.col, animal.row, chaseDirection)
        
        if (this.canAnimalMoveTo(nextPos.col, nextPos.row, worldMap, animal.zone) ||
            (nextPos.col === player.col && nextPos.row === player.row)) {
          animal.direction = chaseDirection
          animal.targetCol = nextPos.col
          animal.targetRow = nextPos.row
          animal.col = nextPos.col
          animal.row = nextPos.row
        }
      } else {
        animal.state = 'idle'
        if (Math.random() < 0.3) {
          const randomDir = this.getRandomDirection()
          const nextPos = this.getNextPosition(animal.col, animal.row, randomDir)
          if (this.canAnimalMoveTo(nextPos.col, nextPos.row, worldMap, animal.zone)) {
            animal.direction = randomDir
            animal.targetCol = nextPos.col
            animal.targetRow = nextPos.row
            animal.col = nextPos.col
            animal.row = nextPos.row
          }
        }
      }
    }
  }

  checkCollisions(player, survivalStats, inventory) {
    const results = {
      damageTaken: 0,
      animalsCaught: [],
      animalsKilled: []
    }

    for (const animal of this.animals) {
      if (!animal.isAlive) continue

      const distance = this.getDistance(animal.col, animal.row, player.col, player.row)

      if (distance <= 1) {
        if (animal.type === 'wolf' && animal.isHostile) {
          results.damageTaken += animal.damage
          survivalStats.health -= animal.damage
        }
      }
    }

    return results
  }

  tryCatchRabbit(player, inventory) {
    for (const animal of this.animals) {
      if (!animal.isAlive || animal.type !== 'rabbit') continue

      const distance = this.getDistance(animal.col, animal.row, player.col, player.row)
      if (distance <= 1) {
        animal.isAlive = false
        this.removeAnimal(animal.id)

        for (const item of animal.loot) {
          inventory.addItem(item.type, item.quantity)
        }

        return {
          success: true,
          animal: animal,
          loot: animal.loot
        }
      }
    }
    return { success: false, reason: '附近没有可捕获的兔子' }
  }

  attackWolf(player, inventory, survivalStats) {
    if (!inventory.hasTool('stone_axe')) {
      return { success: false, reason: '需要装备石斧才能攻击狼' }
    }

    for (const animal of this.animals) {
      if (!animal.isAlive || animal.type !== 'wolf') continue

      const distance = this.getDistance(animal.col, animal.row, player.col, player.row)
      if (distance <= 2) {
        const damage = 10 * survivalStats.getCombatMultiplier()
        animal.health -= damage

        if (animal.health <= 0) {
          animal.isAlive = false
          this.removeAnimal(animal.id)

          for (const item of animal.loot) {
            inventory.addItem(item.type, item.quantity)
          }

          const toolResult = inventory.useTool('stone_axe')
          if (toolResult === 'broken') {
            return {
              success: true,
              killed: true,
              animal: animal,
              loot: animal.loot,
              toolBroken: true,
              damageDealt: damage
            }
          }

          return {
            success: true,
            killed: true,
            animal: animal,
            loot: animal.loot,
            toolBroken: false,
            damageDealt: damage
          }
        } else {
          return {
            success: true,
            killed: false,
            animal: animal,
            damageDealt: damage,
            remainingHealth: animal.health
          }
        }
      }
    }
    return { success: false, reason: '附近没有可攻击的狼' }
  }

  update(player, worldMap, survivalStats, inventory, currentTime) {
    if (currentTime - this.lastUpdateTime < this.updateInterval) {
      return null
    }
    this.lastUpdateTime = currentTime

    if (this.animals.length < this.maxAnimals) {
      if (Math.random() < 0.05) {
        this.spawnAnimal(worldMap)
      }
    }

    for (const animal of this.animals) {
      this.updateAnimalBehavior(animal, player, worldMap, currentTime)
    }

    const collisionResult = this.checkCollisions(player, survivalStats, inventory)

    return collisionResult
  }

  getVisibleAnimals(worldMap) {
    return this.animals.filter(animal => {
      if (!animal.isAlive) return false
      return worldMap.isTileRevealed(animal.col, animal.row)
    })
  }

  getAnimalsInZone(zoneType) {
    return this.animals.filter(animal => 
      animal.isAlive && animal.zone === zoneType
    )
  }

  reset() {
    this.animals = []
    this.lastUpdateTime = 0
  }

  toJSON() {
    return {
      animals: this.animals,
      maxAnimals: this.maxAnimals
    }
  }

  fromJSON(data) {
    this.animals = data.animals || []
    this.maxAnimals = data.maxAnimals || 3
  }
}

export { AnimalSystem, ANIMAL_TYPES }
