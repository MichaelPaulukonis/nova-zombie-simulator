import Mobile from './nova.mobile.js'

const SIGHT_RANGE = 200

export default class Soldier extends Mobile {
  constructor (ctx, x, y, speed, noiseSpeed, group) {
    super(ctx, x, y, speed, noiseSpeed, group)

    this.sprite.text = '✭'
    this.sprite.textSize = 20
    this.sprite.textColor = 'yellow'
    this.sprite.color = 'olive'

    // sight lines checked this frame, for the dev debug overlay
    this.sightChecks = []
  }

  // true if no sprite from `blockerGroups` (other than viewer/target) lies on
  // the segment between this soldier and `target`.
  //
  // Uses the limiter to flag a blocker rather than inspecting the returned
  // hits: in q5play 4.3 the 3-arg rayCastAll(start, end, limiter) form leaves
  // maxDistance as the limiter function, so every hit's cast.distance is NaN
  // and the "sorted by distance" result is in arbitrary broad-phase order.
  // Hits can also repeat (overlap sensors are reported too) - harmless here.
  canSee (target, blockerGroups) {
    let blocked = false
    this.ctx.world.rayCastAll(this.sprite, target.sprite, s => {
      if (s === this.sprite || s === target.sprite) return false
      if (blockerGroups.some(g => g.includes(s))) {
        blocked = true
        return true // stop the cast
      }
      return false
    })
    return !blocked
  }

  // Chase the nearest target that is in range and in clear sight: the player
  // (unless invulnerable after a hit - otherwise soldiers pile on top of the
  // respawned player) or a living zombie. Nothing visible = plain wander.
  move (player, zombies, blockerGroups) {
    super.move()

    const candidates = zombies.filter(z => !z.killed)
    if (!player.invulnerable) candidates.push(player)

    const inRange = candidates
      .map(target => ({ target, dist: this.proximityTo(target) }))
      .filter(c => c.dist < SIGHT_RANGE)
      .sort((a, b) => a.dist - b.dist)

    this.sightChecks = []
    for (const { target } of inRange) {
      const visible = this.canSee(target, blockerGroups)
      this.sightChecks.push({ target, visible })
      if (visible) {
        this.steerToward(target, 2)
        break
      }
    }
  }

  // dev-only: range circle, green line to the chased target, red lines to
  // closer candidates that were blocked
  drawSight () {
    const p = this.ctx
    p.push()
    p.noFill()
    p.stroke(0, 0, 0, 40)
    p.circle(this.x, this.y, SIGHT_RANGE * 2)
    for (const { target, visible } of this.sightChecks) {
      if (visible) p.stroke(0, 180, 0)
      else p.stroke(220, 0, 0)
      p.line(this.x, this.y, target.x, target.y)
    }
    p.pop()
  }
}
