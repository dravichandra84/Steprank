
import { StyleSheet, Text, View } from 'react-native';
import { radii, typography } from '../theme/theme';
import { Palette } from '../theme/palettes';
import { makeUseStyles, useTheme } from '../theme/ThemeContext';
import { GeoPoint } from '../types';

/**
 * Lightweight route sketch drawn with plain Views — no react-native-maps, so
 * this still runs in Expo Go. Phase 2 swaps this for a real map tile view,
 * which requires a development build.
 *
 * Each segment is a thin rectangle positioned at the midpoint of two projected
 * points and rotated to match their bearing, avoiding any transformOrigin use.
 */

export function RoutePreview({
  route,
  width,
  height = 120,
  color: colorProp,
}: {
  route: GeoPoint[];
  width: number;
  height?: number;
  color?: string;
}) {
  const c = useTheme();
  const styles = useStyles();
  const color = colorProp ?? c.primary;
  if (!route || route.length < 2) return null;

  const pad = 10;
  const lats = route.map((p) => p.lat);
  const lngs = route.map((p) => p.lng);
  const minLat = Math.min(...lats);
  const maxLat = Math.max(...lats);
  const minLng = Math.min(...lngs);
  const maxLng = Math.max(...lngs);

  const spanLat = Math.max(maxLat - minLat, 1e-6);
  const spanLng = Math.max(maxLng - minLng, 1e-6);

  // Preserve aspect ratio so a straight out-and-back doesn't stretch to fill.
  const scale = Math.min((width - pad * 2) / spanLng, (height - pad * 2) / spanLat);
  const offsetX = (width - spanLng * scale) / 2;
  const offsetY = (height - spanLat * scale) / 2;

  const project = (p: GeoPoint) => ({
    x: offsetX + (p.lng - minLng) * scale,
    // Latitude increases northward; screen y increases downward.
    y: offsetY + (maxLat - p.lat) * scale,
  });

  const pts = route.map(project);
  const segments = [];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const b = pts[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy);
    if (len < 0.5) continue;
    const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
    segments.push(
      <View
        key={i}
        style={{
          position: 'absolute',
          left: (a.x + b.x) / 2 - len / 2,
          top: (a.y + b.y) / 2 - 1.5,
          width: len,
          height: 3,
          borderRadius: 2,
          backgroundColor: color,
          transform: [{ rotate: `${angle}deg` }],
        }}
      />
    );
  }

  const startPt = pts[0];
  const endPt = pts[pts.length - 1];

  return (
    <View style={[styles.wrap, { width, height }]}>
      {segments}
      <View style={[styles.marker, { left: startPt.x - 4, top: startPt.y - 4, backgroundColor: c.text }]} />
      <View style={[styles.marker, { left: endPt.x - 5, top: endPt.y - 5, width: 10, height: 10, backgroundColor: color }]} />
    </View>
  );
}

/** Shown when a session has no GPS trace — indoor, tunnel, or permission denied. */
export function NoRoutePlaceholder({ width, height = 120 }: { width: number; height?: number }) {
  const styles = useStyles();
  return (
    <View style={[styles.wrap, styles.placeholder, { width, height }]}>
      <Text style={styles.placeholderIcon}>🏠</Text>
      <Text style={styles.placeholderText}>No GPS — indoor session</Text>
    </View>
  );
}

const makeStyles = (colors: Palette) =>
  StyleSheet.create({
  wrap: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  marker: { position: 'absolute', width: 8, height: 8, borderRadius: 5 },
  placeholder: { alignItems: 'center', justifyContent: 'center', gap: 4 },
  placeholderIcon: { fontSize: 20 },
  placeholderText: { ...typography.caption, color: colors.textFaint },
});

// Bound after `makeStyles` so there is no temporal-dead-zone on the const
// below; components only call this at render time, long after module init.
const useStyles = makeUseStyles(makeStyles);
