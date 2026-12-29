// app.json is the configuration. VAKANA_TEST=1 makes a second application that
// installs next to the real one, with its own data.
module.exports = ({ config }) =>
  process.env.VAKANA_TEST === '1'
    ? {
        ...config,
        name: 'Vakana Test',
        android: { ...config.android, package: 'mg.vakana.test' },
        ios: { ...config.ios, bundleIdentifier: 'mg.vakana.test' },
      }
    : config;
