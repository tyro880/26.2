const ZONE_TYPES = {
  CAMP: 'camp',
  STREAM: 'stream',
  FOREST: 'forest',
  BAMBOO: 'bamboo',
  REEF: 'reef'
}

const ZONE_CONFIG = {
  [ZONE_TYPES.CAMP]: {
    name: '营地',
    color: '#8B4513',
    fogColor: '#333',
    resources: [],
    isSafe: true,
    danger: 0
  },
  [ZONE_TYPES.STREAM]: {
    name: '溪流',
    color: '#4682B4',
    fogColor: '#333',
    resources: ['fish', 'stone', 'water'],
    isSafe: true,
    danger: 0
  },
  [ZONE_TYPES.FOREST]: {
    name: '密林',
    color: '#006400',
    fogColor: '#1a4a1a',
    resources: ['wood', 'herb', 'fruit'],
    isSafe: false,
    danger: 0.3
  },
  [ZONE_TYPES.BAMBOO]: {
    name: '竹林',
    color: '#6B8E23',
    fogColor: '#1a5a1a',
    resources: ['bamboo', 'fruit'],
    isSafe: false,
    danger: 0.15
  },
  [ZONE_TYPES.REEF]: {
    name: '礁石滩',
    color: '#708090',
    fogColor: '#333',
    resources: ['metal', 'shell'],
    isSafe: false,
    danger: 0.2
  }
}

const RESOURCE_TYPES = {
  wood: { name: '木材', icon: '🪵', iconType: 'block', blockColor: '#8B4513', stackable: true, maxStack: 99 },
  stone: { name: '石头', icon: '🪨', iconType: 'block', blockColor: '#808080', stackable: true, maxStack: 99 },
  bamboo: { name: '竹子', icon: '🎋', stackable: true, maxStack: 99 },
  metal: { name: '金属碎片', icon: '⚙️', stackable: true, maxStack: 99 },
  fish: { name: '鱼', icon: '🐟', stackable: true, maxStack: 20 },
  fruit: { name: '野果', icon: '🍎', iconType: 'circle', blockColor: '#FF6347', stackable: true, maxStack: 30 },
  herb: { name: '草药', icon: '🌿', iconType: 'leaf', blockColor: '#32CD32', stackable: true, maxStack: 20 },
  water: { name: '淡水', icon: '💧', stackable: true, maxStack: 50 },
  shell: { name: '贝壳', icon: '🐚', stackable: true, maxStack: 50 },
  stone_axe: { name: '石斧', icon: '🪓', stackable: false, durability: 20, type: 'tool' },
  fish_spear: { name: '鱼叉', icon: '🔱', stackable: false, durability: 15, type: 'tool' },
  rope: { name: '绳索', icon: '🪢', stackable: true, maxStack: 20 },
  container: { name: '竹制容器', icon: '🎍', stackable: true, maxStack: 10 },
  raw_meat: { name: '生肉', icon: '🥩', stackable: true, maxStack: 20 },
  animal_hide: { name: '兽皮', icon: '🦊', stackable: true, maxStack: 10 }
}

class WorldMap {
  constructor(width = 800, height = 600) {
    this.width = width
    this.height = height
    this.tileSize = 40
    this.cols = Math.ceil(width / this.tileSize)
    this.rows = Math.ceil(height / this.tileSize)
    
    this.zones = this.createZones()
    this.fog = this.createFog()
    this.resourcePoints = this.createResourcePoints()
    this.zoneBoundaries = this.createZoneBoundaries()
  }

  createZones() {
    const zones = []
    const centerX = this.cols / 2
    const centerY = this.rows / 2
    
    zones.push({
      type: ZONE_TYPES.CAMP,
      name: '营地',
      bounds: {
        startCol: Math.floor(centerX - 3),
        startRow: Math.floor(centerY - 2),
        endCol: Math.floor(centerX + 2),
        endRow: Math.floor(centerY + 2)
      },
      revealed: true
    })
    
    zones.push({
      type: ZONE_TYPES.STREAM,
      name: '溪流',
      bounds: {
        startCol: Math.floor(centerX + 3),
        startRow: Math.floor(centerY - 1),
        endCol: Math.floor(centerX + 7),
        endRow: Math.floor(centerY + 1)
      },
      revealed: true
    })
    
    zones.push({
      type: ZONE_TYPES.FOREST,
      name: '密林',
      bounds: {
        startCol: Math.floor(centerX - 8),
        startRow: Math.floor(centerY - 5),
        endCol: Math.floor(centerX - 4),
        endRow: Math.floor(centerY + 3)
      },
      revealed: true
    })
    
    zones.push({
      type: ZONE_TYPES.BAMBOO,
      name: '竹林',
      bounds: {
        startCol: Math.floor(centerX - 1),
        startRow: Math.floor(centerY + 4),
        endCol: Math.floor(centerX + 3),
        endRow: Math.floor(centerY + 7)
      },
      revealed: true
    })
    
    zones.push({
      type: ZONE_TYPES.REEF,
      name: '礁石滩',
      bounds: {
        startCol: Math.floor(centerX + 4),
        startRow: Math.floor(centerY - 6),
        endCol: Math.floor(centerX + 8),
        endRow: Math.floor(centerY - 3)
      },
      revealed: true
    })
    
    return zones
  }

