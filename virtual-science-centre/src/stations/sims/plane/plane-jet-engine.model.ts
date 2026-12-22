// The jet in level flight: thrust forwards, drag backwards, and the speed that follows from the resultant
// force. Pure numbers, no 3D, so the unit tests can check every figure.
//
//   thrust     the force of the air on the engine, forwards. The engine pushes the air backwards with a force
//              of the same size (Newton's third law).
//   drag       = dragFactor × speed², backwards: 0.64 × 250² = 40 000 N at 250 m/s.
//   resultant  = thrust - drag, forwards when positive.
//   acceleration = resultant ÷ mass (F = ma), with a mass of 60 000 kg.
// With a steady thrust the speed settles where drag = thrust: speed = sqrt(thrust ÷ dragFactor).
import { JET as J } from '../../data/plane/plane-jet-engine';

/** Drag on the jet at a speed in m/s, in newtons. It acts backwards. */
export const drag = (speed: number): number => J.dragFactor * speed * speed;

/** Acceleration of the jet, in m/s², for a thrust in newtons at a speed in m/s. Positive is speeding up. */
export const acceleration = (thrust: number, speed: number): number => (thrust - drag(speed)) / J.mass;

/** The steady speed for a thrust in newtons, where drag has grown to equal thrust, in m/s. */
export const steadySpeed = (thrust: number): number => Math.sqrt(Math.max(0, thrust) / J.dragFactor);

export class JetModel {
  /** thrust, in whole kilonewtons */
  thrustKN: number = J.startThrust;
  /** speed, in metres per second */
  speed: number = J.startSpeed;
  /** seconds of flight since the station began */
  time = 0;
  /** seconds of flight the jet has now held the cruise */
  held = 0;
  /** true once the student has unbalanced the forces: the jet has sped up or slowed down by 10 m/s */
  seenChange = false;
  solved = false;

  /** thrust in newtons: the force of the air on the engine, forwards */
  get thrust(): number {
    return this.thrustKN * 1000;
  }

  /** the force of the engine on the air, in newtons: the same size as the thrust, backwards */
  get onAir(): number {
    return this.thrust;
  }

  get drag(): number {
    return drag(this.speed);
  }

  /** resultant force on the jet in newtons, forwards when positive */
  get resultant(): number {
    return this.thrust - this.drag;
  }

  get acceleration(): number {
    return this.resultant / J.mass;
  }

  /** true while the forces are balanced closely enough for the speed to be called steady */
  get steady(): boolean {
    return Math.abs(this.resultant) <= J.forceTolerance;
  }

  setThrust(kN: number): void {
    this.thrustKN = Math.min(J.maxThrust, Math.max(0, Math.round(kN)));
  }

  /** dt: seconds at the exhibit. The flight runs `clock` times faster. */
  step(dt: number): void {
    const flight = dt * J.clock;
    const n = Math.max(1, Math.ceil(flight / 0.5));
    const h = flight / n;
    for (let i = 0; i < n; i++) {
      // midpoint rule: the drag changes with the speed during the step
      const mid = this.speed + acceleration(this.thrust, this.speed) * h * 0.5;
      this.speed = Math.max(0, this.speed + acceleration(this.thrust, Math.max(0, mid)) * h);
    }
    this.time += flight;
    if (Math.abs(this.speed - J.startSpeed) >= 10) this.seenChange = true;
    const cruising = Math.abs(this.speed - J.cruise) <= J.speedTolerance && this.steady;
    this.held = cruising ? this.held + flight : 0;
    if (this.seenChange && this.held >= J.hold) this.solved = true;
  }
}
