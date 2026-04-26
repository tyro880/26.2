import { RESOURCE_TYPES } from './WorldMap.js'

class Inventory {
  constructor(slots = 20) {
    this.slots = slots
    this.items = new Array(slots).fill(null)
  }

  addItem(itemType, quantity = 1) {
    const config = RESOURCE_TYPES[itemType]
    if (!config) return false
    
    if (config.stackable) {
      let remaining = quantity
      for (let i = 0; i < this.slots && remaining > 0; i++) {
        const slot = this.items[i]
        if (slot && slot.type === itemType) {
          const canAdd = Math.min(remaining, config.maxStack - slot.quantity)
          slot.quantity += canAdd
          remaining -= canAdd
        }
      }
      
      while (remaining > 0) {
        const emptySlot = this.findEmptySlot()
        if (emptySlot === -1) break
        const addAmount = Math.min(remaining, config.maxStack)
        this.items[emptySlot] = {
          type: itemType,
          quantity: addAmount
        }
        remaining -= addAmount
      }
      
      return remaining === 0
    } else {
      for (let i = 0; i < quantity; i++) {
        const emptySlot = this.findEmptySlot()
        if (emptySlot === -1) return false
        
        this.items[emptySlot] = {
          type: itemType,
          quantity: 1,
          durability: config.durability || null,
          maxDurability: config.durability || null
        }
      }
      return true
    }
  }

  removeItem(itemType, quantity = 1) {
    let remaining = quantity
    const config = RESOURCE_TYPES[itemType]
    if (!config) return false
    
    if (config.stackable) {
      for (let i = 0; i < this.slots && remaining > 0; i++) {
        const slot = this.items[i]
        if (slot && slot.type === itemType) {
          const removeAmount = Math.min(remaining, slot.quantity)
          slot.quantity -= removeAmount
          remaining -= removeAmount
          if (slot.quantity <= 0) {
            this.items[i] = null
          }
        }
      }
      return remaining === 0
    } else {
      for (let i = 0; i < this.slots && remaining > 0; i++) {
        if (this.items[i] && this.items[i].type === itemType) {
          this.items[i] = null
          remaining--
        }
      }
      return remaining === 0
    }
  }

  getItemCount(itemType) {
    let count = 0
    for (let i = 0; i < this.slots; i++) {
      const slot = this.items[i]
      if (slot && slot.type === itemType) {
        count += slot.quantity
      }
    }
    return count
  }

  hasItem(itemType, quantity = 1) {
    return this.getItemCount(itemType) >= quantity
  }

  findEmptySlot() {
    for (let i = 0; i < this.slots; i++) {
      if (this.items[i] === null) return i
    }
    return -1
  }

  hasEmptySlot() {
    return this.findEmptySlot() !== -1
  }

  useTool(itemType) {
    for (let i = 0; i < this.slots; i++) {
      const slot = this.items[i]
      if (slot && slot.type === itemType && slot.durability !== null) {
        slot.durability--
        if (slot.durability <= 0) {
          this.items[i] = null
          return 'broken'
        }
        return 'used'
      }
    }
    return 'not_found'
  }

  getToolDurability(itemType) {
    for (let i = 0; i < this.slots; i++) {
      const slot = this.items[i]
      if (slot && slot.type === itemType && slot.durability !== null) {
        return slot.durability
      }
    }
    return 0
  }

  hasTool(itemType) {
    for (let i = 0; i < this.slots; i++) {
      if (this.items[i] && this.items[i].type === itemType) {
        return true
      }
    }
    return false
  }

  swapSlots(index1, index2) {
    if (index1 < 0 || index1 >= this.slots || index2 < 0 || index2 >= this.slots) {
      return false
    }
    const temp = this.items[index1]
    this.items[index1] = this.items[index2]
    this.items[index2] = temp
    return true
  }

  clear() {
    this.items = new Array(this.slots).fill(null)
  }

  toJSON() {
    return {
      slots: this.slots,
      items: this.items
    }
  }

  fromJSON(data) {
    this.slots = data.slots || 20
    this.items = data.items || new Array(this.slots).fill(null)
  }
}

export { Inventory }