  createFog() {
    const fog = []
    for (let row = 0; row < this.rows; row++) {
      fog[row] = []
      for (let col = 0; col < this.cols; col++) {
        fog[row][col] = true
      }
    }
    
    this.zones.forEach(zone => {
      if (zone.revealed) {
        for (let row = zone.bounds.startRow; row <= zone.bounds.endRow; row++) {
          for (let col = zone.bounds.startCol; col <= zone.bounds.endCol; col++) {
            if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
              fog[row][col] = false
            }
          }
        }
      }
    })
    
    return fog
  }

  createResourcePoints() {
    const points = []
    const centerX = this.cols / 2
    const centerY = this.rows / 2
    
    points.push({
      id: 'camp_shelter',
      col: Math.floor(centerX - 1),
      row: Math.floor(centerY),
      type: 'shelter',
      zone: ZONE_TYPES.CAMP,
      name: '简易庇护所'
    })
    
    points.push({
      id: 'stream_fish_1',
      col: Math.floor(centerX + 4),
      row: Math.floor(centerY),
      type: 'fish',
      zone: ZONE_TYPES.STREAM,
      name: '鱼群',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'stream_stone_1',
      col: Math.floor(centerX + 5),
      row: Math.floor(centerY - 1),
      type: 'stone',
      zone: ZONE_TYPES.STREAM,
      name: '石堆',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'forest_wood_1',
      col: Math.floor(centerX - 6),
      row: Math.floor(centerY - 2),
      type: 'wood',
      zone: ZONE_TYPES.FOREST,
      name: '大树',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'forest_wood_2',
      col: Math.floor(centerX - 5),
      row: Math.floor(centerY + 1),
      type: 'wood',
      zone: ZONE_TYPES.FOREST,
      name: '大树',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'forest_herb_1',
      col: Math.floor(centerX - 7),
      row: Math.floor(centerY),
      type: 'herb',
      zone: ZONE_TYPES.FOREST,
      name: '草药丛',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'forest_fruit_1',
      col: Math.floor(centerX - 5),
      row: Math.floor(centerY - 4),
      type: 'fruit',
      zone: ZONE_TYPES.FOREST,
      name: '野果树',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'bamboo_bamboo_1',
      col: Math.floor(centerX + 1),
      row: Math.floor(centerY + 5),
      type: 'bamboo',
      zone: ZONE_TYPES.BAMBOO,
      name: '竹林',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'bamboo_fruit_1',
      col: Math.floor(centerX),
      row: Math.floor(centerY + 6),
      type: 'fruit',
      zone: ZONE_TYPES.BAMBOO,
      name: '野果树',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'reef_metal_1',
      col: Math.floor(centerX + 5),
      row: Math.floor(centerY - 5),
      type: 'metal',
      zone: ZONE_TYPES.REEF,
      name: '金属碎片',
      collected: false,
      respawnTime: 0
    })
    
    points.push({
      id: 'reef_shell_1',
      col: Math.floor(centerX + 7),
      row: Math.floor(centerY - 4),
      type: 'shell',
      zone: ZONE_TYPES.REEF,
      name: '贝壳堆',
      collected: false,
      respawnTime: 0
    })
    
    return points
  }

  createZoneBoundaries() {
    const boundaries = []
    this.zones.forEach(zone => {
      const b = zone.bounds
      boundaries.push({
        zone: zone.type,
        startCol: b.startCol,
        startRow: b.startRow,
        endCol: b.endCol,
        endRow: b.endRow
      })
    })
    return boundaries
  }

  getZoneAt(col, row) {
    for (const zone of this.zones) {
      const b = zone.bounds
      if (col >= b.startCol && col <= b.endCol && row >= b.startRow && row <= b.endRow) {
        return zone
      }
    }
    return null
  }

  isTileRevealed(col, row) {
    if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
      return !this.fog[row][col]
    }
    return false
  }

  revealZone(zoneType) {
    const zone = this.zones.find(z => z.type === zoneType)
    if (zone && !zone.revealed) {
      zone.revealed = true
      const b = zone.bounds
      for (let row = b.startRow; row <= b.endRow; row++) {
        for (let col = b.startCol; col <= b.endCol; col++) {
          if (row >= 0 && row < this.rows && col >= 0 && col < this.cols) {
            this.fog[row][col] = false
          }
        }
      }
      return true
    }
    return false
  }

  getResourcePointAt(col, row) {
    return this.resourcePoints.find(p => p.col === col && p.row === row)
  }

  collectResource(pointId) {
    const point = this.resourcePoints.find(p => p.id === pointId)
    if (point && !point.collected && point.type !== 'shelter') {
      point.collected = true
      return true
    }
    return false
  }

  respawnResources() {
    this.resourcePoints.forEach(point => {
      if (point.collected && point.type !== 'shelter') {
        point.collected = false
      }
    })
  }

  getRevealedZones() {
    return this.zones.filter(z => z.revealed).map(z => z.type)
  }

  isZoneRevealed(zoneType) {
    const zone = this.zones.find(z => z.type === zoneType)
    return zone ? zone.revealed : false
  }

  getZoneConfig(zoneType) {
    return ZONE_CONFIG[zoneType]
  }

  getResourceConfig(resourceType) {
    return RESOURCE_TYPES[resourceType]
  }
}

export { WorldMap, ZONE_TYPES, RESOURCE_TYPES, ZONE_CONFIG }
