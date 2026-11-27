import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const root = process.cwd();
const host = '127.0.0.1';
const port = 5190;
const manifestPath = join(root, 'package.json');
const lockPath = join(root, 'package-lock.json');
const installedPath = join(root, 'node_modules', '.package-lock.json');
const stampPath = join(root, 'node_modules', '.trust-dev-stamp');
const vitePath = join(root, 'node_modules', 'vite', 'package.json');
const dependencyFields = ['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies'];

function readIfPresent(path) {
  try {
    return readFileSync(path, 'utf8');
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return undefined;
  }
}

function dependenciesOf(manifest) {
  return dependencyFields.map(field => Object.entries(manifest[field] ?? {}).sort());
}

function installedMatches(lock, manifest) {
  const installed = JSON.parse(readIfPresent(installedPath) ?? '{}').packages;
  if (!installed || !lock.packages ||
      JSON.stringify(dependenciesOf(manifest)) !== JSON.stringify(dependenciesOf(lock.packages[''] ?? {}))) {
    return false;
  }

  return Object.entries(lock.packages).every(([name, expected]) => {
    if (!name || (!installed[name] && expected.optional)) return true;
    const actual = installed[name];
    return actual?.version === expected.version && actual?.integrity === expected.integrity;
  });
}

function ensureDependencies(manifest) {
  const lockText = readFileSync(lockPath, 'utf8');
  const signature = createHash('sha256').update(JSON.stringify([
    lockText, dependenciesOf(manifest), manifest.overrides,
    process.platform, process.arch, process.versions.node.split('.')[0],
  ])).digest('hex');

  const stamp = readIfPresent(stampPath);
  if (existsSync(vitePath) && stamp === signature) {
    console.log('项目依赖已就绪。');
    return;
  }
  if (existsSync(vitePath) && !stamp && installedMatches(JSON.parse(lockText), manifest)) {
    console.log('检测到已安装且匹配的项目依赖。');
  } else {
    console.log('正在按项目锁定的版本安装依赖。');
    const args = ['ci', '--include=dev', '--no-audit', '--no-fund'];
    const windows = process.platform === 'win32';
    const result = spawnSync(windows ? 'cmd.exe' : 'npm',
      windows ? ['/d', '/c', `npm ${args.join(' ')}`] : args,
      { cwd: root, stdio: 'inherit', windowsHide: true });
    if (result.error) throw result.error;
    if (result.status !== 0) throw new Error('依赖安装失败。请检查上面的 npm 输出，再重新启动。');
  }
  writeFileSync(stampPath, signature);
}

function gitInfo(args) {
  try {
    return execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], windowsHide: true }).trim();
  } catch {
    return '';
  }
}

try {
  const manifest = JSON.parse(readIfPresent(manifestPath) ?? '{}');
  if (manifest.name !== 'the-chain-of-trust') {
    throw new Error('请在《信任链》源码文件夹内启动。');
  }
  const branch = gitInfo(['branch', '--show-current']);
  const commit = gitInfo(['rev-parse', '--short', 'HEAD']);
  console.log(`项目目录  ${root}`);
  if (commit) console.log(`当前分支  ${branch || '分离检出'}  ·  当前提交  ${commit}`);
  ensureDependencies(manifest);

  const resolveDependency = createRequire(manifestPath);
  const { createServer } = await import(pathToFileURL(resolveDependency.resolve('vite')).href);
  const server = await createServer({
    root,
    server: { host, port, strictPort: true, open: !process.argv.includes('--no-open') },
  });
  try {
    await server.listen();
    server.printUrls();
  } catch (error) {
    await server.close();
    throw error;
  }
} catch (error) {
  if (error.code === 'EADDRINUSE' || error.message === `Port ${port} is already in use`) {
    console.error(`端口 ${port} 已被占用。请在原来的启动终端按 Ctrl+C 停止，再重新启动。`);
  } else {
    console.error(error.message);
  }
  process.exitCode = 1;
}
