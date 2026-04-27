const WEATHER_TYPES = {
  sunny: {
    name: '晴天',
    icon: '☀️',
    waterProductionMultiplier: 1,
    fireEffective: true,
    canExplore: true,
    spiritEffect: 0,
    description: '阳光明媚，适合外出探索'
  },
  rainy: {
    name: '雨天',
    icon: '🌧️',
    waterProductionMultiplier: 1.5,
    fireEffective: false,
    canExplore: true,
    spiritEffect: -5,
    description: '溪流产水增加，但火堆无法使用'
  },
  stormy: {
    name: '暴风雨',
    icon: '⛈️',
    waterProductionMultiplier: 2,
    fireEffective: false,
    canExplore: false,
    spiritEffect: -15,
    description: '无法外出，精神大幅下降'
  }
}

const RANDOM_EVENTS = {
  chest: {
    id: 'chest',
    name: '发现沉船宝箱',
    description: '你在海滩上发现了一个被海浪冲上来的宝箱，里面可能有好东西！',
    icon: '📦',
    options: [
      { id: 'open', text: '打开宝箱', result: 'loot' },
      { id: 'ignore', text: '无视它', result: 'ignore' }
    ],
    loot: [
      { type: 'rope', quantity: 3, chance: 0.8 },
      { type: 'metal', quantity: 2, chance: 0.5 },
      { type: 'herb', quantity: 3, chance: 0.6 }
    ]
  },
  rainstorm: {
    id: 'rainstorm',
    name: '暴雨突袭',
    description: '天空突然暗了下来，一场暴雨即将来临。',
    icon: '🌧️',
    options: [
      { id: 'shelter', text: '找地方躲雨', result: 'shelter' },
      { id: 'continue', text: '继续行动', result: 'continue' }
    ]
  },
  tracks: {
    id: 'tracks',
    name: '发现野兽踪迹',
    description: '你在地上发现了新鲜的野兽脚印，附近可能有危险生物出没。',
    icon: '🐾',
    options: [
      { id: 'investigate', text: '追踪查看', result: 'investigate' },
      { id: 'avoid', text: '绕道而行', result: 'avoid' }
    ]
  },
  fruit_tree: {
    id: 'fruit_tree',
    name: '发现果树',
    description: '你发现了一棵结满果实的树，看起来很美味！',
    icon: '🌳',
    options: [
      { id: 'pick', text: '采摘果实', result: 'pick' },
      { id: 'ignore', text: '继续前进', result: 'ignore' }
    ],
    loot: [{ type: 'fruit', quantity: 5, chance: 1 }]
  },
  herbs: {
    id: 'herbs',
    name: '发现草药',
    description: '地上长着一片看起来有药用价值的植物。',
    icon: '🌿',
    options: [
      { id: 'collect', text: '采集草药', result: 'collect' },
      { id: 'ignore', text: '无视它', result: 'ignore' }
    ],
    loot: [{ type: 'herb', quantity: 3, chance: 1 }]
  }
}

class EventEngine {
  constructor() {
    this.currentEvent = null
    this.currentWeather = 'sunny'
    this.diaryEntries = []
  }

  generateWeather() {
    const roll = Math.random()
    let newWeather
    
    if (roll < 0.5) {
      newWeather = 'sunny'
    } else if (roll < 0.85) {
      newWeather = 'rainy'
    } else {
      newWeather = 'stormy'
    }
    
    this.currentWeather = newWeather
    return newWeather
  }

  getCurrentWeather() {
    return this.currentWeather
  }

  getWeatherConfig() {
    return WEATHER_TYPES[this.currentWeather]
  }

  canExplore() {
    const weather = WEATHER_TYPES[this.currentWeather]
    return weather ? weather.canExplore : true
  }

  triggerRandomEvent(zoneType = null) {
    const eventKeys = Object.keys(RANDOM_EVENTS)
    const randomKey = eventKeys[Math.floor(Math.random() * eventKeys.length)]
    this.currentEvent = JSON.parse(JSON.stringify(RANDOM_EVENTS[randomKey]))
    return this.currentEvent
  }

