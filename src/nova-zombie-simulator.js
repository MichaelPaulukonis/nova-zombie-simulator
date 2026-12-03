import 'q5'
import 'q5play'

import Player from './nova.player.js'
import Soldier from './nova.soldier.js'
import Zombie from './nova.zombie.js'
import Human from './nova.human.js'
import Doctor from './nova.doctor.js'

let sound = {}
let images = {}
let displayFont = {}
const emojiFont = 'Arial'

// https://stackoverflow.com/a/67295678/41153
// a custom 'sleep' or wait' function, that returns a Promise that resolves only after a timeout
function sleep(millisecondsDuration)
{
  return new Promise((resolve) => {
    setTimeout(resolve, millisecondsDuration);
  })
}

function findBySprite (list, sprite) {
  return list.find(entity => entity.sprite === sprite)
}

new Q5(p => {
  p.preload = () => {
    images.player = { 
      normal: p.loadImage('images/u1f635_u1f922.png'),
      invuln: p.loadImage('images/u1fae5_u1f922.png')
    }

    displayFont = p.loadFont('fonts/CharriotDeluxe.ttf');

    sound.scream = p.loadSound('audio/64940__syna-max__wilhelm_scream.wav')
    sound.gunshot = p.loadSound('audio/128297__xenonn__layered-gunshot-7.wav')
    sound.thing = p.loadSound('audio/425941__jarethorin__loopy-thing.wav')
    sound.heal = p.loadSound('audio/578581__nomiqbomi__tremolo-strings-2.mp3')
    sound.nomnom = p.loadSound('audio/543386__thedragonsspark__nom-noise.wav')
    sound.bite = p.loadSound('audio/353067__jofae__bite-cartoon-style.mp3')
    sound.bell = p.loadSound('audio/taco-bell-bong-sfx-120135.mp3')
  }

  // other modes?
  // when you die?
  
  const gameMode = {
    HELP: 'help',
    PLAYING: 'playing',
    ROUND_OVER: 'round over',

    PAUSED: 'paused',
    GAME_OVER: 'game over',
    ATTRACT: 'attract'
  }

  // starting spawn counts; startGame() restores these for each new game
  const baseLimits = { doctorLimit: 1, humanLimit: 12, soldierLimit: 2 }

  let params = {
    mode: gameMode.ATTRACT,
    previousMode: gameMode.ATTRACT,
    debugSight: false,
    pauseSnapshot: null,
    pauseRequested: false,
    gameId: 0, // bumped by startGame(); lets async continuations detect a restart
    gameOverAt: 0,
    score: 0,
    level: 0,
    livesMax: 3,
    humans: null,
    zombies: null,
    doctors: null,
    soldiers: null,
    player: {},
    ...baseLimits,
    humanList: [],
    zombieList: [],
    soldierList: [],
    doctorList: []
  }

  function resetLevel () {
    // q5play Group#deleteAll() actually deletes each sprite (physics body +
    // membership in every group) — Group#removeAll() only detaches sprites
    // from THIS group without deleting them, which would leak sprites into
    // the world. Verified against node_modules/q5play/q5play.js (removeAll
    // is `this.splice(0, this.length)`; deleteAll calls `.at(-1).delete()`
    // per sprite). deleteAll() is what the original manual
    // `o.sprite.remove()` loop was trying to achieve.
    const groups = [params.humans, params.zombies, params.doctors, params.soldiers]
    groups.forEach(group => group.deleteAll())

    params.humanList = []
    params.zombieList = []
    params.soldierList = []
    params.doctorList = []

    // bump the round counter (and limits on even rounds) before spawning, so
    // round 2, 4, 6... are the first to get the extra units
    params.level++
    if (params.level % 2 === 0) {
      params.soldierLimit++
      params.humanLimit += 2
    }

    for (let i = 0; i < params.humanLimit; i++) {
      params.humanList.push(new Human(p, null, null, undefined, undefined, params.humans))
    }
    for (let i = 0; i < params.soldierLimit; i++) {
      params.soldierList.push(new Soldier(p, null, null, -2.5, 0.02, params.soldiers))
    }
    for (let i = 0; i < params.doctorLimit; i++) {
      params.doctorList.push(new Doctor(p, null, null, -2.5, 0.001, params.doctors))
    }
  }

  // Physics only runs while PLAYING, so overlays (pause, help, round/game
  // over) freeze the board instead of letting it play on underneath.
  // Sprites are only drawn in modes that show the board: q5play draws them
  // after p.draw(), on top of any overlay text. Toggling allSprites.autoDraw
  // instead of each sprite's `visible` matters for soldiers: they're plain
  // shape sprites (no image), and q5play only rebuilds its shape draw list
  // during a physics step - with physics frozen, hidden soldiers kept
  // drawing from the stale list.
  const BOARD_MODES = [gameMode.PLAYING, gameMode.ROUND_OVER, gameMode.GAME_OVER]

  function setMode (mode) {
    params.mode = mode
    p.world.autoStep = mode === gameMode.PLAYING
    p.allSprites.autoDraw = BOARD_MODES.includes(mode)
    if (mode === gameMode.PLAYING) params.pauseSnapshot = null
  }

  function startGame () {
    params.gameId++
    params.level = 0
    params.score = 0
    Object.assign(params, baseLimits)
    resetLevel()
    if (params.player.sprite) {
      params.player.sprite.delete()
    }
    params.player = new Player(p, null, null, params.livesMax, images.player)

    params.player.sprite.overlaps(params.humans, (playerSprite, humanSprite) => {
      const humanEntity = findBySprite(params.humanList, humanSprite)
      if (!humanEntity) return
      sound.bite.play()
      humanEntity.sprite.delete()
      params.humanList.splice(params.humanList.indexOf(humanEntity), 1)
      params.zombieList.push(new Zombie(p, humanEntity.x, humanEntity.y, undefined, undefined, params.zombies))
      params.score++
    })

    params.player.sprite.overlaps(params.soldiers, (playerSprite, soldier) => {
      if (params.player.invulnerable) return
      params.player.killed()
      sound.gunshot.play()
    })

    setMode(gameMode.PLAYING)
    if (sound.thing) {
      sound.thing.setVolume(1.0)
      sound.thing.loop = true
      // play() adds a new source each call; stop the previous game's loop
      // first or restarts stack overlapping copies of the track
      sound.thing.stop()
      sound.thing.play()
    }
  }

  function displayScore () {
    p.fill(0)
    p.textSize(12)
    p.textAlign(p.LEFT)
    p.textFont(displayFont)
    p.text('Score: ' + params.score, 10, 30)
    p.text('Round: ' + params.level, 10, 40)
    p.text(`Lives: ${params.player.lives}`, 10, 50)
    p.text(`Humans: ${params.humanList.length}`, 10, 60)
    p.text(`Zombies: ${params.zombieList.length}`, 10, 70)

    p.textFont(emojiFont)
  }

  async function playloop () {
    p.background(220)
    p.textFont(emojiFont)
    params.player.move()
    params.player.display() // needed until x/y directly references sprite

    if (params.player.lives <= 0) {
      setMode(gameMode.GAME_OVER)
      params.gameOverAt = p.millis()
      sound.scream.play()
      return
    }

    for (let human of params.humanList) {
      human.move(params.zombieList, params.player)
      human.display()
    }

    for (let zombie of params.zombieList) {
      zombie.move(params.soldierList, params.humanList, params.doctorList)
      zombie.display()
    }

    // every entity group blocks soldiers' line of sight (decision-los-blockers);
    // the player's sprite is standalone, so it never blocks
    const blockerGroups = [params.zombies, params.humans, params.doctors, params.soldiers]
    for (let soldier of params.soldierList) {
      soldier.move(params.player, params.zombieList, blockerGroups)
      soldier.display()
      if (params.debugSight) soldier.drawSight()
    }

    for (let doctor of params.doctorList) {
      doctor.move(params.zombieList)
      doctor.display()
    }

    // Check for new round
    // TODO: pause briefly and say something?
    if (params.humanList.length === 0) {
      setMode(gameMode.ROUND_OVER)
      sound.bell.play()
      const gameId = params.gameId
      await sleep(1000)
      // startGame() during the pause already reset the board; don't advance it
      if (params.gameId !== gameId) return
      resetLevel()
      // help opened during the round-over pause: stay in help, resume into
      // the new round when it closes
      if (params.mode === gameMode.HELP) params.previousMode = gameMode.PLAYING
      else setMode(gameMode.PLAYING)
    }

    displayScore()
  }

  p.setup = () => {
    // Create a container div for the game
    let gameContainer = p.createDiv('')
    gameContainer.id = 'game-container'
    
    let canvas = p.createCanvas(600, 600)
    canvas.parent(gameContainer)

    // q5's default color scale resolves to 0-1 float in this build, but every
    // fill()/background() call in this codebase (carried over unchanged from
    // the original p5.js version) assumes legacy 0-255 integers - e.g.
    // background(0, 50) was clamping straight to opaque black instead of a
    // translucent overlay. Force legacy integer mode to match.
    p.colorMode(p.RGB, 255)

    p.frameRate(30)
    p.noStroke()
    p.textStyle(p.BOLD)
    // p.textFont(font);
    p.textFont(emojiFont)

    Q5.addHook('postdraw', finishPause)

    params.humans = new p.Group()
    params.zombies = new p.Group()
    params.doctors = new p.Group()
    params.soldiers = new p.Group()

    params.humans.overlaps(params.zombies, (humanSprite, zombieSprite) => {
      const humanEntity = findBySprite(params.humanList, humanSprite)
      const zombieEntity = findBySprite(params.zombieList, zombieSprite)
      if (!humanEntity || !zombieEntity) return
      sound.nomnom.play()
      humanEntity.sprite.delete()
      params.humanList.splice(params.humanList.indexOf(humanEntity), 1)
      params.zombieList.push(new Zombie(p, humanEntity.x, humanEntity.y, undefined, undefined, params.zombies))
    })

    params.soldiers.overlaps(params.zombies, (soldierSprite, zombieSprite) => {
      const zombieEntity = findBySprite(params.zombieList, zombieSprite)
      if (!zombieEntity || zombieEntity.killed) return
      sound.gunshot.play()
      zombieEntity.kill()
      // stays in zombieList/group as a gravestone until resetLevel() clears it
    })

    params.doctors.overlaps(params.zombies, (doctorSprite, zombieSprite) => {
      const doctorEntity = findBySprite(params.doctorList, doctorSprite)
      const zombieEntity = findBySprite(params.zombieList, zombieSprite)
      if (!doctorEntity || !zombieEntity || zombieEntity.killed || doctorEntity.waiting) return
      doctorEntity.wait()
      sound.heal.play()
      zombieEntity.sprite.delete()
      params.zombieList.splice(params.zombieList.indexOf(zombieEntity), 1)
      params.humanList.push(new Human(p, zombieEntity.x, zombieEntity.y, undefined, undefined, params.humans))
    })

    let restartButton = p.createButton('Start')
    restartButton.parent(gameContainer)
    restartButton.mousePressed(startGame)
  }

  p.mousePressed = () => {
    if (params.mode === gameMode.ATTRACT || params.mode === gameMode.GAME_OVER) {
      startGame()
    }
  }

  function handleKeyInput () {
    // we need to debounce or something
    if (p.kb.presses('p') || p.kb.presses(' ')) {
      if (params.mode === gameMode.PLAYING) pauseGame()
      else if (params.mode === gameMode.PAUSED) unpauseGame()
    } else if (p.kb.presses('h')) {
      if (params.mode === gameMode.HELP) {
        setMode(params.previousMode)
      } else {
        params.previousMode = params.mode
        setMode(gameMode.HELP)
      }
    } else if (import.meta.env.DEV && p.kb.presses('l')) {
      params.debugSight = !params.debugSight
    } else if (params.mode === gameMode.GAME_OVER && p.kb.presses('enter')) {
      startGame()
    }
  }

  // Idle on the game-over screen long enough and the title/demo comes back.
  // Clear the board first: q5play draws every live sprite after p.draw(),
  // so leftover entities would render on top of the title screen.
  const ATTRACT_AFTER_GAME_OVER_MS = 15000

  const returnToAttract = () => {
    [params.humans, params.zombies, params.doctors, params.soldiers]
      .forEach(group => group.deleteAll())
    params.humanList = []
    params.zombieList = []
    params.soldierList = []
    params.doctorList = []
    if (params.player.sprite) params.player.sprite.delete()
    params.player = {}
    if (sound.thing) sound.thing.stop()
    demo = null
    setMode(gameMode.ATTRACT)
  }

  // Pause shows a snapshot of the last game frame under its text instead of
  // live sprites (q5play would draw those on top of the text). The canvas is
  // already cleared when p.draw() starts and sprites are drawn after it, so
  // the only point a full frame exists is q5's postdraw hook (registered in
  // setup, after q5play's own). Request the pause here; the hook captures
  // the finished frame and switches mode.
  const pauseGame = () => {
    params.pauseRequested = true
  }

  const finishPause = () => {
    if (!params.pauseRequested) return
    params.pauseRequested = false
    if (params.mode !== gameMode.PLAYING) return
    params.pauseSnapshot = p.get()
    setMode(gameMode.PAUSED)
  }

  const unpauseGame = () => setMode(gameMode.PLAYING)

  // TODO: move every entity to an image sprite sheet, like the player already
  // is - would let icons share one draw path instead of the icon/image split
  // below.
  // Icon kinds: `icon` = emoji text, `image` = loaded image, `soldier` =
  // drawn to match the in-game soldier sprite (olive circle, yellow star).
  const helpCast = [
    { icon: '😃', name: 'Human', text: 'tasty! Bite them all to clear the round' },
    { icon: '🤢', name: 'Zombie', text: 'your babies! They hunt humans on their own' },
    { soldier: true, name: 'Soldier', text: 'beware! Touch one and you lose a life' },
    { icon: '⛑', name: 'Doctor', text: 'heals zombies back into humans, then rests' },
    { icon: '🪦', name: 'Tombstone', text: 'a zombie the soldiers got' },
    { image: () => images.player.normal, name: 'You', text: '3 lives. Bite humans, dodge soldiers' },
    { image: () => images.player.invuln, name: 'Hit!', text: 'invulnerable for 2 seconds' }
  ]

  const helpRules = [
    'Clear every human to finish the round',
    'Every 2nd round: +1 soldier, +2 humans',
    'Zombies you make keep converting humans for you',
    "Soldiers can't see through a crowd - hide behind anyone"
  ]

  const helpKeys = [
    'Arrows: move    P / Space: pause    H: help',
    'Enter or click: play again after game over'
  ]

  const helpHeading = (label, y) => {
    p.textAlign(p.LEFT, p.CENTER)
    p.textFont(displayFont)
    p.textSize(16)
    p.fill(230, 200, 60)
    p.text(label, 40, y)
  }

  const helpIcon = (row, x, y) => {
    if (row.image) {
      p.imageMode(p.CENTER)
      p.image(row.image(), x, y, 24, 24)
    } else if (row.soldier) {
      p.fill('olive')
      p.circle(x, y, 22)
      p.fill('yellow')
      p.textAlign(p.CENTER, p.CENTER)
      p.textFont(emojiFont)
      p.textSize(16)
      p.text('✭', x, y + 1)
    } else {
      p.textAlign(p.CENTER, p.CENTER)
      p.textFont(emojiFont)
      p.textSize(22)
      p.text(row.icon, x, y)
    }
  }

  const displayHelp = () => {
    p.clear()
    p.background(0)

    p.textAlign(p.CENTER, p.CENTER)
    p.textFont(displayFont)
    p.textSize(32)
    p.fill(120, 220, 60)
    p.text('How to Play', p.width / 2, 45)

    let y = 95
    helpHeading('The Cast', y)
    y += 28
    for (const row of helpCast) {
      p.fill(255)
      helpIcon(row, 60, y)
      p.textAlign(p.LEFT, p.CENTER)
      p.textFont(displayFont)
      p.textSize(14)
      p.fill(120, 220, 60)
      p.text(row.name, 85, y)
      p.fill(255)
      p.text(row.text, 185, y)
      y += 28
    }

    y += 20
    helpHeading('Rules', y)
    p.textSize(14)
    p.fill(255)
    for (const line of helpRules) {
      y += 22
      p.text('- ' + line, 50, y)
    }

    y += 42
    helpHeading('Keys', y)
    p.textSize(14)
    p.fill(255)
    for (const line of helpKeys) {
      y += 22
      p.text(line, 50, y)
    }

    p.textSize(14)
    p.fill(150)
    p.textAlign(p.CENTER, p.BOTTOM)
    p.text('Press H to return', p.width / 2, p.height - 15)
    p.textAlign(p.RIGHT, p.BOTTOM)
    p.textSize(12)
    p.text(`v${__APP_VERSION__}`, p.width - 10, p.height - 10)

    p.textFont(emojiFont)
  }

  p.draw = () => {
    handleKeyInput()
    // TODO: break out into functions or files

    if (params.mode === gameMode.ROUND_OVER) {
      p.background(220)
      displayScore()
      p.background(0, 50)
      p.fill(255)
      p.textSize(32)
      p.textAlign(p.CENTER)
      p.textFont(displayFont)
      p.text('Round Complete!', p.width / 2, p.height / 2)
      p.textFont(emojiFont)
      return
    }

    if (params.mode === gameMode.ATTRACT) {
      displayTitleScreen(p, images.player.normal)
      return
    }
    if (params.mode === gameMode.PAUSED) {
      // frozen frame captured by pauseGame(), score included
      p.push()
      p.imageMode(p.CORNER) // help screen leaves imageMode at CENTER
      p.image(params.pauseSnapshot, 0, 0, p.width, p.height)
      p.pop()
      p.background(0, 50)
      p.fill(255)
      p.textSize(32)
      p.textAlign(p.CENTER)
      p.textFont(displayFont)
      p.text('Paused', p.width / 2, p.height / 2)
      p.text(`Press 'p' or 'space' to continue`, p.width / 2, p.height / 2 + 50)
      p.textFont(emojiFont)
      return
    }
    if (params.mode === gameMode.GAME_OVER) {
      p.background(220)
      displayScore()
      p.background(0, 50)
      p.fill(255)
      p.textSize(32)
      p.textAlign(p.CENTER)
      p.textFont(displayFont)
      p.text('Game Over', p.width / 2, p.height / 2)
      p.textSize(20)
      p.text('Click or press Enter to play again', p.width / 2, p.height / 2 + 50)
      p.textFont(emojiFont)
      if (p.millis() - params.gameOverAt > ATTRACT_AFTER_GAME_OVER_MS) returnToAttract()
      return
    }
    if (params.mode === gameMode.HELP) {
      displayHelp()
      return
    }
    if (params.mode !== gameMode.PLAYING) {
      return
    }
    playloop()
  }
})

