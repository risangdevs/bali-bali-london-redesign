/** Copy/minify installed MIT Three.js modules for the buildless root concept. */
const fs = require('node:fs/promises');
const path = require('node:path');
const { createRequire } = require('node:module');
const root = path.resolve(__dirname, '..');
const fromCinematic = createRequire(path.join(root, 'cinematic/package.json'));
const { minify } = fromCinematic('next/dist/compiled/terser');
const threeRoot = path.resolve(path.dirname(fromCinematic.resolve('three')), '..');
const files = {
  'build/three.module.js': 'three.module.js',
  'build/three.core.js': 'three.core.js',
  'examples/jsm/loaders/GLTFLoader.js': 'loaders/GLTFLoader.js',
  'examples/jsm/utils/BufferGeometryUtils.js': 'utils/BufferGeometryUtils.js',
  'examples/jsm/environments/RoomEnvironment.js': 'environments/RoomEnvironment.js',
};
(async () => {
  const destination = path.join(root, 'assets/concept-e/vendor');
  for (const [source, target] of Object.entries(files)) {
    const code = await fs.readFile(path.join(threeRoot, source), 'utf8');
    const result = await minify(code, { module: true, format: { comments: /^!|@license|SPDX/ } });
    const output = path.join(destination, target);
    await fs.mkdir(path.dirname(output), { recursive: true });
    await fs.writeFile(output, result.code + '\n');
    console.log(`${target}: ${Buffer.byteLength(code)} → ${Buffer.byteLength(result.code)} bytes`);
  }
  await fs.copyFile(path.join(threeRoot, 'LICENSE'), path.join(destination, 'LICENSE.txt'));
})().catch(error => { console.error(error); process.exitCode = 1; });
