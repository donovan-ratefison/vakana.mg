import { useWindowDimensions } from 'react-native';
import { TABLET_MIN, useLayout } from './useLayout';

export const DIALOG_WIDTH = 560;

const PHONE = {};
// Add each style after the style of the sheet itself.
const DIALOG = {
  backdrop: { justifyContent: 'center', alignItems: 'center', padding: 24 },
  // A dismiss area that is a sibling of the sheet goes behind it.
  dismiss: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 },
  sheet: {
    width: '100%',
    maxWidth: DIALOG_WIDTH,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  // Not drawn, but its space stays: it is the top padding of the dialog.
  handle: { opacity: 0 },
};

// A bottom sheet on a phone, a centered dialog on a wide window.
export const sheetLayoutFor = (width) => (width >= TABLET_MIN ? DIALOG : PHONE);

export function useSheetLayout() {
  return sheetLayoutFor(useWindowDimensions().width);
}

// The history sheet stays at the bottom of its pane: the text above it is the
// preview.
export function useHistorySheetLayout() {
  const { wide, paneLeft } = useLayout();
  if (!wide) return PHONE;
  return {
    ...DIALOG,
    backdrop: { alignItems: 'center', padding: 24, paddingLeft: paneLeft + 24 },
  };
}
