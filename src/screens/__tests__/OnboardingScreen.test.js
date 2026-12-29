import React from 'react';
import { ScrollView } from 'react-native';
import renderer, { act } from 'react-test-renderer';
import OnboardingScreen from '../OnboardingScreen';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));
jest.mock('../../utils/preferences', () => ({ setOnboardingSeen: jest.fn(async () => {}) }));
jest.mock('../../theme', () => ({ useTheme: () => ({ colors: {} }) }));
jest.mock('../../components/BeadView', () => () => null);

test('the scroll event alone sets the page: Skip then finishes on the last slide', async () => {
  jest.useFakeTimers();
  const onDone = jest.fn();
  let tree;
  await act(async () => {
    tree = renderer.create(<OnboardingScreen onDone={onDone} />);
  });
  const skip = () =>
    act(async () =>
      tree.root
        .findAll((n) => n.props.accessibilityLabel === 'Skip intro' && n.props.onPress)[0]
        .props.onPress()
    );
  await skip();
  expect(onDone).not.toHaveBeenCalled();
  await act(async () =>
    tree.root.findByType(ScrollView).props.onScroll({
      nativeEvent: { contentOffset: { x: 2000 }, layoutMeasurement: { width: 400 } },
    })
  );
  await skip();
  expect(onDone).toHaveBeenCalledTimes(1);
  await act(async () => tree.unmount());
  jest.useRealTimers();
});
