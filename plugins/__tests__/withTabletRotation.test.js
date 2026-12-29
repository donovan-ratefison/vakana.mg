const { addTabletRotation } = require('../withTabletRotation');

test('the rotation code follows super.onCreate, one time only', () => {
  const once = addTabletRotation('    super.onCreate(null)\n  }');
  expect(once).toMatch(/super\.onCreate\(null\)\n.*withTabletRotation[^]*>= 600/);
  expect(addTabletRotation(once)).toBe(once);
  expect(() => addTabletRotation('class MainActivity')).toThrow('withTabletRotation');
});
