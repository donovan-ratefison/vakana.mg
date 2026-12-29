import React, { useMemo } from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme, createNavigationContainerRef } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { Platform } from 'react-native';
import ScreenFrame from './ScreenFrame';
import { useLayout } from '../hooks/useLayout';
import HomeScreen from '../screens/HomeScreen';
import EntryEditorScreen from '../screens/EntryEditorScreen';
import DayScreen from '../screens/DayScreen';
import ThreadComposerScreen from '../screens/ThreadComposerScreen';
import ThreadDetailScreen from '../screens/ThreadDetailScreen';
import CollectionScreen from '../screens/CollectionScreen';
import SettingsScreen from '../screens/SettingsScreen';
import SettingsCategoryScreen from '../screens/SettingsCategoryScreen';
import SettingsThemeScreen from '../screens/SettingsThemeScreen';
import SettingsBackupScreen from '../screens/SettingsBackupScreen';
import SettingsVaultsScreen from '../screens/SettingsVaultsScreen';
import SettingsProTipsScreen from '../screens/SettingsProTipsScreen';
import SettingsGuideViewerScreen from '../screens/SettingsGuideViewerScreen';
import SettingsAboutScreen from '../screens/SettingsAboutScreen';
import SettingsChangePinScreen from '../screens/SettingsChangePinScreen';
import SettingsAutoLockScreen from '../screens/SettingsAutoLockScreen';
import SettingsAutoThreadsScreen from '../screens/SettingsAutoThreadsScreen';
import SettingsDefaultViewScreen from '../screens/SettingsDefaultViewScreen';
import SettingsWanderScreen from '../screens/SettingsWanderScreen';
import SettingsThreadsScreen from '../screens/SettingsThreadsScreen';
import ThreadArticleComposerScreen from '../screens/ThreadArticleComposerScreen';
import OnboardingScreen from '../screens/OnboardingScreen';
import { useTheme } from '../theme';

const Stack = createStackNavigator();

// App.js opens the Collection when Vakana Studio sends a lot (web only).
export const navigationRef = createNavigationContainerRef();

export default function AppNavigator() {
  const { colors, resolved } = useTheme();
  const { wide, paneLeft } = useLayout();

  const navTheme = useMemo(() => {
    const base = resolved === 'dark' ? DarkTheme : DefaultTheme;
    return {
      ...base,
      dark: resolved === 'dark',
      colors: {
        ...base.colors,
        primary: colors.primary,
        background: colors.background,
        card: colors.background,
        text: colors.text,
        border: colors.border,
        notification: colors.primary,
      },
    };
  }, [colors, resolved]);

  return (
    <NavigationContainer ref={navigationRef} theme={navTheme}>
      <Stack.Navigator
        // The native screens of react-native-screens take the touches of the
        // full window, also beside the pane. Plain views do not. Web keeps
        // the library default, which lets the touches through.
        detachInactiveScreens={Platform.OS === 'web'}
        screenLayout={(props) => <ScreenFrame {...props} />}
        screenOptions={({ route }) => ({
          headerShown: false,
          // The list stays attached at all widths: a window that becomes wide
          // must show it, and the stack does not compute this again.
          detachPreviousScreen: false,
          // On web, a card with no fixed height does not scroll its content.
          cardStyle: { flex: 1 },
          // Tighten stack transitions globally. RN Stack's default is
          // ~300-500ms which feels laggy on every navigate. 150ms keeps
          // a perceptible motion cue without the lag. Applies to every
          // current and future screen via screenOptions inheritance.
          transitionSpec: {
            open: { animation: 'timing', config: { duration: 150 } },
            close: { animation: 'timing', config: { duration: 150 } },
          },
          // Wide layout: the card takes only the detail pane. The content of
          // Home stays visible and in use beside it.
          ...(wide && route.name !== 'Home'
            ? {
                presentation: 'transparentModal',
                cardStyle: {
                  flex: 1,
                  marginLeft: route.name === 'Onboarding' ? 0 : paneLeft,
                  backgroundColor: colors.background,
                },
                // iOS: the back swipe starts from the edge of the pane.
                gestureDirection: 'horizontal',
                gestureResponseDistance: paneLeft + 50,
              }
            : null),
        })}
      >
        <Stack.Screen name="Home" component={HomeScreen} />
        <Stack.Screen name="EntryEditor" component={EntryEditorScreen} />
        <Stack.Screen name="Day" component={DayScreen} />
        <Stack.Screen name="ThreadComposer" component={ThreadComposerScreen} />
        <Stack.Screen name="ThreadDetail" component={ThreadDetailScreen} />
        <Stack.Screen name="Collection" component={CollectionScreen} />
        <Stack.Screen name="Settings" component={SettingsScreen} />
        <Stack.Screen name="SettingsCategory" component={SettingsCategoryScreen} />
        <Stack.Screen name="SettingsTheme" component={SettingsThemeScreen} />
        <Stack.Screen name="SettingsBackup" component={SettingsBackupScreen} />
        <Stack.Screen name="SettingsVaults" component={SettingsVaultsScreen} />
        <Stack.Screen name="SettingsProTips" component={SettingsProTipsScreen} />
        <Stack.Screen name="SettingsGuideViewer" component={SettingsGuideViewerScreen} />
        <Stack.Screen name="SettingsAbout" component={SettingsAboutScreen} />
        <Stack.Screen name="SettingsChangePin" component={SettingsChangePinScreen} />
        <Stack.Screen name="SettingsAutoLock" component={SettingsAutoLockScreen} />
        <Stack.Screen name="SettingsAutoThreads" component={SettingsAutoThreadsScreen} />
        <Stack.Screen name="SettingsDefaultView" component={SettingsDefaultViewScreen} />
        <Stack.Screen name="SettingsWander" component={SettingsWanderScreen} />
        <Stack.Screen name="SettingsThreads" component={SettingsThreadsScreen} />
        <Stack.Screen name="ThreadArticleComposer" component={ThreadArticleComposerScreen} />
        <Stack.Screen name="Onboarding" component={OnboardingScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
