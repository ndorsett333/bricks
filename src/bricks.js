import * as THREE from 'https://esm.sh/three@0.155.0';

const UNIT = 1; // width of one stud
const BODY_HEIGHT = 0.6;
const STUD_HEIGHT = 0.2;

function makeStud(x, z, color = 0xd32f2f) {
  const geo = new THREE.CylinderGeometry(0.35 * UNIT, 0.35 * UNIT, STUD_HEIGHT, 16);
  const mat = new THREE.MeshStandardMaterial({ color });
  const m = new THREE.Mesh(geo, mat);
  // Cylinder's axis is Y by default; position stud upright on top of the body
  m.position.set(x, BODY_HEIGHT + STUD_HEIGHT / 2, z);
  return m;
}

function makeBody(width, depth, color = 0xd32f2f) {
  const geo = new THREE.BoxGeometry(width, BODY_HEIGHT, depth);
  const mat = new THREE.MeshStandardMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = BODY_HEIGHT / 2;
  return mesh;
}

export function createBrick(type, opts = {}) {
  const color = opts.color ?? 0xd32f2f;
  let sx = 2, sz = 4; // studs counts
  if (type === '2x2') { sx = 2; sz = 2; }
  if (type === '2x4') { sx = 2; sz = 4; }

  // width and depth in world units
  const width = sx * UNIT;
  const depth = sz * UNIT;

  const group = new THREE.Group();
  const body = makeBody(width, depth, color);
  group.add(body);

  // studs: arrange on grid with centers spaced by UNIT
  // studs layout: sx along X, sz along Z
  const startX = -((sx - 1) / 2) * UNIT;
  const startZ = -((sz - 1) / 2) * UNIT;
  for (let i = 0; i < sx; i++) {
    for (let j = 0; j < sz; j++) {
      const x = startX + i * UNIT;
      const z = startZ + j * UNIT;
      const stud = makeStud(x, z, color);
      group.add(stud);
    }
  }

  group.userData = {
    type,
    studsX: sx,
    studsZ: sz,
    unit: UNIT,
    bodyHeight: BODY_HEIGHT,
    studHeight: STUD_HEIGHT,
    totalHeight: BODY_HEIGHT + STUD_HEIGHT,
    bottomY: null
  };

  return group;
}
