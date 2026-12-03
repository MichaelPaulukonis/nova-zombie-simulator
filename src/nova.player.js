import Mobile from './nova.mobile.js'

// counted in frames so invulnerability only ticks during play (sketch runs at p.frameRate(30))
const INVULN_FRAMES = 60 // 2s

export default class Player extends Mobile {
  constructor (ctx, x, y, livesMax, imgs, group) {
    super(ctx, x, y, null, null, group)
    this.livesMax = livesMax
    this.reset()
    this.x = x || this.x
    this.y = y || this.y
    this.invulnerable = false

    this.sprites = {
      normal: imgs.normal,
      invulnerable: imgs.invuln
    }

    this.setSprite(this.sprites.normal)
  }

  setSprite (img) {
    this.sprite.image = img
    this.sprite.image.scale = 20 / img.defaultWidth
  }

  reset () {
    this.x = this.ctx.width / 2
    this.y = this.ctx.height / 2
    this.sprite.x = this.x
    this.sprite.y = this.y
    this.lives = this.livesMax
    this.invulnerable = false
    this.invulnFrames = 0
  }

  move () {
    if (this.invulnerable && --this.invulnFrames <= 0) {
      this.setSprite(this.sprites.normal)
      this.invulnerable = false
    }

    let dx = 0
    let dy = 0
    if (this.ctx.kb.pressing('left')) dx -= 5
    if (this.ctx.kb.pressing('right')) dx += 5
    if (this.ctx.kb.pressing('up')) dy -= 5
    if (this.ctx.kb.pressing('down')) dy += 5

    this.sprite.vel = { x: dx, y: dy }
  }

  killed () {
    this.lives--
    this.invulnerable = true
    this.invulnFrames = INVULN_FRAMES
    this.setSprite(this.sprites.invulnerable)
  }
}
