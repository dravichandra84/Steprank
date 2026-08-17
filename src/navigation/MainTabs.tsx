import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../theme/ThemeContext';
import TodayNavigator from './TodayNavigator';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import SessionScreen from '../screens/SessionScreen';
import ClanNavigator from './ClanNavigator';
import ProfileNavigator from './ProfileNavigator';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, keyof typeof Ionicons.glyphMap> = {
  Today: 'sunny',
  Session: 'play-circle',
  Leaderboard: 'podium',
  Clan: 'people',
  ProfileStack: 'person-circle',
};

export default function MainTabs() {
  // The tab bar is chrome, so it has to follow the palette too — otherwise a
  // light screen sits in a dark frame.
  const c = useTheme();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textFaint,
        tabBarStyle: {
          backgroundColor: c.surface,
          borderTopColor: c.border,
        },
        tabBarIcon: ({ color, size }) => (
          <Ionicons name={ICONS[route.name]} size={size} color={color} />
        ),
      })}
    >
      {/* A stack, so a badge medal can push its detail screen. */}
      <Tab.Screen name="Today" component={TodayNavigator} options={{ title: 'Today' }} />
      <Tab.Screen name="Session" component={SessionScreen} />
      {/* Leaderboard sits dead centre — it's the showcase of the app. */}
      <Tab.Screen name="Leaderboard" component={LeaderboardScreen} />
      {/* A stack, not a bare screen — shared event links need a route to open. */}
      <Tab.Screen name="Clan" component={ClanNavigator} options={{ title: 'Clan' }} />
      <Tab.Screen name="ProfileStack" component={ProfileNavigator} options={{ title: 'Profile' }} />
    </Tab.Navigator>
  );
}