// Attract-mode demo: a standalone emoji animation of the player chasing and
// converting humans. Deliberately not built from the real entity classes -
// those create q5play sprites in the game groups, which would fire the
// gameplay overlap callbacks and need cleanup on startGame().
let demo = null

function resetDemo (ctx) {
  demo = {
    player: { x: ctx.width / 2, y: ctx.height / 2 },
    people: Array.from({ length: 8 }, () => ({
      x: ctx.random(ctx.width),
      y: ctx.random(ctx.height),
      seed: ctx.random(1000),
      zombie: false
    })),
    clearedAt: null
  }
}

function stepToward (from, to, speed, ctx) {
  const angle = ctx.atan2(to.y - from.y, to.x - from.x)
  from.x += ctx.cos(angle) * speed
  from.y += ctx.sin(angle) * speed
}

function nearest (from, list, ctx) {
  let best = null
  let bestDist = Infinity
  for (const item of list) {
    const d = ctx.dist(from.x, from.y, item.x, item.y)
    if (d < bestDist) {
      best = item
      bestDist = d
    }
  }
  return best
}

function drawAttractDemo (ctx, playerImg) {
  if (!demo) resetDemo(ctx)
  const t = ctx.frameCount * 0.01
  const humans = demo.people.filter(person => !person.zombie)
  const hunters = [demo.player, ...demo.people.filter(person => person.zombie)]

  for (const person of demo.people) {
    if (person.zombie) {
      const target = nearest(person, humans, ctx)
      if (target) stepToward(person, target, 1.2, ctx)
    } else {
      person.x += ctx.map(ctx.noise(person.seed, t), 0, 1, -1.5, 1.5)
      person.y += ctx.map(ctx.noise(person.seed + 500, t), 0, 1, -1.5, 1.5)
      if (ctx.dist(person.x, person.y, demo.player.x, demo.player.y) < 80) {
        stepToward(person, demo.player, -1, ctx)
      }
      if (hunters.some(h => ctx.dist(person.x, person.y, h.x, h.y) < 14)) {
        person.zombie = true
      }
    }
    person.x = (person.x + ctx.width) % ctx.width
    person.y = (person.y + ctx.height) % ctx.height
  }

  const target = nearest(demo.player, humans, ctx)
  if (target) stepToward(demo.player, target, 2.2, ctx)

  ctx.textAlign(ctx.CENTER, ctx.CENTER)
  ctx.textFont(emojiFont)
  ctx.textSize(22)
  for (const person of demo.people) {
    ctx.text(person.zombie ? '🤢' : '😃', person.x, person.y)
  }
  ctx.imageMode(ctx.CENTER)
  ctx.image(playerImg, demo.player.x, demo.player.y, 24, 24)

  // dim the demo so the title text stays readable
  ctx.fill(0, 150)
  ctx.rect(0, 0, ctx.width, ctx.height)

  if (humans.length === 0) {
    demo.clearedAt ??= ctx.millis()
    if (ctx.millis() - demo.clearedAt > 1500) resetDemo(ctx)
  }
}

function displayTitleScreen(ctx, playerImg) {
  ctx.background(0)
  drawAttractDemo(ctx, playerImg)
  ctx.textAlign(ctx.CENTER, ctx.BASELINE)
  ctx.textFont(displayFont)
  ctx.textSize(40)
  ctx.textStyle(ctx.BOLD)

  ctx.fill(ctx.random(255), ctx.random(255), ctx.random(255))
  ctx.text('Nova Zombie Simulator', ctx.width / 2, ctx.height / 2 - 100)

  ctx.textStyle(ctx.NORMAL)
  ctx.fill(255)
  ctx.textSize(32)
  ctx.text('Click to Start', ctx.width / 2, ctx.height / 2 + 50)

  ctx.textSize(18)
  ctx.text('by Michael and Anthony Paulukonis', ctx.width / 2, ctx.height / 2 + 200)

  ctx.textFont(displayFont)
  ctx.textSize(12)
  ctx.textAlign(ctx.RIGHT, ctx.BOTTOM)
  ctx.fill(150)
  ctx.text(`v${__APP_VERSION__}`, ctx.width - 10, ctx.height - 10)

  ctx.textFont(emojiFont)
}

