import { useMemo } from 'react';
import type { ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../context/ThemeContext';
import { spacing } from '../constants/theme';

export const TAB_BAR_HEIGHT = 64;

/** Shared tab bar layout and inset backdrop, so screens can hide and restore the bar exactly. */
export function useTabBarStyle(): ViewStyle {
  const insets = useSafeAreaInsets();
  return useMemo(
    () => ({
      backgroundColor: 'transparent',
      borderTopWidth: 0,
      height: TAB_BAR_HEIGHT + insets.bottom + spacing.sm,
      paddingBottom: insets.bottom + spacing.sm,
      paddingTop: 0,
    }),
    [insets.bottom],
  );
}

/** Draws the rounded surface above the system navigation inset instead of filling the whole bar. */
export function useTabBarBackgroundStyle(): ViewStyle {
  const { colors, navigationBarRadius } = useTheme();
  const insets = useSafeAreaInsets();
  return useMemo(
    () => ({
      position: 'absolute',
      top: 0,
      left: spacing.lg,
      right: spacing.lg,
      bottom: insets.bottom + spacing.sm,
      backgroundColor: colors.surface,
      borderColor: colors.border,
      borderRadius: navigationBarRadius,
      borderWidth: 1,
    }),
    [colors, insets.bottom, navigationBarRadius],
  );
}
