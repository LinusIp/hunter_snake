/**
 * The Tripo pictures that have arrived. Only listed files are ever requested, so nothing 404s; every entry still
 * has a drawn fallback (icons.tsx, common.tsx, styles.css) that is used if the file fails to load.
 * `scripts/ui-art.py` cuts out, sizes and saves the pictures into public/ui/ and rewrites art-files.json.
 * See docs/ui-assets.md for the list and the prompts.
 */
import type { IconName } from './icons.tsx';
import files from './art-files.json';

const BASE = import.meta.env.BASE_URL + 'ui/';
const have = new Set<string>(files as string[]);
const url = (name: string) => (have.has(name) ? BASE + name + '.webp' : undefined);

const ICONS: IconName[] = [
  'coin', 'star', 'star-empty', 'heart', 'heart-empty', 'egg', 'gem', 'key', 'lock', 'gift', 'trophy', 'crown', 'skull', 'medal', 'chest', 'bolt', 'shield', 'magnet', 'snail', 'flame', 'clock', 'bag', 'shard', 'calendar', 'wing', 'target',
];
// some icons come from a file named after what it is rather than the icon
const FILE_FOR: Partial<Record<IconName, string>> = { bolt: 'power-speed', shield: 'power-shield', magnet: 'power-magnet', snail: 'power-slow', flame: 'power-rage', chest: 'chest-daily', bag: 'icon-shop', shard: 'icon-egg-shard' };

export const ART = {
  icons: Object.fromEntries(ICONS.map((n) => [n, url(FILE_FOR[n] ?? 'icon-' + n)]).filter(([, u]) => u)) as Partial<Record<IconName, string>>,
  worlds: Object.fromEntries(Array.from({ length: 11 }, (_, i) => [i + 1, url('world-' + (i + 1))]).filter(([, u]) => u)) as Partial<Record<number, string>>,
  logo: url('logo'),
  splash: url('splash') ? { landscape: url('splash')!, portrait: url('splash-portrait') ?? url('splash')! } : undefined,
  pedestal: url('shop-pedestal'),
  shopRoom: url('shop-room'),
};
