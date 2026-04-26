class SurvivalStats {
  constructor() {
    this.hunger = 100
    this.thirst = 100
    this.spirit = 100
    this.health = 100
    this.stamina = 100
    
    this.maxHunger = 100
    this.maxThirst = 100
    this.maxSpirit = 100
    this.maxHealth = 100
    this.maxStamina = 100
    
    this.hungerDecayRate = 0.5
    this.thirstDecayRate = 0.8
    this.spiritDecayRate = 0.2
    this.healthDecayRate = 0.1
    this.staminaDecayRate = 1.0
    
    this.isDead = false
    this.deathReason = null
  }

  update(deltaTime = 1, isNight = false, isInCamp = true, weather = 'sunny') {
    if (this.isDead) return
    
    let hungerDecay = this.hungerDecayRate
    let thirstDecay = this.thirstDecayRate
    let spiritDecay = this.spiritDecayRate
    let healthDecay = 0
    let staminaDecay = 0
    
    if (isNight && !isInCamp) {
      spiritDecay *= 5
      if (Math.random() < 0.3) {
        healthDecay = 10
      }
    }
    
    if (weather === 'rainy') {
      thirstDecay *= 0.5
    }
    
    if (weather === 'stormy') {
      spiritDecay *= 2
    }
    
    if (this.hunger <= 0) {
      healthDecay += 2
    }
    
    if (this.thirst <= 0) {
      healthDecay += 3
    }
    
    this.hunger = Math.max(0, this.hunger - hungerDecay * deltaTime)
    this.thirst = Math.max(0, this.thirst - thirstDecay * deltaTime)
    this.spirit = Math.max(0, this.spirit - spiritDecay * deltaTime)
    this.health = Math.max(0, this.health - healthDecay * deltaTime)
    
    if (this.health <= 0) {
      this.isDead = true
      if (this.hunger <= 0 && this.thirst <= 0) {
        this.deathReason = '你因饥饿和口渴而死亡'
      } else if (this.hunger <= 0) {
        this.deathReason = '你因饥饿而死亡'
      } else if (this.thirst <= 0) {
        this.deathReason = '你因口渴而死亡'
      } else {
        this.deathReason = '你的生命值耗尽了'
      }
    }
  }

  consumeHunger(amount) {
    this.hunger = Math.min(this.maxHunger, this.hunger + amount)
  }

  consumeThirst(amount) {
    this.thirst = Math.min(this.maxThirst, this.thirst + amount)
  }

  consumeSpirit(amount) {
    this.spirit = Math.min(this.maxSpirit, this.spirit + amount)
  }

  consumeHealth(amount) {
    this.health = Math.min(this.maxHealth, this.health + amount)
  }

  consumeStamina(amount) {
    this.stamina = Math.max(0, this.stamina - amount)
  }

  restoreStamina(amount) {
    this.stamina = Math.min(this.maxStamina, this.stamina + amount)
  }

  getGatheringSpeedMultiplier() {
    if (this.spirit >= 80) return 1.5
    if (this.spirit >= 60) return 1.2
    if (this.spirit >= 40) return 1.0
    if (this.spirit >= 20) return 0.7
    return 0.5
  }

  getCombatMultiplier() {
    let multiplier = 1.0
    if (this.health < 50) multiplier *= 0.8
    if (this.spirit < 40) multiplier *= 0.7
    if (this.hunger < 30) multiplier *= 0.6
    if (this.stamina < 20) multiplier *= 0.5
    return multiplier
  }

  reset() {
    this.hunger = 100
    this.thirst = 100
    this.spirit = 100
    this.health = 100
    this.stamina = 100
    this.isDead = false
    this.deathReason = null
  }

  toJSON() {
    return {
      hunger: this.hunger,
      thirst: this.thirst,
      spirit: this.spirit,
      health: this.health,
      stamina: this.stamina,
      isDead: this.isDead,
      deathReason: this.deathReason
    }
  }

  fromJSON(data) {
    this.hunger = data.hunger || 100
    this.thirst = data.thirst || 100
    this.spirit = data.spirit || 100
    this.health = data.health || 100
    this.stamina = data.stamina || 100
    this.isDead = data.isDead || false
    this.deathReason = data.deathReason || null
  }
}

export { SurvivalStats }