  handleEventChoice(optionId, inventory, survivalStats) {
    if (!this.currentEvent) return null
    
    const option = this.currentEvent.options.find(o => o.id === optionId)
    if (!option) return null
    
    let result = {
      success: false,
      message: '',
      items: [],
      effects: {}
    }
    
    switch (option.result) {
      case 'loot':
        if (this.currentEvent.loot) {
          for (const lootItem of this.currentEvent.loot) {
            if (Math.random() < lootItem.chance) {
              const added = inventory.addItem(lootItem.type, lootItem.quantity)
              result.items.push({
                type: lootItem.type,
                quantity: lootItem.quantity,
                added
              })
            }
          }
        }
        result.success = true
        result.message = '你打开了宝箱，获得了一些物品！'
        break
        
      case 'ignore':
        result.success = true
        result.message = '你选择无视，继续前进。'
        break
        
      case 'shelter':
        result.success = true
        result.message = '你找到地方躲雨，虽然耽误了时间，但没有淋湿。'
        result.effects = { stamina: -5 }
        survivalStats.consumeStamina(5)
        break
        
      case 'continue':
        result.success = true
        result.message = '你冒雨前进，被淋成了落汤鸡，精神有些萎靡。'
        result.effects = { spirit: -10 }
        survivalStats.consumeSpirit(-10)
        break
        
      case 'investigate':
        if (Math.random() < 0.5) {
          result.success = false
          result.message = '你追踪脚印，遇到了野兽！'
          result.encounter = true
          result.encounterType = Math.random() < 0.5 ? 'wolf' : 'boar'
        } else {
          result.success = true
          result.message = '你追踪脚印，发现了野兽的巢穴，里面有些有用的东西。'
          const added = inventory.addItem('rope', 2)
          result.items.push({ type: 'rope', quantity: 2, added })
        }
        break
        
      case 'avoid':
        result.success = true
        result.message = '你选择绕道而行，安全第一。'
        result.effects = { stamina: -3 }
        survivalStats.consumeStamina(3)
        break
        
      case 'pick':
      case 'collect':
        if (this.currentEvent.loot) {
          for (const lootItem of this.currentEvent.loot) {
            if (Math.random() < lootItem.chance) {
              const added = inventory.addItem(lootItem.type, lootItem.quantity)
              result.items.push({
                type: lootItem.type,
                quantity: lootItem.quantity,
                added
              })
            }
          }
        }
        result.success = true
        result.message = '你收集了这些物资！'
        break
    }
    
    this.currentEvent = null
    return result
  }

  addDiaryEntry(day, data) {
    const entry = {
      day,
      date: new Date().toISOString(),
      weather: this.currentWeather,
      actions: data.actions || [],
      events: data.events || [],
      resourcesGathered: data.resourcesGathered || [],
      buildingsBuilt: data.buildingsBuilt || [],
      survivalStats: data.survivalStats || {}
    }
    
    entry.summary = this.generateDiarySummary(entry)
    
    this.diaryEntries.push(entry)
    return entry
  }

  generateDiarySummary(entry) {
    let summary = `第 ${entry.day} 天`
    summary += `（${WEATHER_TYPES[entry.weather]?.name || '未知天气'}）`
    summary += '\n\n'
    
    if (entry.actions.length > 0) {
      summary += '今日活动：\n'
      entry.actions.forEach(action => {
        summary += `- ${action}\n`
      })
      summary += '\n'
    }
    
    if (entry.events.length > 0) {
      summary += '遭遇事件：\n'
      entry.events.forEach(event => {
        summary += `- ${event}\n`
      })
      summary += '\n'
    }
    
    if (entry.resourcesGathered.length > 0) {
      summary += '收集资源：\n'
      entry.resourcesGathered.forEach(res => {
        summary += `- ${res.name} x${res.quantity}\n`
      })
      summary += '\n'
    }
    
    if (entry.buildingsBuilt.length > 0) {
      summary += '建造设施：\n'
      entry.buildingsBuilt.forEach(building => {
        summary += `- ${building}\n`
      })
      summary += '\n'
    }
    
    summary += '状态汇总：\n'
    summary += `饥饿: ${Math.round(entry.survivalStats.hunger || 0)}%\n`
    summary += `口渴: ${Math.round(entry.survivalStats.thirst || 0)}%\n`
    summary += `精神: ${Math.round(entry.survivalStats.spirit || 0)}%\n`
    summary += `健康: ${Math.round(entry.survivalStats.health || 0)}%\n`
    summary += `体力: ${Math.round(entry.survivalStats.stamina || 0)}%\n`
    
    return summary
  }

  getLatestDiary() {
    if (this.diaryEntries.length === 0) return null
    return this.diaryEntries[this.diaryEntries.length - 1]
  }

  getAllDiaries() {
    return [...this.diaryEntries]
  }

  reset() {
    this.currentEvent = null
    this.currentWeather = 'sunny'
    this.diaryEntries = []
  }

  toJSON() {
    return {
      currentWeather: this.currentWeather,
      diaryEntries: this.diaryEntries
    }
  }

  fromJSON(data) {
    this.currentWeather = data.currentWeather || 'sunny'
    this.diaryEntries = data.diaryEntries || []
  }
}

export { EventEngine, WEATHER_TYPES, RANDOM_EVENTS }
