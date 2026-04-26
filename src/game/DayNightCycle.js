class DayNightCycle {
  constructor() {
    this.day = 1
    this.hour = 6
    this.isNight = false
    this.timeScale = 1
    
    this.dayStartHour = 6
    this.nightStartHour = 20
  }

  updateTime(deltaMinutes = 1) {
    const oldHour = this.hour
    this.hour += deltaMinutes / 60
    
    if (this.hour >= 24) {
      this.hour -= 24
      return { dayPassed: true, newDay: this.day }
    }
    
    const wasNight = this.isNight
    if (this.hour >= this.nightStartHour || this.hour < this.dayStartHour) {
      this.isNight = true
    } else {
      this.isNight = false
    }
    
    if (wasNight !== this.isNight) {
      return {
        timeOfDayChanged: true,
        isNight: this.isNight
      }
    }
    
    return { timeUpdated: true }
  }

  getTimeOfDay() {
    if (this.hour >= this.dayStartHour && this.hour < 12) {
      return 'morning'
    } else if (this.hour >= 12 && this.hour < 16) {
      return 'afternoon'
    } else if (this.hour >= 16 && this.hour < this.nightStartHour) {
      return 'evening'
    } else {
      return 'night'
    }
  }

  getTimeDisplay() {
    const hours = Math.floor(this.hour)
    const minutes = Math.floor((this.hour % 1) * 60)
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`
  }

  isDaytime() {
    return !this.isNight
  }

  isNighttime() {
    return this.isNight
  }

  canSleep(player) {
    return player.isInCamp && (this.isNight || this.hour >= 18)
  }

  sleep(player, survivalStats, craftingSystem, inventory, worldMap) {
    if (!this.canSleep(player)) {
      return { success: false, reason: '无法在此处或此时睡觉' }
    }
    
    const oldDay = this.day
    this.day++
    this.hour = 6
    this.isNight = false
    
    const sleepResults = {
      success: true,
      oldDay,
      newDay: this.day,
      effects: {
        spiritRestored: 0,
        waterProduced: 0,
        foodProduced: 0
      }
    }
    
    let spiritBonus = 30
    if (craftingSystem.isBuildingBuilt('bed')) {
      const bedEffect = craftingSystem.getBuildingEffect('bed')
      spiritBonus = bedEffect?.spiritBonus || 50
    }
    survivalStats.consumeSpirit(spiritBonus)
    sleepResults.effects.spiritRestored = spiritBonus
    
    survivalStats.restoreStamina(100)
    
    if (craftingSystem.isBuildingBuilt('waterPurifier')) {
      const waterEffect = craftingSystem.getBuildingEffect('waterPurifier')
      const waterProduced = waterEffect?.waterPerDay || 3
      inventory.addItem('water', waterProduced)
      sleepResults.effects.waterProduced = waterProduced
    }
    
    if (craftingSystem.isBuildingBuilt('trap')) {
      const trapEffect = craftingSystem.getBuildingEffect('trap')
      const foodProduced = trapEffect?.foodPerDay || 1
      inventory.addItem('fish', foodProduced)
      sleepResults.effects.foodProduced = foodProduced
    }
    
    worldMap.respawnResources()
    
    return sleepResults
  }

  getDay() {
    return this.day
  }

  getHour() {
    return this.hour
  }

  reset() {
    this.day = 1
    this.hour = 6
    this.isNight = false
  }

  toJSON() {
    return {
      day: this.day,
      hour: this.hour,
      isNight: this.isNight
    }
  }

  fromJSON(data) {
    this.day = data.day || 1
    this.hour = data.hour || 6
    this.isNight = data.isNight || false
  }
}

export { DayNightCycle }
