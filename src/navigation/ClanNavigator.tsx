import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeContext';
import ClanScreen from '../screens/ClanScreen';
import EventDetailScreen from '../screens/EventDetailScreen';
import FriendsScreen from '../screens/FriendsScreen';
import ClanSearchScreen from '../screens/ClanSearchScreen';
import { ClanStackParamList } from './types';

const Stack = createNativeStackNavigator<ClanStackParamList>();

/**
 * Mirrors ProfileNavigator. It exists so a shared event link has a screen to
 * open — see `eventLinkFor` in data/community.ts and the `linking` config in
 * RootNavigator.
 */
export default function ClanNavigator() {
  const c = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: c.bg },
        headerTintColor: c.text,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="ClanHome" component={ClanScreen} options={{ headerShown: false }} />
      <Stack.Screen name="EventDetail" component={EventDetailScreen} options={{ title: 'Event' }} />
      <Stack.Screen name="Friends" component={FriendsScreen} options={{ headerShown: false }} />
      <Stack.Screen name="ClanSearch" component={ClanSearchScreen} options={{ title: 'Search' }} />
    </Stack.Navigator>
  );
}
