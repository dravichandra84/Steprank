import { NavigatorScreenParams } from '@react-navigation/native';

export type MainTabParamList = {
  Today: undefined;
  Session: undefined;
  Leaderboard: undefined;
  Clan: NavigatorScreenParams<ClanStackParamList>;
  ProfileStack: NavigatorScreenParams<ProfileStackParamList>;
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
};

/**
 * Badges moved under Profile when the Feed tab was added — five tabs is the
 * practical ceiling before the bar gets cramped.
 *
 * Friends lives here rather than in the tab bar for the same reason, and
 * deliberately NOT under Clan: keeping the unranked social layer visually
 * separate from the ranked geographic one is what stops people reading it as a
 * second leaderboard.
 */
export type ProfileStackParamList = {
  ProfileHome: undefined;
  Settings: undefined;
  BadgesList: undefined;
  BadgeDetail: { badgeId: string };
  Friends: undefined;
};

export type RootStackParamList = {
  Onboarding: undefined;
  Main: NavigatorScreenParams<MainTabParamList>;
};
