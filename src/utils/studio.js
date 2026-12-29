import { Alert, Linking } from 'react-native';

// Vakana Studio: the website where the user makes beads and lots.
export const STUDIO_URL = 'https://studio.vakana.mg';

export async function openStudio() {
  try {
    await Linking.openURL(STUDIO_URL);
  } catch {
    Alert.alert(
      'Vakana Studio',
      `Vakana cannot open the link. Open ${STUDIO_URL} in your browser.`
    );
  }
}
