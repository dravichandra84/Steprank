import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Platform } from 'react-native';
import { useTheme } from '../theme/ThemeContext';
import { fonts } from '../theme/theme';
import TodayNavigator from './TodayNavigator';
import LeaderboardScreen from '../screens/LeaderboardScreen';
import SessionScreen from '../screens/SessionScreen';
import ClanNavigator from './ClanNavigator';
import ProfileNavigator from './ProfileNavigator';
import { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

const ICONS: Record<keyof MainTabParamList, keyof typeof Ionicons.glyphMap> = {
  Today: 'home',
  Session: 'compass',
  Leaderboard: 'trophy',
  Clan: 'people',
  ProfileStack: 'person',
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
        tabBarLabelStyle: {
          fontFamily: fonts.bold,
          fontSize: 10,
          letterSpacing: 1.2,
          textTransform: 'uppercase',
        },
        tabBarStyle: {
          backgroundColor: c.isLight ? c.surface : 'rgba(22, 27, 46, 0.92)',
          borderTopColor: c.isLight ? c.border : 'rgba(255,255,255,0.08)',
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 88 : 72,
          paddingTop: 8,
        },
        tabBarIcon: ({ color, size, focused }) => (
          <Ionicons
            name={(focused ? ICONS[route.name] : `${ICONS[route.name]}-outline`) as keyof typeof Ionicons.glyphMap}
            size={size}
            color={color}
          />
        ),
      })}
    >
      {/* A stack, so a badge medal can push its detail screen. */}
      <Tab.Screen name="Today" component={TodayNavigator} options={{ title: 'Today' }} />
      <Tab.Screen name="Session" component={SessionScreen} />
      {/* Leaderboard sits dead centre — it's the showcase of the app. */}
      <Tab.Screen name="Leaderboard" component={LeaderboardScreen} options={{ title: 'Rank' }} />
      {/* A stack, not a bare screen — shared event links need a route to open. */}
      <Tab.Screen name="Clan" component={ClanNavigator} options={{ title: 'Clan' }} />
      <Tab.Screen name="ProfileStack" component={ProfileNavigator} options={{ title: 'Self' }} />
    </Tab.Navigator>
  );
}
