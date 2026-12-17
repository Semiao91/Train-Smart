const { withAppBuildGradle } = require('expo/config-plugins');

// android/ is generated, so release signing is added on every prebuild. Credentials stay in
// ~/.gradle/gradle.properties. Without them (CI) the release keeps Expo's debug key.
const marker = 'trainSmartKeystore';
const signing = `    signingConfigs {
        if (findProperty('${marker}')) {
            release {
                storeFile file(findProperty('${marker}'))
                storePassword findProperty('trainSmartKeystorePassword')
                keyAlias 'train-smart'
                keyPassword findProperty('trainSmartKeystorePassword')
            }
        } else {
            logger.warn('Train Smart: no release keystore configured, signing with the debug key.')
        }
`;

function replaceOnce(source, pattern, replacement) {
  if (source.split(pattern).length !== 2)
    throw new Error('Release signing: the Expo Gradle template changed, update the plugin.');
  return source.replace(pattern, () => replacement);
}

module.exports = (config) =>
  withAppBuildGradle(config, (mod) => {
    let gradle = mod.modResults.contents;
    if (!gradle.includes(marker)) {
      gradle = replaceOnce(gradle, /^ {4}signingConfigs \{\r?\n/m, signing);
      gradle = replaceOnce(
        gradle,
        /signingConfig signingConfigs\.debug(?=\r?\n\s*def enableShrinkResources)/,
        `signingConfig findProperty('${marker}') ? signingConfigs.release : signingConfigs.debug`,
      );
      mod.modResults.contents = gradle;
    }
    return mod;
  });
