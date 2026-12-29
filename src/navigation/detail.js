import { CommonActions } from '@react-navigation/native';

// Wide layouts: the screen opens in the detail pane in place of the open
// detail. `beforeRemove` runs for each screen that goes away, so the editor
// saves its text first.
export const replaceDetail = (homeKey, name, params) => (state) => {
  const home = state.routes.findIndex((route) => route.key === homeKey);
  const open = state.routes[home + 1];
  // A press on the row of the open screen keeps its cursor and its history.
  if (
    state.index === home + 1 &&
    open.name === name &&
    params?.entryId !== null &&
    !params?.autoOpenComments &&
    JSON.stringify(open.params) === JSON.stringify(params)
  ) {
    return null;
  }
  const routes = [...state.routes.slice(0, home + 1), { name, params }];
  return CommonActions.reset({ ...state, routes, index: routes.length - 1 });
};

// The editor and the thread screen tell the list, which stays visible beside
// them, that a row changed.
const listeners = new Set();
export const notifySaved = (saved) => listeners.forEach((listener) => listener(saved));
export const onSaved = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};
