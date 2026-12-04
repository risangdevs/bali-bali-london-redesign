import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';

const modelVersions = {"temple.glb": "bd6e63eb12bd", "temple-low.glb": "1bb4b6a2d53d"};
const modelURL = name => new URL(`models/${name}?v=${modelVersions[name]}`, import.meta.url).href;
const clamp = THREE.MathUtils.clamp;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function disposeTree(root) {
  const geometries = new Set(), materials = new Set(), textures = new Set();
  root.traverse(object => {
    if (!object.isMesh) return;
    geometries.add(object.geometry);
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      materials.add(material);
      for (const value of Object.values(material)) if (value?.isTexture) textures.add(value);
    }
  });
  geometries.forEach(value => value.dispose());
  materials.forEach(value => value.dispose());
  textures.forEach(value => { value.source?.data?.close?.(); value.dispose(); });
}

function rendererFor(canvas, { transparent = false, capture = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: transparent, antialias: true, powerPreference: 'low-power', preserveDrawingBuffer: capture });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  return renderer;
}

export async function createTemple(canvas, { capture = false } = {}) {
  const renderer = rendererFor(canvas, { capture });
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1d302b');
  scene.fog = new THREE.Fog('#1d302b', 90, 210);
  const camera = new THREE.PerspectiveCamera(43, 1, 0.1, 500);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const hemisphere = new THREE.HemisphereLight('#d1ddd4', '#263222', 1.9);
  scene.add(hemisphere);
  const sun = new THREE.DirectionalLight('#ffd49b', 3.3);
  sun.position.set(-28, 40, 24);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 42, bottom: -35, near: 1, far: 120 });
  sun.shadow.normalBias = 0.04;
  sun.shadow.bias = -0.0001;
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#a7c9ca', 1.3);
  rim.position.set(24, 18, -24);
  scene.add(rim);
  const environment = new RoomEnvironment();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const environmentTarget = pmrem.fromScene(environment, 0.04);
  scene.environment = environmentTarget.texture;
  scene.environmentIntensity = 0.5;
  environment.dispose();
  pmrem.dispose();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(2000, 2000), new THREE.MeshStandardMaterial({ color: '#111c14', roughness: 1 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.08;
  ground.receiveShadow = true;
  scene.add(ground);
  let disposed = false;
  try {
    const low = navigator.connection?.saveData || (navigator.deviceMemory && navigator.deviceMemory < 4);
    const gltf = await new GLTFLoader().loadAsync(modelURL(low ? 'temple-low.glb' : 'temple.glb'));
    if (disposed) { disposeTree(gltf.scene); throw new Error('Scene disposed'); }
    const temple = gltf.scene;
    temple.traverse(object => { if (object.isMesh) { object.castShadow = object.receiveShadow = true; } });
    scene.add(temple);
    const restingPosition = temple.position.clone(), restingRotation = temple.rotation.clone();
    const orbitAxis = new THREE.Vector3(0, 1, 0);
    const start = new THREE.Vector3(47, 32, 56), end = new THREE.Vector3(22, 22, 40), target = new THREE.Vector3();
    let width = 1, height = 1;
    const resize = () => {
      width = canvas.clientWidth || 1600;
      height = canvas.clientHeight || 1200;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.setViewOffset(width, height, capture ? 0 : -width * 0.17, 0, width, height);
      camera.updateProjectionMatrix();
    };
    const render = (progress = 0, pointer = 0, hover = null) => {
      if (disposed) return;
      const travel = smooth(0, 0.85, progress);
      camera.position.lerpVectors(start, end, travel);
      camera.position.x += pointer * 1.4 * (1 - travel);
      target.set(0, THREE.MathUtils.lerp(11, 10, travel), 0);
      temple.position.copy(restingPosition);
      temple.rotation.copy(restingRotation);
      if (!capture && hover) {
        temple.position.y += hover.lift;
        temple.rotation.z += hover.tilt;
        camera.position.sub(target).applyAxisAngle(orbitAxis, hover.orbit).add(target);
        camera.position.y += hover.elevation;
      }
      camera.lookAt(target);
      renderer.render(scene, camera);
    };
    resize(); render();
    return { resize, render, dispose() { if (disposed) return; disposed = true; disposeTree(scene); environmentTarget.dispose(); renderer.dispose(); } };
  } catch (error) {
    disposed = true; disposeTree(scene); environmentTarget.dispose(); renderer.dispose(); throw error;
  }
}

export async function createFlower(canvas, { capture = false } = {}) {
  const renderer = rendererFor(canvas, { transparent: true, capture });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(35, 1, 0.01, 20);
  camera.position.set(0, 0, 1.9);
  scene.add(new THREE.HemisphereLight('#fff9e9', '#76816a', 2.6));
  const sun = new THREE.DirectionalLight('#fff1cc', 3);
  sun.position.set(-2, 4, 5); scene.add(sun);
  try {
    const gltf = await new GLTFLoader().loadAsync(new URL('../../concept-d/models/frangipani-low.glb', import.meta.url).href);
    const flower = gltf.scene;
    const bounds = new THREE.Box3().setFromObject(flower), centre = bounds.getCenter(new THREE.Vector3());
    flower.position.sub(centre);
    const pivot = new THREE.Group(); pivot.add(flower); scene.add(pivot);
    pivot.rotation.x = -0.15;
    let disposed = false;
    const resize = () => { const w = canvas.clientWidth || 600, h = canvas.clientHeight || 600; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
    const render = (progress = 0) => { if (disposed) return; pivot.rotation.z = -0.3 + progress * 0.3; pivot.rotation.y = -0.15 + progress * 0.3; renderer.render(scene, camera); };
    resize(); render();
    return { resize, render, dispose() { if (disposed) return; disposed = true; disposeTree(scene); renderer.dispose(); } };
  } catch (error) { disposeTree(scene); renderer.dispose(); throw error; }
}
