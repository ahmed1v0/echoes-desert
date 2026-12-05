import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const circle = Math.PI * 2;
const saddleHeight = 1.55;

function saddleCloth() {
  const positions = [];
  const colors = [];
  const triangles = [];
  const panels = 12;
  const rows = [-.59, -.53, -.48, .25, .30, .36];
  const wool = new THREE.Color('#764b40');
  const border = new THREE.Color('#c5955f');
  for (let row = 0; row < rows.length; row++) {
    for (let panel = 0; panel <= panels; panel++) {
      const angle = (panel / panels - .5) * 3.8;
      positions.push(Math.sin(angle) * .361, 1.186 + Math.cos(angle) * .302, rows[row]);
      const color = row === 1 || row === rows.length - 2 || panel === 1 || panel === panels - 1 ? border : wool;
      colors.push(color.r, color.g, color.b);
      if (row > 0 && panel > 0) {
        const end = row * (panels + 1) + panel;
        const start = end - panels - 2;
        triangles.push(start, end - 1, start + 1, start + 1, end - 1, end);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .96 }));
}

export function createHorseModel() {
  const shapes = {
    oval: new THREE.SphereGeometry(1, 16, 10),
    tube: new THREE.CylinderGeometry(.78, 1, 1, 9),
    box: new THREE.BoxGeometry(1, 1, 1),
    cone: new THREE.ConeGeometry(1, 1, 7),
    ring: new THREE.TorusGeometry(1, .14, 5, 12)
  };
  const finish = color => new THREE.MeshStandardMaterial({ color, roughness: .9 });
  const coat = finish('#945231');
  const cheek = finish('#694232');
  const hair = finish('#352722');
  const hoof = finish('#43382f');
  const blaze = finish('#dbc7a7');
  const eye = finish('#231d1a');
  const leather = finish('#523624');
  const seat = finish('#866144');
  const brass = finish('#af9061');

  const root = new THREE.Group();
  root.name = 'Camp horse';
  const batches = new Map();
  const transform = new THREE.Object3D();

  function pivot(parent, name, x = 0, y = 0, z = 0) {
    const joint = new THREE.Group();
    joint.name = name;
    joint.position.set(x, y, z);
    parent.add(joint);
    return joint;
  }

  function add(parent, shape, material, position, scale, rotation = [0, 0, 0]) {
    transform.position.set(...position);
    transform.scale.set(...scale);
    transform.rotation.set(...rotation);
    transform.updateMatrix();
    if (!batches.has(parent)) batches.set(parent, new Map());
    const materials = batches.get(parent);
    if (!materials.has(material)) materials.set(material, []);
    materials.get(material).push(shapes[shape].clone().applyMatrix4(transform.matrix));
  }

  const body = pivot(root, 'Horse body');
  add(body, 'oval', coat, [0, 1.17, -.07], [.30, .29, .76]);
  add(body, 'oval', coat, [0, 1.22, .40], [.315, .335, .39]);
  add(body, 'oval', coat, [0, 1.215, -.55], [.329, .315, .385]);
  const pad = saddleCloth();
  pad.castShadow = pad.receiveShadow = true;
  body.add(pad);
  add(body, 'oval', leather, [0, 1.475, 0], [.235, .053, .373]);
  add(body, 'oval', seat, [0, 1.498, 0], [.165, saddleHeight - 1.498, .29]);
  add(body, 'oval', leather, [0, 1.49, -.30], [.173, .062, .095], [-.26, 0, 0]);
  add(body, 'oval', leather, [0, 1.513, .275], [.128, .052, .083]);

  const neck = pivot(body, 'Horse neck', 0, 1.285, .43);
  add(neck, 'oval', coat, [0, .27, .178], [.2, .43, .203], [.51, 0, 0]);
  add(neck, 'oval', coat, [0, .487, .314], [.13, .255, .14], [.46, 0, 0]);
  add(neck, 'oval', hair, [0, .32, .032], [.078, .393, .077], [.45, 0, 0]);
  add(neck, 'oval', hair, [.034, .39, .067], [.062, .254, .068], [.48, 0, -.22]);

  const head = pivot(neck, 'Horse head', 0, .535, .36);
  add(head, 'oval', coat, [0, .027, .063], [.125, .14, .211], [.56, 0, 0]);
  add(head, 'oval', coat, [0, -.057, .206], [.101, .105, .193], [.61, 0, 0]);
  add(head, 'oval', cheek, [0, -.149, .324], [.103, .076, .103], [.275, 0, 0]);
  add(head, 'oval', blaze, [0, .045, .248], [.021, .012, .122], [.56, 0, 0]);
  add(head, 'oval', hair, [.013, .143, .037], [.057, .041, .098], [.62, 0, .16]);
  add(head, 'ring', leather, [0, -.117, .283], [.105, .085, .105], [.36, 0, 0]);

  const tail = pivot(body, 'Horse tail', 0, 1.345, -.848);
  add(tail, 'oval', hair, [0, -.14, -.165], [.085, .244, .082], [.66, 0, 0]);
  add(tail, 'oval', hair, [.021, -.405, -.28], [.068, .287, .087], [.235, 0, .12]);
  add(tail, 'oval', hair, [-.023, -.519, -.321], [.046, .222, .06], [.24, 0, -.12]);

  const legs = [];
  for (const side of [-1, 1]) {
    add(head, 'cone', coat, [side * .079, .188, -.018], [.049, .205, .047], [.09, 0, -side * .33]);
    add(head, 'cone', cheek, [side * .084, .192, .013], [.028, .128, .028], [.09, 0, -side * .33]);
    add(head, 'oval', eye, [side * .111, .065, .102], [.024, .023, .027]);
    add(head, 'oval', eye, [side * .08, -.132, .385], [.014, .013, .019], [0, -side * .29, 0]);
    add(head, 'oval', leather, [side * .103, -.027, .15], [.018, .016, .163], [.58, 0, 0]);
    add(head, 'oval', brass, [side * .116, -.096, .252], [.018, .027, .027]);
    add(body, 'box', leather, [side * .281, 1.4, -.04], [.023, .202, .035], [0, 0, side * .75]);
    add(body, 'box', leather, [side * .353, 1.241, -.04], [.026, .198, .035], [0, 0, side * .10]);
    add(body, 'ring', brass, [side * .362, 1.098, -.04], [.083, .064, .092], [0, Math.PI / 2, 0]);

    for (const fore of [true, false]) {
      const hip = pivot(body, 'Horse leg', side * (fore ? .211 : .222), 1.147, fore ? .493 : -.566);
      add(hip, 'oval', coat, [0, -.166, fore ? .006 : -.04], [fore ? .102 : .155, .317, fore ? .127 : .179],
        [fore ? -.08 : -.22, 0, 0]);
      add(hip, 'tube', cheek, [0, -.426, fore ? .009 : -.12], [.069, .294, .079], [fore ? .00 : .29, 0, 0]);
      const ankle = pivot(hip, 'Horse lower leg', 0, -.548, fore ? .009 : -.16);
      add(ankle, 'tube', cheek, [0, -.244, fore ? .014 : .081], [.048, .498, .055], [fore ? -.025 : -.275, 0, 0]);
      add(ankle, 'oval', hoof, [0, -.542, fore ? .038 : .169], [.069, .064, .098]);
      const diagonal = (side < 0) === fore;
      const walkOffset = fore ? (side < 0 ? 0 : Math.PI) : (side < 0 ? 1.5 * Math.PI : .5 * Math.PI);
      const runOffset = diagonal ? (fore ? 0 : circle) : Math.PI;
      legs.push({ hip, ankle, walkOffset, runOffset });
    }
  }

  // One mesh per material on each joint keeps the small details in the same draw calls.
  for (const [parent, materials] of batches) {
    for (const [material, pieces] of materials) {
      const geometry = pieces.length === 1 ? pieces[0] : mergeGeometries(pieces);
      if (pieces.length > 1) for (const piece of pieces) piece.dispose();
      const mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
    }
  }
  for (const shape of Object.values(shapes)) shape.dispose();

  let phase = 0;
  let idle = 0;
  return {
    root,
    saddleHeight,
    animate(dt, speed, reducedMotion) {
      const amount = reducedMotion ? 0 : Math.min(1, speed / 1.2);
      const run = THREE.MathUtils.smoothstep(speed, 3.5, 8);
      if (!reducedMotion) {
        phase = (phase + dt * (3.1 + speed * 1.28)) % circle;
        idle = (idle + dt * 1.8) % circle;
      }
      body.position.y = amount * (.017 + run * .016) * Math.sin(phase * 2);
      neck.rotation.x = amount * (.036 + run * .03) * Math.sin(phase) + (reducedMotion ? 0 : .025 * Math.sin(idle));
      head.rotation.z = reducedMotion ? 0 : .018 * Math.sin(idle);
      tail.rotation.y = reducedMotion ? 0 : (.10 + amount * .08) * Math.sin(idle + phase * amount);
      const stride = (.235 + run * .17) * amount;
      for (const { hip, ankle, walkOffset, runOffset } of legs) {
        const step = phase + THREE.MathUtils.lerp(walkOffset, runOffset, run);
        hip.rotation.x = Math.sin(step) * stride;
        ankle.rotation.x = Math.max(0, Math.cos(step)) * stride * 1.42;
      }
    }
  };
}
