import * as os from 'os';
import * as path from 'path';

export interface WoodfishPaths {
  /** `%APPDATA%\Woodfish`: settings, consent, backups. */
  dataDir: string;
  /** `%LOCALAPPDATA%\Woodfish`: transient files (launch wrappers, watcher lock and log). */
  runtimeDir: string;
  settingsFile: string;
  /** The effect plugins (`%APPDATA%\Woodfish\effects`), shared with the VS Code extension. */
  effectsDir: string;
  stateFile: string;
  backupsDir: string;
  watcherLog: string;
  /** The autostart daemon's lock (pid) and log. */
  daemonStateFile: string;
  daemonLog: string;
  /** Codex home: `CODEX_HOME` or `~/.codex`. */
  codexHome: string;
  codexConfig: string;
  /** Codex++ user scripts (`%APPDATA%\Codex++`). */
  codexPlusDir: string;
}

export function resolvePaths(
  env: NodeJS.ProcessEnv = process.env,
  executable?: string
): WoodfishPaths {
  const home = os.homedir();
  const appData = env.APPDATA ?? path.join(home, 'AppData', 'Roaming');
  const localAppData = env.LOCALAPPDATA ?? path.join(home, 'AppData', 'Local');
  const root = executable && path.dirname(executable);
  // An in-place upgrade of the original auto-start copy must retain its existing profile.
  const legacy = path.join(localAppData, 'Woodfish');
  const portable = root && path.relative(root, legacy) !== '' ? root : undefined;
  const dataDir =
    env.WOODFISH_DATA_DIR ??
    (portable ? path.join(portable, 'WoodfishData') : path.join(appData, 'Woodfish'));
  const runtimeDir =
    env.WOODFISH_RUNTIME_DIR ?? (portable ? path.join(portable, 'WoodfishRuntime') : legacy);
  const codexHome = env.CODEX_HOME ?? path.join(home, '.codex');
  return {
    dataDir,
    runtimeDir,
    settingsFile: path.join(dataDir, 'codex.json'),
    effectsDir: env.WOODFISH_EFFECTS_DIR ?? path.join(dataDir, 'effects'),
    stateFile: path.join(runtimeDir, 'codex-state.json'),
    backupsDir: path.join(dataDir, 'backups'),
    watcherLog: path.join(runtimeDir, 'codex-watcher.log'),
    daemonStateFile: path.join(runtimeDir, 'codex-daemon.json'),
    daemonLog: path.join(runtimeDir, 'codex-daemon.log'),
    codexHome,
    codexConfig: path.join(codexHome, 'config.toml'),
    codexPlusDir: env.WOODFISH_CODEX_PLUS_DIR ?? path.join(appData, 'Codex++'),
  };
}
