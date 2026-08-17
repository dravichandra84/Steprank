import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppState } from 'react-native';
import { Palette, PaletteName, PALETTES, paletteNameForHour } from './palettes';

/**
 * Time-of-day theming.
 *
 * The palette follows the clock (see palettes.ts for the bands and why). It
 * re-evaluates on a timer and again whenever the app returns to the
 * foreground, because the common case is someone opening the app at 7am and
 * again at 10pm rather than watching it cross 17:00 with the screen on.
 *
 * `override` exists so Settings can pin a palette. Auto is the default —
 * asking a new user to pick a theme before they have seen the app is a choice
 * with no information behind it.
 *
 * ── HOW SCREENS CONSUME THIS ──────────────────────────────────────────────
 * `StyleSheet.create` runs once at import, so it cannot hold colours that
 * change. Converted screens therefore export a `makeStyles(c: Palette)`
 * factory and memoise it:
 *
 *     const c = useTheme();
 *     const styles = useMemo(() => makeStyles(c), [c]);
 *
 * Layout, spacing and typography stay in the static StyleSheet where they
 * belong — only colour moves. Screens not yet converted keep importing the
 * static `colors` export and simply stay on the night palette, so the app is
 * never in a broken half-state during the migration.
 * ──────────────────────────────────────────────────────────────────────────
 */

interface ThemeValue {
  palette: Palette;
  /** null = follow the clock. */
  override: PaletteName | null;
  setOverride: (name: PaletteName | null) => void;
}

const ThemeContext = createContext<ThemeValue | undefined>(undefined);

/** Re-check the clock every five minutes — cheap, and band edges are hourly. */
const TICK_MS = 5 * 60 * 1000;

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [name, setName] = useState<PaletteName>(() => paletteNameForHour(new Date().getHours()));
  const [override, setOverride] = useState<PaletteName | null>(null);

  useEffect(() => {
    const sync = () => setName(paletteNameForHour(new Date().getHours()));

    const timer = setInterval(sync, TICK_MS);
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') sync();
    });

    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);

  const value = useMemo<ThemeValue>(
    () => ({
      palette: PALETTES[override ?? name],
      override,
      setOverride,
    }),
    [name, override]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

/** The active palette. This is what screens use in place of the old `colors`. */
export function useTheme(): Palette {
  const ctx = useContext(ThemeContext);
  // Falling back to night rather than throwing keeps unconverted screens and
  // any component rendered outside the provider working during the migration.
  return ctx?.palette ?? PALETTES.night;
}

/** Full control, for the Settings toggle. */
export function useThemeControl(): ThemeValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useThemeControl must be used within ThemeProvider');
  return ctx;
}
