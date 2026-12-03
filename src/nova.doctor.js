import Mobile from './nova.mobile.js'

// counted in frames so the rest only ticks during play (sketch runs at p.frameRate(30))
const REST_FRAMES = 90 // 3s

export default class Doctor extends Mobile {
  constructor (ctx, x, y, speed, noiseSpeed, group) {
    super(ctx, x, y, speed, noiseSpeed, group)

    this.sprite.image = '⛑'
    this.waiting = false
    this.waitFrames = 0
  }

  move (zombies) {
    if (this.waiting) {
      if (--this.waitFrames <= 0) this.waiting = false
      // kinematic sprites keep their last velocity; stop so the doctor rests
      this.sprite.vel = { x: 0, y: 0 }
      return
    }

    super.move()

    for (let zombie of zombies.filter(z => !z.killed)) {
      if (this.proximityTo(zombie) < 100) {
        this.steerToward(zombie, 5)
        break
      }
    }
  }

  wait () {
    this.waiting = true
    this.waitFrames = REST_FRAMES
  }
}
