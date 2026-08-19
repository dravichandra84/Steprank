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
 * factory and pass it to `makeUseStyles` once, at module scope:
 *
 *      *
 * That helper replaced 27 hand-written copies of the same four-line hook —
 * identical in every file, and therefore 27 chances to memoise on the wrong
 * dependency or forget to memoise at all.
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

/**
 * Build the `useStyles` hook for a screen from its `makeStyles` factory.
 *
 * Every themed file had its own copy of this:
 *
 *     function useStyles() {
 *       const c = useTheme();
 *       return useMemo(() => makeStyles(c), [c]);
 *     }
 *
 * Twenty-seven identical copies, each an independent opportunity to memoise on
 * the wrong dependency, or to skip the memo and rebuild a StyleSheet on every
 * render. One definition means the memoisation is correct everywhere or
 * nowhere, which is the only honest state for a rule this mechanical.
 *
 * The cache is keyed by palette OBJECT, not by name: `PALETTES` holds three
 * frozen singletons, so three entries is the whole of it, and a palette edit
 * during Fast Refresh produces a new object and therefore a new entry rather
 * than a stale hit.
 */
export function makeUseStyles<T>(factory: (c: Palette) => T): () => T {
  const cache = new WeakMap<Palette, T>();
  return function useStyles(): T {
    const c = useTheme();
    return useMemo(() => {
      const hit = cache.get(c);
      if (hit) return hit;
      const built = factory(c);
      cache.set(c, built);
      return built;
    }, [c]);
  };
}
