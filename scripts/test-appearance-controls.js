#!/usr/bin/env node
// Appearance settings: floating tab radius and Android wallpaper-derived Material You colors.
// Needs Node 22.18+ (imports the TypeScript source directly via type stripping).

process.removeAllListeners('warning');

const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const root = path.join(__dirname, '..');
const read = (file) => fs.readFileSync(path.join(root, file), 'utf8');

let failed = 0;
function check(name, condition) {
  if (condition) console.log(`  ok   ${name}`);
  else {
    failed++;
    console.error(`  FAIL ${name}`);
  }
}

async function main() {
  const [materialYou, types, store, settingsIndex] = await Promise.all([
    import(pathToFileURL(path.join(root, 'constants/materialYou.ts')).href),
    import(pathToFileURL(path.join(root, 'modules/maglev-engine/src/MaglevSettings.types.ts')).href),
    import(pathToFileURL(path.join(root, 'modules/maglev-engine/src/MaglevSettingsStore.ts')).href),
    import(pathToFileURL(path.join(root, 'utils/settingsIndex.ts')).href),
  ]);

  check('radius choices span square to fully rounded', types.NAVIGATION_BAR_RADIUS_STOPS.join() === '0,8,16,24,32');
  check('radius defaults to a 32 dp pill', types.DEFAULT_SETTINGS.appearance.navigationBarRadius === 32);
  check('Material You defaults off', types.DEFAULT_SETTINGS.appearance.materialYou === false);
  check('appearance schema advances', types.SETTINGS_SCHEMA_VERSION === 6);

  const migrated = store.migrateSettings({
    version: 5,
    settings: { appearance: { mode: 'light', accent: 'cyan', materialYou: true, navigationBarRadius: 24 } },
  });
  check('old settings gain new defaults and keep saved choices', migrated.appearance.navigationBarRadius === 24 && migrated.appearance.materialYou && migrated.appearance.accent === 'cyan');
  const invalid = store.migrateSettings({ settings: { appearance: { navigationBarRadius: 15, materialYou: 'yes' } } });
  check('invalid appearance values fall back safely', invalid.appearance.navigationBarRadius === 32 && !invalid.appearance.materialYou);

  const tones = materialYou.DYNAMIC_PALETTE_TONES;
  const input = Object.fromEntries(materialYou.DYNAMIC_PALETTE_GROUPS.map((group) => [
    group,
    Object.fromEntries(tones.map((tone) => [
      String(tone),
      tone === 0 ? '#000000' : tone === 1000 ? '#FFFFFF' : tone === 800 ? '#123456' : '#AABBCC',
    ])),
  ]));
  const parsed = materialYou.parseDynamicThemePalette(input);
  check('complete Android palette parses', parsed !== null && parsed.accent1[800] === '#123456');
  check('incomplete or malformed palette falls back as unavailable', materialYou.parseDynamicThemePalette({ ...input, neutral2: undefined }) === null);
  const darkColors = materialYou.buildMaterialYouColors('oled', parsed);
  const lightColors = materialYou.buildMaterialYouColors('light', parsed);
  check('dark palette maps wallpaper primary and OLED background tones', darkColors.accent === '#123456' && darkColors.bg === '#000000');
  check('light palette uses light-mode tones and wallpaper surfaces', lightColors.accent === '#AABBCC' && lightColors.bg === '#FFFFFF' && lightColors.surface === '#FFFFFF');
  check('dark surfaces stay above their OLED background', darkColors.surface === '#AABBCC');
  check('pure black remains available with dynamic colors', materialYou.buildMaterialYouColors('oled', parsed, true).bg === '#000000');

  const app = JSON.parse(read('app.json'));
  const navPlugin = app.expo.plugins.find((plugin) => Array.isArray(plugin) && plugin[0] === 'expo-navigation-bar');
  check('Android navigation-bar contrast enforcement is disabled', navPlugin?.[1]?.enforceContrast === false);

  const ui = read('app/settings/interface.tsx');
  const themeContext = read('context/ThemeContext.tsx');
  check('Appearance exposes the dynamic palette switch and unavailable explanation', /title="Material You dynamic colours"/.test(ui) && /Wallpaper colours are not available on this device\./.test(ui));
  check('Appearance exposes the adjustable navigation radius slider', /label="Navigation bar corner radius"/.test(ui) && /NAVIGATION_BAR_RADIUS_STOPS/.test(ui));
  check('floating surface reads the persisted corner radius', /borderRadius:\s*navigationBarRadius/.test(read('components/tabBarStyle.ts')));
  check('both controls are searchable', settingsIndex.SETTINGS_INDEX.some((entry) => entry.id === 'appearance-material-you') && settingsIndex.SETTINGS_INDEX.some((entry) => entry.id === 'appearance-navigation-radius'));
  check('theme mode stays in control and wallpaper colors refresh on resume', /appearance\.materialYou && dynamicPalette/.test(themeContext) && /state === 'active'/.test(themeContext));

  const native = read('modules/maglev-engine/android/src/main/java/com/maglev/engine/MaglevEngineModule.kt');
  const bridge = read('modules/maglev-engine/src/MaglevNativeBridge.ts');
  check('Android exposes wallpaper colors only from API 31 and above', /Build\.VERSION\.SDK_INT < Build\.VERSION_CODES\.S/.test(native));
  check('missing framework color resources return unavailable', /if \(resourceId == 0\) return null/.test(native));
  check('neutralVariant uses Android neutral2 resources', /if \(group == "neutralVariant"\) "neutral2" else group/.test(native));
  check('the JS bridge passes native tones to the theme palette validator', /readDynamicThemeTones/.test(bridge) && /parseDynamicThemePalette/.test(themeContext));
  check('appearance-only preferences do not reach engine configuration', !/materialYou|navigationBarRadius/.test(read('modules/maglev-engine/src/toNativeConfig.ts')));

  if (failed) {
    console.error(`\n${failed} appearance check(s) failed`);
    process.exit(1);
  }
  console.log('\nAll appearance control checks passed.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
