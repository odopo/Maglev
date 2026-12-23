import { alpha, groupColors, palettes, type GroupColorName, type ThemeColors, type ThemeMode } from './theme.ts';

export const DYNAMIC_PALETTE_GROUPS = ['accent1', 'accent2', 'accent3', 'neutral1', 'neutral2', 'neutralVariant'] as const;
export const DYNAMIC_PALETTE_TONES = [0, 10, 50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000] as const;

export type DynamicPaletteGroup = (typeof DYNAMIC_PALETTE_GROUPS)[number];
export type DynamicPaletteTone = (typeof DYNAMIC_PALETTE_TONES)[number];
export type DynamicThemePalette = Record<DynamicPaletteGroup, Record<DynamicPaletteTone, string>>;

export function parseDynamicThemePalette(value: unknown): DynamicThemePalette | null {
  if (!isRecord(value)) return null;

  const parsed = {} as DynamicThemePalette;
  for (const group of DYNAMIC_PALETTE_GROUPS) {
    const rawGroup = value[group];
    if (!isRecord(rawGroup)) return null;
    const tones = {} as Record<DynamicPaletteTone, string>;
    for (const tone of DYNAMIC_PALETTE_TONES) {
      const color = rawGroup[String(tone)];
      if (typeof color !== 'string' || !/^#[\da-f]{6}$/i.test(color)) return null;
      tones[tone] = color.toUpperCase();
    }
    parsed[group] = tones;
  }
  return parsed;
}

export function buildMaterialYouColors(mode: ThemeMode, palette: DynamicThemePalette, pureBlack = false): ThemeColors {
  const dark = palettes[mode].dark;
  const primary = palette.accent1[dark ? 800 : 400];
  const page = pureBlack && mode === 'oled' ? '#000000' : mode === 'dim' ? palette.neutral1[50] : dark ? palette.neutral1[0] : palette.neutral1[1000];
  return {
    bg: page,
    surface: dark ? palette.neutral1[100] : palette.neutral1[1000],
    surfaceRaised: dark ? palette.neutral2[200] : palette.neutral2[900],
    border: dark ? palette.neutralVariant[300] : palette.neutralVariant[800],
    borderStrong: palette.neutralVariant[500],
    outline: dark ? alpha('#FFFFFF', 0.1) : alpha('#000000', 0.1),
    text: dark ? palette.neutral1[900] : palette.neutral1[100],
    textMuted: dark ? palette.neutral2[800] : palette.neutral2[300],
    textFaint: dark ? palette.neutral2[700] : palette.neutral2[500],
    accent: primary,
    onAccent: dark ? palette.accent1[100] : palette.neutral1[1000],
    accentText: primary,
    download: dark ? palette.accent2[800] : palette.accent2[400],
    upload: dark ? palette.accent3[800] : palette.accent3[400],
    paused: dark ? palette.neutral2[600] : palette.neutral2[500],
    success: palettes[mode].success,
    warning: palettes[mode].warning,
    danger: palettes[mode].danger,
    onDanger: palettes[mode].onDanger,
    overlay: alpha(page, dark ? 0.85 : 0.55),
    focus: dark ? palette.accent2[700] : palette.accent2[300],
    firstBg: alpha(primary, 0.1),
    firstFg: primary,
    firstBorder: primary,
    selBg: alpha(primary, 0.08),
    selBorder: primary,
    groups: {
      ...(Object.fromEntries(
        Object.entries(groupColors).map(([name, value]) => [name, value[dark ? 'dark' : 'light']]),
      ) as Record<Exclude<GroupColorName, 'grey'>, string>),
      grey: palettes[mode].textMuted,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
