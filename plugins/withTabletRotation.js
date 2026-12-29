const { withMainActivity } = require('@expo/config-plugins');

// `orientation: "portrait"` in app.json locks every Android device. This
// plugin removes the lock on tablets (smallest width of 600 dp or more). A
// phone keeps the portrait lock of the manifest. iOS needs no plugin: Expo
// already lets an iPad rotate when `supportsTablet` is true.
const ANCHOR = /super\.onCreate\([^)]*\)/;
const CODE = `
    // plugins/withTabletRotation.js
    if (resources.configuration.smallestScreenWidthDp >= 600) {
      requestedOrientation = android.content.pm.ActivityInfo.SCREEN_ORIENTATION_FULL_USER
    }`;

function addTabletRotation(src) {
  if (src.includes('withTabletRotation')) return src;
  if (!ANCHOR.test(src)) {
    throw new Error(
      'withTabletRotation: could not find super.onCreate() in MainActivity. ' +
        'The Expo template changed. Update this plugin.'
    );
  }
  return src.replace(ANCHOR, (call) => call + CODE);
}

module.exports = (config) =>
  withMainActivity(config, (cfg) => {
    cfg.modResults.contents = addTabletRotation(cfg.modResults.contents);
    return cfg;
  });
module.exports.addTabletRotation = addTabletRotation;
