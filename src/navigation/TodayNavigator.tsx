import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useTheme } from '../theme/ThemeContext';
import TodayScreen from '../screens/TodayScreen';
import BadgeDetailScreen from '../screens/BadgeDetailScreen';
import { TodayStackParamList } from './types';

const Stack = createNativeStackNavigator<TodayStackParamList>();

/**
 * Today became a stack when the full badge case moved onto it.
 *
 * The badges used to live under Profile, so `BadgeDetail` lived in the Profile
 * stack and Today deep-linked across tabs to reach it. Now that the whole set
 * is on Today, the detail screen belongs on the same stack — tapping a medal
 * should push, not jump tabs.
 */
export default function TodayNavigator() {
  const c = useTheme();
  return (
    <Stack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: c.bg },
        headerTintColor: c.text,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="TodayHome" component={TodayScreen} options={{ headerShown: false }} />
      <Stack.Screen name="BadgeDetail" component={BadgeDetailScreen} options={{ title: 'Badge' }} />
    </Stack.Navigator>
  );
}
