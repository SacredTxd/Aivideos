import type { Account } from '../account/types';
import type { Game } from '../app/game';
import type { Input } from '../core/input';
import type { AvatarModule } from '../player/avatarTypes';
import type { ProgressStore } from '../progress/store';

export interface UiDeps {
  game: Game;
  store: ProgressStore;
  /** sign-in, cloud saves and leaderboards; guests need none of it */
  account: Account;
  input: Input;
  /** the layer above the canvas; children take pointer events, the layer itself does not */
  root: HTMLElement;
  avatars: AvatarModule;
  /** go straight into the world without the start screen (tests and screenshots) */
  skipIntro: boolean;
  /** open the teacher page before the start screen (the address a teacher is given) */
  teacherFirst?: boolean;
}
