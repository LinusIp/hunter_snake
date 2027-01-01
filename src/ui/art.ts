/**
 * The Tripo pictures that have arrived, by name. Only listed files are ever requested, so nothing 404s;
 * every entry still has a drawn fallback (icons.tsx, styles.css) used if the file fails to load.
 * Files live in public/ui/ (see docs/ui-assets.md for the list and prompts).
 */
import type { IconName } from './icons.tsx';

const BASE = import.meta.env.BASE_URL + 'ui/';
const f = (name: string) => BASE + name + '.webp';

export const ART: {
  icons: Partial<Record<IconName, string>>;
  worlds: Partial<Record<number, string>>;
  splash?: { landscape: string; portrait: string };
  logo?: string;
  pedestal?: string;
} = {
  icons: {},
  worlds: {},
};

// keep `f` in use for when files arrive: e.g. ART.icons.coin = f('icon-coin')
void f;
