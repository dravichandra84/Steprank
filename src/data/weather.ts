/**
 * Weather for the Today header.
 *
 * Why weather earns the top slot: the single most useful thing this app can
 * tell someone at 7am is whether to go outside now. In Bengaluru that's a real
 * question for half the year — the monsoon decides the day's activity more
 * than any streak counter does.
 *
 * It's also the honest use of that space. A streak number at the top nags; a
 * "good window until 11am" prompt is information the person can act on.
 *
 * PHASE 1: mock, deterministic by hour so the UI is stable while designing.
 * PHASE 2: a real forecast API keyed by pincode. Deliberately NOT the device
 * GPS — pincode is already known, it's coarser, and it avoids asking for a
 * location permission just to draw a sun icon.
 */

export type WeatherKind = 'clear' | 'cloudy' | 'rain' | 'storm' | 'haze';

export interface Weather {
  kind: WeatherKind;
  icon: string;
  tempC: number;
  /** Short, actionable. Never scolding, never a nudge to go out in a storm. */
  advice: string;
  /** True when conditions genuinely favour being outside. */
  goodToGo: boolean;
  /**
   * Conditions bad enough that the honest advice is "train indoors" rather
   * than "take water" — a storm, or heat past the point where a walk is a
   * reasonable suggestion at all.
   *
   * Separate from `caution` because the two lead to different sentences: a
   * caution modifies what you do outside, `extreme` says do it inside.
   */
  extreme: boolean;
  /**
   * True when `advice` is a CAUTION — heat, rain, a storm — rather than an
   * invitation. The coach reads this to decide how loudly to speak: "take
   * water" should outrank "you're 12 points off a full day", because one of
   * those is about the person's safety and the other is about a number.
   *
   * Splitting caution from invitation is what let the advice line move off the
   * Today header and into the coach without either drowning the other out.
   */
  caution: boolean;
}

const CONDITIONS: Record<WeatherKind, { icon: string; label: string }> = {
  clear: { icon: '☀️', label: 'Clear' },
  cloudy: { icon: '⛅', label: 'Cloudy' },
  rain: { icon: '🌧️', label: 'Rain' },
  storm: { icon: '⛈️', label: 'Storm' },
  haze: { icon: '🌫️', label: 'Haze' },
};

export function weatherLabel(kind: WeatherKind): string {
  return CONDITIONS[kind].label;
}

/**
 * Mock forecast. Keyed off the hour so it changes through the day without
 * flickering between renders.
 */
export function currentWeather(now = new Date()): Weather {
  const h = now.getHours();

  // Widened to WeatherKind so the rain/storm branches below stay live — the
  // mock never returns them today, but the real API will.
  const kind: WeatherKind = (
    h < 7 ? 'haze' : h < 11 ? 'clear' : h < 15 ? 'cloudy' : h < 19 ? 'clear' : 'cloudy'
  ) as WeatherKind;

  const tempC = h < 7 ? 21 : h < 11 ? 24 : h < 15 ? 28 : h < 19 ? 26 : 22;

  const wet = kind === 'rain' || kind === 'storm';
  /** The hot middle of a Bengaluru afternoon. */
  const hot = !wet && h >= 11 && h < 15;

  const advice = wet
    ? 'Indoor session is the better call'
    : h < 11
    ? 'Good window before it warms up'
    : hot
    ? 'Hottest part of the day — take water'
    : h < 19
    ? 'Cooling off. Good time for a walk'
    : 'Cool and calm out there';

  return {
    kind,
    icon: CONDITIONS[kind].icon,
    tempC,
    advice,
    goodToGo: !wet,
    caution: wet || hot,
    extreme: kind === 'storm' || tempC >= 35,
  };
}
