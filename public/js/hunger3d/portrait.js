// Head-and-shoulders portraits of a spoop, drawn from the same 3D model on a small canvas of its own.
import * as THREE from 'three';
import { buildSpoop } from '../raid3d/character.js';

let renderer = null;
let scene = null;
let camera = null;

function setup() {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setPixelRatio(1);
  renderer.setSize(160, 160, false);
  renderer.setClearColor(0x000000, 0);
  scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff4e0', '#3a2a1a', 1.4));
  const key = new THREE.DirectionalLight('#ffe8c0', 2.2);
  key.position.set(1.5, 2.5, 2.5);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#9fc8ff', 0.8);
  rim.position.set(-2, 1.8, -1.5);
  scene.add(rim);
  camera = new THREE.PerspectiveCamera(26, 1, 0.1, 20);
  camera.position.set(0.55, 1.62, 2.05);
  camera.lookAt(0, 1.38, 0);
}

// fighter: { name, equipped, style }. Returns a data URL, or '' if WebGL isn't there.
export function portrait(fighter) {
  try {
    if (!renderer) setup();
    const obj = buildSpoop(fighter);
    obj.pose({ walk: 0, move: 0, attack: null, hurt: 0, breathe: 0, brace: 0 });
    obj.root.rotation.y = 0.12;
    scene.add(obj.root);
    renderer.render(scene, camera);
    const url = renderer.domElement.toDataURL('image/png');
    scene.remove(obj.root);
    return url;
  } catch (err) {
    return '';
  }
}
