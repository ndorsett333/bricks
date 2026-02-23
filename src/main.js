import { createScene } from './scene.js';
import { initControls } from './controls.js';
import { initPlacement } from './placement.js';
import { initUI } from './ui.js';

const container = document.getElementById('viewport');
const { scene, camera, renderer, placedBricks } = createScene(container);
const controls = initControls(camera, renderer.domElement);
const placement = initPlacement(scene, camera, renderer, placedBricks, controls);
initUI(placement);

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}
animate();
