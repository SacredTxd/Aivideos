// The flossing station as numbers. Three back teeth stand in a row. A tooth has five surfaces that can be cleaned: the
// outer one (cheek side), the inner one (tongue side), the top, and two that face its neighbours. A brush gets at three of
// them. The model says that a brush cleans all that it touches: in life it misses some of that too.
//
// The gum: plaque that stays between the teeth inflames the gum there, and it recovers once the plaque is taken away.
// A step of the calendar is a week here. Gingivitis takes some days to a few weeks to appear and about as long to go.

export const FACES = ['outer', 'top', 'inner', 'left', 'right'] as const;
export type Face = (typeof FACES)[number];
export const BRUSHED: readonly Face[] = ['outer', 'top', 'inner'];
/** the two gaps between the three teeth */
export type Gap = 0 | 1;

export class FlossModel {
  /** the surfaces that the brush has cleaned, for all three teeth at once */
  brushed = 0;
  flossed: [boolean, boolean] = [false, false];
  week = 0;
  /** how inflamed the gum is in each gap, 0 to 1 */
  gum: [number, number] = [0, 0];
  private aim: [number, number] = [0, 0];
  /** the gum was seen to suffer while the gaps were dirty, and to recover */
  suffered = false;
  bled = false;
  nudge = '';

  /** is a surface of the middle tooth clean? */
  clean(face: Face): boolean {
    if (face === 'left') return this.flossed[0];
    if (face === 'right') return this.flossed[1];
    return BRUSHED.indexOf(face) < this.brushed;
  }
  get cleanFaces(): number {
    return FACES.filter((f) => this.clean(f)).length;
  }
  /** per cent of the five surfaces of the middle tooth */
  get percent(): number {
    return (this.cleanFaces / FACES.length) * 100;
  }
  get canBrush(): boolean {
    return this.brushed < BRUSHED.length;
  }
  brush(): Face | null {
    if (!this.canBrush) return null;
    this.nudge = '';
    this.brushed += 1;
    return BRUSHED[this.brushed - 1];
  }
  canFloss(gap: Gap): boolean {
    return this.brushed === BRUSHED.length && this.suffered && !this.flossed[gap];
  }
  floss(gap: Gap): boolean {
    if (!this.canFloss(gap)) return false;
    this.flossed[gap] = true;
    // an inflamed gum bleeds a little when the floss goes in
    this.bled = this.gum[gap] > 0.5;
    return true;
  }
  get settling(): boolean {
    return this.gum.some((g, i) => Math.abs(g - this.aim[i]) > 0.01);
  }
  get canWait(): boolean {
    if (this.settling || this.brushed < BRUSHED.length) return false;
    return !this.suffered || (this.flossed[0] && this.flossed[1] && !this.solved);
  }
  /** a week of brushing twice a day, and flossing where it has been begun */
  wait(): boolean {
    if (!this.canWait) return false;
    this.week += 1;
    this.aim = [this.flossed[0] ? 0 : 1, this.flossed[1] ? 0 : 1];
    return true;
  }
  update(dt: number): void {
    this.gum = this.gum.map((g, i) => g + Math.min(dt * 0.8, Math.max(-dt * 0.8, this.aim[i] - g))) as [number, number];
    if (!this.suffered && this.gum[0] > 0.98 && this.gum[1] > 0.98) this.suffered = true;
  }
  get solved(): boolean {
    return this.suffered && this.flossed[0] && this.flossed[1] && this.week >= 2 && this.gum[0] < 0.02 && this.gum[1] < 0.02;
  }
}
