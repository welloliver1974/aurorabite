import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const TMP_DIR = path.resolve('.tmp-test');
const TSC_BIN = path.resolve('node_modules', 'typescript', 'bin', 'tsc');

fs.rmSync(TMP_DIR, { recursive: true, force: true });
fs.mkdirSync(TMP_DIR, { recursive: true });

try {
  execFileSync(
    process.execPath,
    [
      TSC_BIN,
      '--module',
      'commonjs',
      '--target',
      'es2022',
      '--moduleResolution',
      'node',
      '--esModuleInterop',
      '--skipLibCheck',
      '--outDir',
      TMP_DIR,
      'src/game/engine.ts',
      'src/game/levels.ts',
      'src/game/types.ts',
      'src/game/achievements.ts',
    ],
    { stdio: 'inherit' },
  );

  const res = spawnSync(process.execPath, ['--test', 'tests/engine.test.mjs'], {
    stdio: 'inherit',
  });
  process.exitCode = res.status ?? 1;
} finally {
  fs.rmSync(TMP_DIR, { recursive: true, force: true });
}
