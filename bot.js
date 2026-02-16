const mineflayer = require('mineflayer')
const { pathfinder, Movements, goals } = require('mineflayer-pathfinder')
const pvp = require('mineflayer-pvp').plugin
const armorManager = require('mineflayer-armor-manager')
const mcDataLoader = require('minecraft-data')

const owner = 'player26343YT'

const bot = mineflayer.createBot({
  host: 'GUGU-GAGA.aternos.me',
  port: 54727,
  username: 'chatGPT',
  version: '1.21.4'
})

bot.loadPlugin(pathfinder)
bot.loadPlugin(pvp)
bot.loadPlugin(armorManager)

let mcData
let movements
let guardMode = false
let followMode = false

/* =========================
   SPAWN
========================= */

bot.once('spawn', () => {
  mcData = mcDataLoader(bot.version)

  movements = new Movements(bot, mcData)
  movements.canOpenDoors = true
  movements.canDig = true
  movements.allow1by1towers = true
  movements.allowParkour = true

  bot.pathfinder.setMovements(movements)

  bot.chat('GUGU GAGAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA lol i like port of this server')
  equipBestArmor()
})

/* =========================
   ARMOR
========================= */

function equipBestArmor() {
  bot.armorManager.equipAll()
}

async function dropAllArmor() {
  try {
    const slots = ['head', 'torso', 'legs', 'feet']

    for (const slot of slots) {
      const item = bot.inventory.slots[bot.getEquipmentDestSlot(slot)]
      if (item) {
        await bot.unequip(slot)
        await bot.tossStack(item)
      }
    }

    bot.chat('Armor dropped.')
  } catch (err) {
    console.log(err)
  }
}

/* =========================
   DROP ALL
========================= */

async function dropEverything() {
  try {
    for (const item of bot.inventory.items()) {
      await bot.tossStack(item)
    }
    bot.chat('Inventory dropped.')
  } catch (err) {
    console.log(err)
  }
}

/* =========================
   BEST TOOL
========================= */

async function equipBestTool(block) {
  const tool = bot.pathfinder.bestHarvestTool(block)
  if (tool) await bot.equip(tool, 'hand')
}

/* =========================
   MINE
========================= */

async function mineBlock(blockName) {
  const blockData = mcData.blocksByName[blockName]

  if (!blockData) {
    bot.chat('Invalid block name.')
    return
  }

  const block = bot.findBlock({
    matching: blockData.id,
    maxDistance: 64
  })

  if (!block) {
    bot.chat('Block not found.')
    return
  }

  try {
    await equipBestTool(block)

    await bot.pathfinder.goto(
      new goals.GoalNear(
        block.position.x,
        block.position.y,
        block.position.z,
        1
      )
    )

    await bot.dig(block)
    bot.chat('Block mined: ' + blockName)
  } catch (err) {
    console.log(err)
    bot.chat('Mining failed.')
  }
}

/* =========================
   WEAPON + SHIELD
========================= */

async function equipBestWeapon() {
  const priority = [
    'netherite_sword',
    'diamond_sword',
    'iron_sword',
    'stone_sword'
  ]

  for (const name of priority) {
    const item = bot.inventory.items().find(i => i.name === name)
    if (item) {
      await bot.equip(item, 'hand')
      return
    }
  }
}

async function equipShield() {
  const shield = bot.inventory.items().find(i => i.name === 'shield')
  if (shield) await bot.equip(shield, 'off-hand')
}

/* =========================
   GUARD
========================= */

bot.on('entityHurt', async (entity) => {
  if (!guardMode) return

  const ownerEntity = bot.players[owner]?.entity
  if (!ownerEntity) return

  if (entity === ownerEntity) {
    const attacker = ownerEntity.lastHurtBy
    if (!attacker) return

    await equipBestWeapon()
    await equipShield()
    bot.pvp.attack(attacker)
  }
})

/* =========================
   COMMANDS
========================= */

bot.on('chat', async (username, message) => {
  if (username !== owner) return

  const msg = message.toLowerCase().trim()

  if (msg === 'stop' || msg === 'стоп') {
    guardMode = false
    followMode = false
    bot.pvp.stop()
    bot.pathfinder.stop()
    bot.chat('Stopped.')
  }

  else if (
    msg === 'come' ||
    msg === 'come to me' ||
    msg === 'иди ко мне'
  ) {
    const target = bot.players[owner]?.entity
    if (!target) return

    followMode = false
    bot.pathfinder.setGoal(new goals.GoalFollow(target, 2), true)
  }

  else if (msg === 'follow') {
    followMode = true
  }

  else if (msg === 'guard me') {
    guardMode = true
  }

  else if (msg === 'drop armor' || msg === 'выбросить броню') {
    await dropAllArmor()
  }

  else if (msg === 'drop all' || msg === 'выбросить всё') {
    await dropEverything()
  }

  else if (msg.startsWith('mine ')) {
    const blockName = msg.split(' ')[1]
    await mineBlock(blockName)
  }

  // TP (ENG + RU)
  else if (msg === 'tp to me' || msg === 'тп ко мне') {
    bot.chat(`/tp chatGPT ${owner}`)
  }
})

/* =========================
   FOLLOW LOOP
========================= */

bot.on('physicsTick', () => {
  if (!followMode) return

  const target = bot.players[owner]?.entity
  if (!target) return

  bot.pathfinder.setGoal(new goals.GoalFollow(target, 2), true)
})

/* =========================
   ANTI CRASH
========================= */

process.on('uncaughtException', (err) => {
  console.log('CRASH PREVENTED:', err)
})

bot.on('error', console.log)
bot.on('end', () => console.log('Bot disconnected'))
