/** Repack user-supplied temple GLBs; keep geometry and resize embedded textures. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { readGlb } from './gateway-source.mjs';

const input = process.argv.slice(2);
if (input.length !== 1 && input.length !== 3) throw new Error('Usage: node scripts/prepare-mandala.mjs /path/to/source-directory OR /path/to/LOD0.glb /path/to/LOD1.glb /path/to/LOD2.glb');
const sources = input.length === 3 ? input.map(file => resolve(file)) : [0, 1, 2].map(lod => resolve(input[0], `mandala_temple_LOD${lod}.glb`));
const root = new URL('../', import.meta.url);
const output = new URL('public/models/mandala/', root);
await mkdir(output, { recursive: true });
const variants = [];
for (const [lod, resolution, quality] of [[0, 2048, 90], [1, 1024, 86], [2, 512, 82]]) {
  const source = sources[lod];
  const sourceSha256 = createHash('sha256').update(await readFile(source)).digest('hex');
  const { json: j, bin } = await readGlb(source);
  const replacements = new Map();
  for (const image of j.images) {
    const view = j.bufferViews[image.bufferView];
    const original = bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    replacements.set(image.bufferView, await sharp(original).resize({ width: resolution, height: resolution, fit: 'inside', withoutEnlargement: true }).webp({ quality }).toBuffer());
    image.mimeType = 'image/webp';
  }
  // EXT_texture_webp makes the payload explicit to standards-compliant loaders.
  for (const texture of j.textures) {
    texture.extensions = { ...texture.extensions, EXT_texture_webp: { source: texture.source } };
    delete texture.source;
  }
  j.extensionsUsed = [...new Set([...(j.extensionsUsed || []), 'EXT_texture_webp'])];
  j.extensionsRequired = [...new Set([...(j.extensionsRequired || []), 'EXT_texture_webp'])];
  const chunks = [];
  let offset = 0;
  for (const [index, view] of j.bufferViews.entries()) {
    const payload = replacements.get(index) || bin.subarray(view.byteOffset || 0, (view.byteOffset || 0) + view.byteLength);
    view.byteOffset = offset;
    view.byteLength = payload.length;
    view.buffer = 0;
    const padded = Buffer.alloc(Math.ceil(payload.length / 4) * 4);
    payload.copy(padded);
    chunks.push(padded);
    offset += padded.length;
  }
  j.buffers = [{ byteLength: offset }];
  const json = Buffer.from(JSON.stringify(j));
  const paddedJson = Buffer.alloc(Math.ceil(json.length / 4) * 4, 32);
  json.copy(paddedJson);
  const header = Buffer.alloc(20);
  header.write('glTF'); header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + paddedJson.length + offset, 8);
  header.writeUInt32LE(paddedJson.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
  const binaryHeader = Buffer.alloc(8);
  binaryHeader.writeUInt32LE(offset, 0); binaryHeader.writeUInt32LE(0x004e4942, 4);
  const glb = Buffer.concat([header, paddedJson, binaryHeader, ...chunks]);
  const file = `temple-lod${lod}.glb`;
  await writeFile(new URL(file, output), glb);
  const triangles = j.meshes.reduce((sum, mesh) => sum + mesh.primitives.reduce((n, p) => n + (j.accessors[p.indices ?? p.attributes.POSITION].count / 3), 0), 0);
  const sha256 = createHash('sha256').update(glb).digest('hex');
  variants.push({ lod, file, bytes: glb.length, triangles, meshes: j.meshes.length, textureLimit: resolution, sourceFile: basename(source), sourceSha256, sha256 });
}
const manifest = { title: 'Mandala temple', provenance: 'User-supplied files; creator and redistribution licence not provided. Prepared for asset exploration and Concept E.', modifications: 'Original geometry, hierarchy, UVs and materials retained; embedded textures resized and encoded as WebP.', variants };
await writeFile(new URL('lib/mandala-model.json', root), JSON.stringify(manifest, null, 2) + '\n');
console.log(JSON.stringify(manifest, null, 2));
