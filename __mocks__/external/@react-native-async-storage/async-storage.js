// A small deterministic AsyncStorage mock. The upstream mock's export shape
// changed across versions; an explicit implementation keeps the default
// import used by stores stable and avoids undefined getItem at test startup.
const values = new Map();

const storage = {
  getItem: jest.fn(async key => (values.has(key) ? values.get(key) : null)),
  setItem: jest.fn(async (key, value) => {
    values.set(key, String(value));
  }),
  removeItem: jest.fn(async key => {
    values.delete(key);
  }),
  clear: jest.fn(async () => {
    values.clear();
  }),
  getAllKeys: jest.fn(async () => Array.from(values.keys())),
  multiGet: jest.fn(async keys =>
    keys.map(key => [key, values.has(key) ? values.get(key) : null]),
  ),
  multiSet: jest.fn(async pairs => {
    pairs.forEach(([key, value]) => values.set(key, String(value)));
  }),
  multiRemove: jest.fn(async keys => {
    keys.forEach(key => values.delete(key));
  }),
  mergeItem: jest.fn(async (key, value) => {
    const previous = values.has(key) ? values.get(key) : '{}';
    values.set(key, JSON.stringify({...JSON.parse(previous), ...JSON.parse(value)}));
  }),
  multiMerge: jest.fn(async pairs => {
    pairs.forEach(([key, value]) => {
      const previous = values.has(key) ? values.get(key) : '{}';
      values.set(key, JSON.stringify({...JSON.parse(previous), ...JSON.parse(value)}));
    });
  }),
};

export default storage;
export {storage as AsyncStorageMock};
