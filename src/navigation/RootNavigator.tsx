import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  LinkingOptions,
} from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import * as Linking from 'expo-linking';
import { useTheme } from '../theme/ThemeContext';
import { useApp } from '../context/AppContext';
import OnboardingScreen from '../screens/OnboardingScreen';
import MainTabs from './MainTabs';
import { RootStackParamList } from './types';

const Stack = createNativeStackNavigator<RootStackParamList>();

/**
 * Inbound deep links.
 *
 * `steprank://` is declared in app.json and has always been generated —
 * `joinLinkFor()` has produced links since clans were added — but nothing ever
 * handled one arriving, so following a shared link opened the app to whatever
 * screen it was last on and did nothing. This is the missing half.
 *
 * ── WHY TWO PREFIXES ──────────────────────────────────────────────────────
 * `steprank://` is what a real build uses, and what `eventLinkFor()` puts in
 * every shared message. But Expo Go does not register custom schemes — it
 * delivers links as `exp://127.0.0.1:8081/--/event/e1` — so with only the
 * custom scheme listed, deep links are silently ignored in development and the
 * feature looks broken while being correct.
 *
 * `Linking.createURL('/')` resolves to whichever is right for the current
 * environment, so both work. Expo's own docs warn the Expo Go form is "neither
 * stable nor predictable" across sessions, which is fine here: it is a
 * development convenience, and production traffic arrives on `steprank://`.
 *
 * `https://steprank.app/…` is deliberately absent: universal links need
 * `ios.associatedDomains` plus an apple-app-site-association file served from a
 * domain that doesn't exist yet, and claiming the prefix here without that just
 * produces links that silently don't work. See `eventWebLinkFor`.
 *
 * A link into `Main` only resolves once onboarding is done — before that the
 * navigator has no `Main` route at all, and React Navigation drops it rather
 * than crashing. That's the right behaviour: someone who follows an event link
 * before they have a profile should be set up first.
 */
const linking: LinkingOptions<RootStackParamList> = {
  prefixes: [Linking.createURL('/'), 'steprank://'],
  config: {
    screens: {
      Main: {
        screens: {
          Clan: {
            screens: {
              // steprank://event/e1
              EventDetail: 'event/:eventId',
            },
          },
        },
      },
    },
  },
};

export default function RootNavigator() {
  const { profile, isLoading } = useApp();
  const c = useTheme();

  // Navigation needs its own theme object, and it has to follow the palette or
  // the frame around every screen stays dark while the screens go light.
  const navTheme = useMemo(() => {
    const base = c.isLight ? DefaultTheme : DarkTheme;
    return {
      ...base,
      colors: {
        ...base.colors,
        background: c.bg,
        card: c.surface,
        border: c.border,
        primary: c.primary,
        text: c.text,
      },
    };
  }, [c]);

  if (isLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={c.primary} />
      </View>
    );
  }

  return (
    <NavigationContainer theme={navTheme} linking={linking}>
      {/* Dark text on the light palette, light text on the dark ones. */}
      <StatusBar style={c.isLight ? 'dark' : 'light'} />
      <Stack.Navigator screenOptions={{ headerShown: false }}>
        {!profile ? (
          <Stack.Screen name="Onboarding" component={OnboardingScreen} />
        ) : (
          <Stack.Screen name="Main" component={MainTabs} />
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
