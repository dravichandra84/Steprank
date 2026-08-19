import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Today: NavigatorScreenParams<TodayStackParamList>;
  Session: undefined;
  Leaderboard: undefined;
  Clan: NavigatorScreenParams<ClanStackParamList>;
  ProfileStack: NavigatorScreenParams<ProfileStackParamList>;
};

/**
 * Today became a stack when the full badge case moved onto it from Profile.
 * BadgeDetail moved with it: tapping a medal should push on the same stack,
 * not jump to another tab.
 */
export type TodayStackParamList = {
  TodayHome: undefined;
  BadgeDetail: { badgeId: string };
};

/**
 * Clan became a stack when events got shareable links.
 *
 * A shared `steprank://event/<id>` has to land somewhere, and a bare tab screen
 * has no route to land on. The tab still opens on `ClanHome`, so nothing about
 * the everyday path changed.
 */
export type ClanStackParamList = {
  ClanHome: undefined;
  EventDetail: { eventId: string };
  Friends: undefined;
  /** Find a clan to ask to join, or a person to connect with. */
  ClanSearch: undefined;
};

/**
 * Profile is now identity, progress and rewards — nothing else.
 *
 * Badges left for the Today stack and Friends left for the Clan stack. Both
 * moved to where the user actually acts on them: badges next to the day that
 * earns them, people next to the group they belong to. The friends layer is
 * still unranked and still carries no score — sitting in the Clan tab does not
 * make it a second leaderboard, and nothing about its data changed.
 */
export type ProfileStackParamList = {
  ProfileHome: undefined;
  Settings: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
};
