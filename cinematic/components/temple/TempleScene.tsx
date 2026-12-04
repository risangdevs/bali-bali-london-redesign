'use client';

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, OrbitControls, useGLTF } from '@react-three/drei';
import { Color, MathUtils, Mesh, MeshStandardMaterial, PerspectiveCamera, Vector3 } from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import type { Mood, View } from './TempleExplorer';
import manifest from '@/lib/mandala-model.json';

type Props = { mood: Mood; view: View; lod: number; exploded: boolean; wireframe: boolean; rotating: boolean; reducedMotion: boolean; reset: number; onReady: (ready: boolean) => void };
const palettes = {
  sunset: { background: '#202925', floor: '#121c17', sun: '#ffcf8a', fill: '#a9c5c1', intensity: 3.8 },
  daylight: { background: '#b7c3bb', floor: '#718070', sun: '#fff0d6', fill: '#d4e7ff', intensity: 3.2 },
  moonlight: { background: '#101c2a', floor: '#0d1827', sun: '#b7d5ff', fill: '#9fafd8', intensity: 2.1 },
};
const cameraViews: Record<View, [number, number, number]> = { perspective: [54, 39, 62], front: [0, 23, 100], plan: [0, 90, 0.01] };

function Temple({ lod, exploded, wireframe, reducedMotion, onReady }: Pick<Props, 'lod' | 'exploded' | 'wireframe' | 'reducedMotion' | 'onReady'>) {
  const variant = manifest.variants[lod];
  const gltf = useGLTF(`${process.env.NEXT_PUBLIC_BASE_PATH || ''}/models/mandala/${variant.file}?v=${variant.sha256.slice(0, 12)}`);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf.scene]);
  const root = scene.children[0] || scene;
  const base = useMemo(() => new Map(root.children.map(child => [child.uuid, child.position.clone()])), [root]);
  useEffect(() => {
    scene.traverse(object => {
      if (object instanceof Mesh) {
        object.castShadow = object.receiveShadow = true;
        const materials = Array.isArray(object.material) ? object.material : [object.material];
        for (const material of materials) {
          if (material instanceof MeshStandardMaterial) {
            material.wireframe = wireframe;
            material.envMapIntensity = 0.7;
          }
        }
      }
    });
    onReady(true);
  }, [scene, wireframe, onReady]);
  useFrame((_, delta) => {
    const speed = reducedMotion ? 1 : 1 - Math.exp(-delta * 5);
    root.children.forEach((child, index) => {
      const initial = base.get(child.uuid)!;
      const lift = child.name === 'Foundation' ? 0 : child.name === 'Stairs' ? 2 : 3 + index * 1.7;
      child.position.y = MathUtils.lerp(child.position.y, initial.y + (exploded ? lift : 0), speed);
    });
  });
  return <primitive object={scene} dispose={null} />;
}

function Camera({ view, reset, rotating, reducedMotion, exploded }: Pick<Props, 'view' | 'reset' | 'rotating' | 'reducedMotion' | 'exploded'>) {
  const controls = useRef<OrbitControlsImpl>(null);
  const { camera, size } = useThree();
  const destination = useRef(new Vector3(...cameraViews.perspective));
  const focus = useRef(new Vector3(0, 10, 0));
  const moving = useRef(true);
  useEffect(() => {
    if (camera instanceof PerspectiveCamera) {
      camera.setViewOffset(size.width, size.height, size.width > 700 ? -size.width * 0.12 : 0, 0, size.width, size.height);
      camera.updateProjectionMatrix();
    }
  }, [camera, size.width, size.height]);
  useEffect(() => {
    destination.current.set(...cameraViews[view]);
    if (exploded) destination.current.multiplyScalar(1.2);
    focus.current.set(0, exploded ? 20 : view === 'front' ? 17 : 10, 0);
    moving.current = true;
  }, [view, reset, exploded]);
  useFrame((_, delta) => {
    if (controls.current) controls.current.autoRotate = rotating && !moving.current;
    if (!moving.current || !controls.current) return;
    const alpha = reducedMotion ? 1 : 1 - Math.exp(-delta * 4);
    camera.position.lerp(destination.current, alpha);
    controls.current.target.lerp(focus.current, alpha);
    controls.current.update();
    if (camera.position.distanceTo(destination.current) < 0.02) moving.current = false;
  });
  return <OrbitControls ref={controls} makeDefault target={[0, 10, 0]} minDistance={12} maxDistance={110} maxPolarAngle={Math.PI / 2 - 0.015} autoRotate={rotating && !moving.current} autoRotateSpeed={0.35} enableDamping dampingFactor={0.07} onStart={() => { moving.current = false; }} />;
}

function World(props: Props) {
  const palette = palettes[props.mood];
  const { scene, gl } = useThree();
  useEffect(() => {
    scene.background = new Color(palette.background);
    gl.toneMappingExposure = props.mood === 'moonlight' ? 1.1 : 1;
  }, [scene, gl, palette.background, props.mood]);
  return <>
    <fog attach="fog" args={[palette.background, 100, 230]} />
    <hemisphereLight args={[palette.fill, palette.floor, 1.4]} />
    <directionalLight position={[-25, 38, 20]} color={palette.sun} intensity={palette.intensity} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-32} shadow-camera-right={32} shadow-camera-top={40} shadow-camera-bottom={-32} shadow-camera-near={1} shadow-camera-far={120} shadow-normalBias={0.04} shadow-bias={-0.0001} />
    <directionalLight position={[25, 18, -25]} color={palette.fill} intensity={1.6} />
    <Environment resolution={128}>
      <Lightformer form="rect" intensity={3} position={[-15, 15, 10]} scale={[20, 30, 1]} color={palette.sun} target={[0, 0, 0]} />
      <Lightformer form="rect" intensity={2} position={[10, 20, -15]} scale={[30, 20, 1]} color={palette.fill} target={[0, 0, 0]} />
    </Environment>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.06, 0]} receiveShadow><planeGeometry args={[2000, 2000]} /><meshStandardMaterial color={palette.floor} roughness={1} /></mesh>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.025, 0]}><ringGeometry args={[23, 23.025, 128]} /><meshBasicMaterial color={props.mood === 'daylight' ? '#6b7c6d' : '#586458'} /></mesh>
    <Suspense fallback={null}><Temple key={props.lod} {...props} /></Suspense>
    <Camera {...props} />
  </>;
}

export default function TempleScene(props: Props) {
  return <Canvas shadows dpr={[1, 1.5]} camera={{ position: cameraViews.perspective, fov: 43, near: 0.1, far: 2500 }} gl={{ antialias: true, alpha: false }} fallback={<p className="temple-error">WebGL is unavailable in this browser.</p>} aria-label="Mandala temple. Use the camera buttons to change perspective, or drag to orbit."><World {...props} /></Canvas>;
}
