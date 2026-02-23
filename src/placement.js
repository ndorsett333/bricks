import * as THREE from 'https://esm.sh/three@0.155.0';
import { createBrick } from './bricks.js';

export function initPlacement(scene, camera, renderer, placedBricks, controls) {
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let placing = null; // {group, type}
  let preview = null;

  const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

  function getIntersections(clientX, clientY) {
    const rect = renderer.domElement.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    return hits;
  }

  function snapToGrid(posX, posZ, studsX, studsZ, unit) {
    // compute anchor so studs align to integer grid
    // find grid coordinate for the brick's lower-left stud center
    const halfX = (studsX - 1) / 2;
    const halfZ = (studsZ - 1) / 2;
    const centerX = Math.round(posX / unit) * unit;
    const centerZ = Math.round(posZ / unit) * unit;
    return { x: centerX, z: centerZ };
  }

  function computePlacement(event) {
    const rect = renderer.domElement.getBoundingClientRect();
    const x = event.clientX;
    const y = event.clientY;
    // raycast against bricks first
    const hits = getIntersections(x, y);
    let snapY = 0;
    let baseHit = null;
    for (let h of hits) {
      // ignore grid helper lines
      if (!h.object) continue;
      // find first hit that belongs to a placed brick
      let obj = h.object;
      while (obj && !obj.userData?.type) obj = obj.parent;
      if (obj && obj.userData?.type) {
        baseHit = obj;
        // bottomY stored on placed brick
        const bottomY = obj.userData.bottomY ?? 0;
        const topY = bottomY + (obj.userData.totalHeight ?? 0);
        snapY = topY; // place bottom on top of studs
        break;
      }
    }

    if (!baseHit) {
      // intersect with ground plane
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((x - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((y - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const intersect = new THREE.Vector3();
      raycaster.ray.intersectPlane(plane, intersect);
      if (intersect) snapY = 0;
    }

    // compute world position on XZ
    // project ray onto plane y = snapY
    const hitPoint = new THREE.Vector3();
    const r = raycaster.ray;
    const denom = r.direction.y;
    if (Math.abs(denom) > 1e-6) {
      const t = (snapY - r.origin.y) / r.direction.y;
      hitPoint.copy(r.origin).add(r.direction.clone().multiplyScalar(t));
    } else {
      hitPoint.set(0, snapY, 0);
    }

    return { x: hitPoint.x, y: snapY, z: hitPoint.z };
  }

  function isOverlapping(box) {
    for (const b of placedBricks) {
      const bb = new THREE.Box3().setFromObject(b);
      if (bb.intersectsBox(box)) return true;
    }
    return false;
  }

  function startPlacement(type) {
    if (placing) return;
    placing = { type };
    preview = createBrick(type, { color: 0x888888 });
    // make semi-transparent
    preview.traverse((c) => {
      if (c.material) c.material = c.material.clone();
      if (c.material) c.material.transparent = true, c.material.opacity = 0.6;
    });
    scene.add(preview);
    renderer.domElement.style.cursor = 'crosshair';
    if (controls) controls.enabled = false;
  }

  function updatePreview(event) {
    if (!preview) return;
    const type = placing.type;
    const info = preview.userData;
    const pos = computePlacement(event);
    const snapped = snapToGrid(pos.x, pos.z, info.studsX, info.studsZ, info.unit);
    // compute center offset
    preview.position.x = snapped.x;
    preview.position.z = snapped.z;
    // compute bottomY
    const bottomY = pos.y;
    preview.position.y = bottomY + info.bodyHeight / 2;

    // bounding box world
    const box = new THREE.Box3().setFromObject(preview);
    const overlap = isOverlapping(box);
    preview.traverse((c) => {
      if (c.material) {
        c.material.opacity = overlap ? 0.35 : 0.8;
        c.material.color && (c.material.color.setHex(overlap ? 0xff6666 : 0x888888));
      }
    });
    preview.userData._valid = !overlap;
  }

  function finalizePlacement() {
    if (!preview) return;
    const valid = preview.userData._valid;
    if (!valid) {
      // cancel
      scene.remove(preview);
      preview = null;
      placing = null;
      renderer.domElement.style.cursor = '';
      return;
    }

    // make final brick (color) and place at preview position
    const final = createBrick(placing.type, { color: 0xd32f2f });
    final.position.copy(preview.position);
    final.rotation.copy(preview.rotation);
    // compute bottomY
    const bottomY = final.position.y - final.userData.bodyHeight / 2;
    final.userData.bottomY = bottomY;
    scene.add(final);
    placedBricks.push(final);

    // remove preview
    scene.remove(preview);
    preview = null;
    placing = null;
    renderer.domElement.style.cursor = '';
    if (controls) controls.enabled = true;
  }

  function cancelPlacement() {
    if (preview) scene.remove(preview);
    preview = null;
    placing = null;
    renderer.domElement.style.cursor = '';
    if (controls) controls.enabled = true;
  }

  function onPointerMove(e) {
    if (!placing) return;
    updatePreview(e);
  }

  function onPointerUp(e) {
    if (!placing) return;
    // only finalize on left mouse button
    if (e.button === 0) return finalizePlacement();
  }

  function onCanvasPointerDown(e) {
    if (!placing) return;
    // left click on canvas finalizes placement
    if (e.button === 0) {
      e.stopPropagation();
      e.preventDefault();
      finalizePlacement();
    }
  }

  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointerdown', onCanvasPointerDown);

  return { startPlacement, cancelPlacement };
}
