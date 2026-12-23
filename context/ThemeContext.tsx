import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { AppState, useColorScheme } from 'react-native';
import { useSettings } from './SettingsContext';
import { FontStyleName, resolveFontStyle } from '../constants/fontStyles';
import { buildMaterialYouColors, parseDynamicThemePalette, type DynamicThemePalette } from '../constants/materialYou';
import { readDynamicThemeTones } from '../modules/maglev-engine/src/MaglevNativeBridge';
import {
  AccentName,
  DEFAULT_ACCENT,
  DEFAULT_MODE,
  Radius,
  Spacing,
  ThemeColors,
  ThemeMode,
  Type,
  accents,
  setActiveFontStyle,
  buildColors,
  isDarkMode,
  radius,
  spacing,
  touch,
  type,
} from '../constants/theme';

export interface Theme {
  colors: ThemeColors;
  mode: ThemeMode;
  accent: AccentName;
  fontStyle: FontStyleName;
  dark: boolean;
  materialYou: boolean;
  dynamicColorsAvailable: boolean;
  navigationBarRadius: number;
  spacing: Spacing;
  radius: Radius;
  type: Type;
  touch: typeof touch;
}

const ThemeContext = createContext<Theme | null>(null);

const readDynamicPalette = (): DynamicThemePalette | null => parseDynamicThemePalette(readDynamicThemeTones());

export const ThemeProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { settings } = useSettings();
  const system = useColorScheme();
  const [dynamicPalette, setDynamicPalette] = useState<DynamicThemePalette | null>(readDynamicPalette);
  const appearance = settings.appearance;
  const legacyTheme = appearance.theme;
  const rawMode = appearance.mode;
  const rawAccent = appearance.accent;
  const fontStyle = resolveFontStyle(appearance.fontStyle);

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setDynamicPalette(readDynamicPalette());
    });
    return () => subscription.remove();
  }, []);

  const value = useMemo<Theme>(() => {
    const mode: ThemeMode =
      rawMode === 'system'
        ? system === 'light'
          ? 'light'
          : DEFAULT_MODE
        : rawMode && rawMode in { oled: 1, dim: 1, light: 1 }
          ? rawMode
          : DEFAULT_MODE;
    const accent: AccentName = rawAccent && Object.prototype.hasOwnProperty.call(accents, rawAccent) ? rawAccent : DEFAULT_ACCENT;
    // Fonts are live tokens (constants/theme.ts). Set them before any child reads `type`; the new
    // `colors` object below makes every memoised makeStyles(colors) run again with the new fonts.
    setActiveFontStyle(fontStyle);
    // PURE_OLED keeps its true-black backdrop; TACTICAL_DARK is the standard oled palette.
    const pureBlack = !rawMode && legacyTheme === 'PURE_OLED';
    const dynamicColorsAvailable = dynamicPalette !== null;
    return {
      colors: appearance.materialYou && dynamicPalette
        ? buildMaterialYouColors(mode, dynamicPalette, pureBlack)
        : buildColors(mode, accent, pureBlack),
      mode,
      accent,
      fontStyle,
      dark: isDarkMode(mode),
      materialYou: appearance.materialYou,
      dynamicColorsAvailable,
      navigationBarRadius: appearance.navigationBarRadius,
      spacing,
      radius,
      type,
      touch,
    };
  }, [rawMode, rawAccent, legacyTheme, system, fontStyle, appearance.materialYou, appearance.navigationBarRadius, dynamicPalette]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export function useTheme(): Theme {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider');
  return ctx;
}
