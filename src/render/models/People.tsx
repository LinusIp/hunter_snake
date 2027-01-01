export type PersonKind = 'knight' | 'farmer' | 'guard' | 'woman' | 'traveller' | 'beret';
export const PEOPLE: PersonKind[] = ['knight', 'farmer', 'guard', 'woman', 'traveller', 'beret'];
export function PersonModel(_: { kind: PersonKind; act?: string; seed?: number }) {
  return null;
}
