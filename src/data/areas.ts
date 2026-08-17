import { Zone } from '../types';

/**
 * The pilot areas, and the zone each one competes in.
 *
 * ── WHY THIS FILE EXISTS ──────────────────────────────────────────────────
 * Onboarding and Settings both let you pick an area, and they used to keep
 * separate copies of this list. The two copies drifted, and the drift was a
 * real bug rather than untidiness:
 *
 *   - Settings' copy carried no `zone`, so changing your area there updated
 *     the label but left `profile.zone` pointing at the old zone. The
 *     leaderboard reads `profile.zone`, so you kept competing in the area you
 *     had left, while Settings insisted you had moved.
 *   - Settings' copy listed only four of the six areas, so Yelahanka and
 *     Rajajinagar were reachable at signup and unreachable forever after.
 *
 * One list, imported by both screens. Adding an area here adds it everywhere,
 * and the `zone` can never go missing because the type requires it.
 * ──────────────────────────────────────────────────────────────────────────
 */
export interface AreaOption {
  pincode: string;
  areaName: string;
  zone: Zone;
}

export const AREA_OPTIONS: AreaOption[] = [
  { pincode: '560034', areaName: 'Koramangala, Bengaluru', zone: 'south' },
  { pincode: '560038', areaName: 'Indiranagar, Bengaluru', zone: 'east' },
  { pincode: '560001', areaName: 'MG Road, Bengaluru', zone: 'east' },
  { pincode: '560103', areaName: 'Bellandur, Bengaluru', zone: 'south' },
  { pincode: '560064', areaName: 'Yelahanka, Bengaluru', zone: 'north' },
  { pincode: '560010', areaName: 'Rajajinagar, Bengaluru', zone: 'west' },
];

/** Everything a profile needs to record an area move. Never returns a partial. */
export function areaByPincode(pincode: string): AreaOption | undefined {
  return AREA_OPTIONS.find((a) => a.pincode === pincode);
}
