// Expo Go replacement for react-native-zip-archive (wired in metro.config.js).
const unavailable = async () => {
  throw new Error('Backup does not work in Expo Go. Use the Android app or the web app.');
};

export const zip = unavailable;
export const unzip = unavailable;
