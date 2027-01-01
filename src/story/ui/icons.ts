import { ChevronsUp, Flame, Megaphone, Shield, Snowflake, type LucideIcon } from 'lucide-react';
import type { AbilityId } from '../data.ts';

/** Icons for the story abilities (Lucide, like the rest of the interface). */
export const ABILITY_ICON: Record<AbilityId, LucideIcon> = { horn: Shield, hiss: Snowflake, hop: ChevronsUp, fire: Flame, roar: Megaphone };
