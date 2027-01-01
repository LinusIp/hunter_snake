/** The world builder's public surface: styles by theme, the story mood, the scene. */
import type { Theme } from '../../game/themes.ts';
import type { WorldStyle } from './island.ts';
import { basicStyle, STYLES } from './defs.ts';

export { setWorldMood, getWorldMood, useWorldMood, type WorldMood } from './mood.ts';

const cache = new Map<string, WorldStyle>();

export function styleFor(theme: Theme): WorldStyle {
  const s = STYLES[theme.id];
  if (s) return s;
  let b = cache.get(theme.id);
  if (!b) {
    b = basicStyle({ ground: theme.ground, boardA: theme.art.boardA, boardB: theme.art.boardB, trim: theme.art.trim, wall: theme.wall, wallTop: theme.wallTop, tree: theme.treeColor });
    cache.set(theme.id, b);
  }
  return b;
}
