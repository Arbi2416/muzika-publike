// IKONAT ALTERNATIVE TE iPHONE-I (mokapi 26). Plugin i Expo-s, i shkruar në
// depo (pa paketë të shkarkuar); `expo prebuild` e xhiron te ndërtimi.
//
//   • çdo `assets/ikonat/<id>.png` (1024, pa alfa; jo `mostra-*`, që janë për
//     «Cilësimet») bëhet `Images.xcassets/Ikona-<id>.appiconset` — një madhësi e
//     vetme, si AppIcon i Expo-s;
//   • emrat shkojnë te ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES i targetit
//     të aplikacionit: Xcode-i (actool) i shkruan vetë te Info.plist si
//     CFBundleIcons › CFBundleAlternateIcons.
// Emri «Ikona-<id>» duhet të jetë ai i `emriIOS` te perbashket/ikonat.js
// (prova-ikonat e kontrollon). PNG-të i vizaton kompjuteri/tools/ikona.cjs.
const fs = require('fs');
const path = require('path');
const { withDangerousMod, withXcodeProject, IOSConfig } = require('expo/config-plugins');

const PARASHTESA = 'Ikona-';

function ikonatAlternative(projectRoot) {
  const dosja = path.join(projectRoot, 'assets', 'ikonat');
  if (!fs.existsSync(dosja)) return [];
  return fs.readdirSync(dosja)
    .filter((f) => /^[a-z]+\.png$/.test(f))
    .map((f) => f.slice(0, -4))
    .sort();
}

const withKatalogu = (config) => withDangerousMod(config, ['ios', async (c) => {
  const { projectRoot, platformProjectRoot, projectName } = c.modRequest;
  const emri = projectName || IOSConfig.XcodeUtils.getProjectName(projectRoot);
  const katalogu = path.join(platformProjectRoot, emri, 'Images.xcassets');
  for (const id of ikonatAlternative(projectRoot)) {
    const d = path.join(katalogu, PARASHTESA + id + '.appiconset');
    fs.mkdirSync(d, { recursive: true });
    fs.copyFileSync(path.join(projectRoot, 'assets', 'ikonat', id + '.png'), path.join(d, 'ikona.png'));
    fs.writeFileSync(path.join(d, 'Contents.json'), JSON.stringify({
      images: [{ filename: 'ikona.png', idiom: 'universal', platform: 'ios', size: '1024x1024' }],
      info: { version: 1, author: 'expo' },
    }, null, 2));
  }
  return c;
}]);

const withEmrat = (config) => withXcodeProject(config, (c) => {
  const ids = ikonatAlternative(c.modRequest.projectRoot);
  if (!ids.length) return c;
  const projekti = c.modResults;
  const emri = c.modRequest.projectName || IOSConfig.XcodeUtils.getProjectName(c.modRequest.projectRoot);
  const [, target] = IOSConfig.Target.findNativeTargetByName(projekti, emri);
  const vlera = '"' + ids.map((id) => PARASHTESA + id).join(' ') + '"';
  for (const [, konf] of IOSConfig.XcodeUtils.getBuildConfigurationsForListId(projekti, target.buildConfigurationList)) {
    if (konf?.buildSettings) konf.buildSettings.ASSETCATALOG_COMPILER_ALTERNATE_APPICON_NAMES = vlera;
  }
  return c;
});

module.exports = (config) => withEmrat(withKatalogu(config));
module.exports.ikonatAlternative = ikonatAlternative;
