// Rebuilds a local checkout of the SDK, packs it the way `npm publish` would, and installs the
// tarball here. Only needed while the package is not on npm yet.
//
//   npm run sdk:sync                      # looks for ../../WEB-SDK/Actimo360-Web-SDK
//   npm run sdk:sync -- ../path/to/Actimo360-Web-SDK
//   ACTIMO360_SDK_PATH=/path/to/sdk npm run sdk:sync
//
// Once the package is published, delete this script and the vendor/ folder, and change the
// dependency in package.json to a version range.
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const vendor = join(root, 'vendor');

const sdkPath = resolve(
	root,
	process.argv[2] ?? process.env.ACTIMO360_SDK_PATH ?? '../../WEB-SDK/Actimo360-Web-SDK'
);

if (!existsSync(join(sdkPath, 'package.json'))) {
	console.error(`No package.json in ${sdkPath}.`);
	console.error('Pass the path to your Actimo360-Web-SDK checkout:');
	console.error('  npm run sdk:sync -- ../path/to/Actimo360-Web-SDK');
	process.exit(1);
}

const run = (command, args, cwd) =>
	execFileSync(command, args, { cwd, stdio: 'inherit', shell: process.platform === 'win32' });

console.log(`Building ${sdkPath}`);
run('npm', ['run', 'build'], sdkPath);

rmSync(vendor, { recursive: true, force: true });
mkdirSync(vendor, { recursive: true });
console.log('Packing');
run('npm', ['pack', sdkPath, '--pack-destination', vendor], root);

const [tarball] = readdirSync(vendor).filter((name) => name.endsWith('.tgz'));
if (!tarball) {
	console.error('npm pack produced no tarball.');
	process.exit(1);
}

const manifestPath = join(root, 'package.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const specifier = `file:vendor/${tarball}`;
if (manifest.dependencies['@actimo360/web-sdk'] !== specifier) {
	manifest.dependencies['@actimo360/web-sdk'] = specifier;
	writeFileSync(manifestPath, `${JSON.stringify(manifest, null, '\t')}\n`);
	console.log(`package.json now points at ${specifier}`);
}

console.log('Installing');
// Named explicitly: a plain `npm install` keeps the old copy when the version did not change.
run('npm', ['install', specifier], root);
console.log(`Done: vendor/${tarball}`);
