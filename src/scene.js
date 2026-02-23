import * as THREE from 'https://esm.sh/three@0.155.0';

export function createScene(container) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf2f6f9);

  const camera = new THREE.PerspectiveCamera(60, container.clientWidth / container.clientHeight, 0.1, 1000);
  camera.position.set(8, 10, 12);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);

  // lights
  const dir = new THREE.DirectionalLight(0xffffff, 0.8);
  dir.position.set(5, 10, 7);
  scene.add(dir);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));

  // grid
  const grid = new THREE.GridHelper(64, 64, 0xcccccc, 0xdddddd);
  scene.add(grid);

  // track placed bricks
  const placedBricks = [];

  // resize handling
  window.addEventListener('resize', () => {
    camera.aspect = container.clientWidth / container.clientHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(container.clientWidth, container.clientHeight);
  });

  return { scene, camera, renderer, placedBricks };
}
