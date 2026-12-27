import * as path from 'path';
import { resolvePaths } from '../paths';

it('keeps the standalone executable and its data together without moving shared Codex files', () => {
  const root = path.resolve('custom location');
  const env = { LOCALAPPDATA: path.resolve('local'), APPDATA: path.resolve('roaming') };
  const exe = path.join(root, 'woodfish.exe');
  const paths = resolvePaths(env, exe);
  expect(paths.dataDir).toBe(path.join(root, 'WoodfishData'));
  expect(paths.runtimeDir).toBe(path.join(root, 'WoodfishRuntime'));
  expect(paths.effectsDir).toBe(path.join(paths.dataDir, 'effects'));
  expect(paths.codexHome).toBe(resolvePaths(env).codexHome);
  expect(resolvePaths(env, path.join(env.LOCALAPPDATA, 'Woodfish', 'woodfish.exe'))).toEqual(
    resolvePaths(env)
  );
  expect(resolvePaths({ ...env, WOODFISH_DATA_DIR: 'other' }, exe).dataDir).toBe('other');
});
