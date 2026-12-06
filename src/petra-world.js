import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { canWalkPetra, gorge, petraGround, surveyCache, surveyMarks, surveyor, surveyTable } from './petra.js';

function canyonWalls() {
  const points = [];
  const colors = [];
  const layers = ['#874c45', '#b36a57', '#95554a', '#c18168', '#9e5e52', '#cc9177'];
  const point = (side, z, row) => {
    const { center, width } = gorge(z);
    const cut = Math.sin(z * .3 + row * 1.2 + side) * (.24 + row * .27);
    return [center + side * (width + cut + row * .34), row * (4 + .34 * Math.sin(z * .15 + side)) - .15, z];
  };
  for (const side of [-1, 1]) {
    for (let z = -51; z < 24; z += 3) {
      for (let row = 0; row < layers.length; row++) {
        const a = point(side, z, row);
        const b = point(side, z + 3, row);
        const c = point(side, z + 3, row + 1);
        const d = point(side, z, row + 1);
        points.push(...a, ...b, ...d, ...b, ...c, ...d);
        const tint = new THREE.Color(layers[row]).multiplyScalar(1 + .11 * Math.sin(z * .29 + row + side));
        for (let corner = 0; corner < 6; corner++) colors.push(tint.r, tint.g, tint.b);
      }
    }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return geometry;
}

export function createPetraWorld(scene, materials, guide) {
  const root = new THREE.Group();
  root.name = 'Petra';
  const cameraMeshes = [];
  const sandstone = new THREE.MeshStandardMaterial({ color: '#be7f65', roughness: .93 });
  const carved = new THREE.MeshStandardMaterial({ color: '#dea185', roughness: .91 });
  const shade = new THREE.MeshStandardMaterial({ color: '#6e433b', roughness: 1 });
  const dark = new THREE.MeshBasicMaterial({ color: '#241923' });
  const groups = new Map();

  function addMesh(geometry, material, parent, collision = false) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.receiveShadow = true;
    mesh.castShadow = collision;
    parent.add(mesh);
    if (collision) cameraMeshes.push(mesh);
    return mesh;
  }

  function carve(geometry, material, x, y, z) {
    geometry.translate(x, y, z);
    const part = geometry.index ? geometry.toNonIndexed() : geometry;
    if (geometry !== part) geometry.dispose();
    if (!groups.has(material)) groups.set(material, []);
    groups.get(material).push(part);
  }
  const block = (material, x, y, z, w, h, d) => carve(new THREE.BoxGeometry(w, h, d), material, x, y, z);
  const shaft = (material, x, y, z, a, b, h, sides = 12) =>
    carve(new THREE.CylinderGeometry(a, b, h, sides), material, x, y, z);

  function pediment(x, y, z, width, height) {
    const outline = new THREE.Shape();
    outline.moveTo(-width * .5, 0);
    outline.lineTo(0, height);
    outline.lineTo(width * .5, 0);
    outline.closePath();
    carve(new THREE.ExtrudeGeometry(outline, { depth: .55, bevelEnabled: false }), carved, x, y, z);
  }

  const floor = new THREE.PlaneGeometry(55, 82, 44, 64).rotateX(-Math.PI / 2).translate(0, 0, -15);
  const positions = floor.getAttribute('position');
  for (let i = 0; i < positions.count; i++) positions.setY(i, petraGround(positions.getX(i), positions.getZ(i)));
  floor.computeVertexNormals();
  addMesh(floor, materials.ground, root, true).castShadow = false;
  addMesh(canyonWalls(), new THREE.MeshStandardMaterial({
    vertexColors: true, side: THREE.DoubleSide, roughness: 1
  }), root, true);

  // Rock-cut facade with a six-column lower order, broken upper pediment, tholos and urn.
  const cliff = materials.sandstone;
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * 5.1;
    const h = 29 + 3.7 * Math.sin(i * 2) + 2 * Math.cos(i);
    const depth = Math.abs(x) < 17 ? 4.4 : 5.8;
    const buttress = new THREE.DodecahedronGeometry(1, 0).scale(6.4, h * .7, depth);
    carve(buttress, cliff, x, h * .47, -51.8 + 1.1 * Math.cos(i * 2.1));
  }
  block(sandstone, 0, 11.2, -47.25, 23.5, 22.4, 4.2);
  for (let step = 0; step < 4; step++) {
    block(carved, 0, .17 + .33 * step, -44.7 - step * .32, 23 - .7 * step, .34, 2.7);
  }
  block(dark, 0, 3.52, -45.12, 3.7, 5.5, .16);
  for (const x of [-2.05, 2.05]) block(carved, x, 3.9, -44.98, .38, 6.1, .38);
  block(carved, 0, 6.97, -44.96, 4.6, .43, .48);
  for (const x of [-9.6, -6.4, -3.2, 3.2, 6.4, 9.6]) {
    shaft(carved, x, 4.8, -44.38, .39, .52, 6.75);
    block(carved, x, 1.48, -44.38, 1.38, .43, 1.37);
    block(carved, x, 8.12, -44.38, 1.24, .5, 1.28);
  }
  for (const [y, height, width, material] of [
    [8.61, .48, 22.8, carved], [9.07, .54, 22.2, shade], [9.58, .5, 23.3, carved],
    [13.06, .42, 22.8, carved], [13.5, .39, 23.4, sandstone]
  ]) block(material, 0, y, -44.7, width, height, 1.3);
  for (let x = -10; x <= 10; x += 1) block(carved, x, 9.03, -43.98, .29, .35, .17);
  pediment(0, 9.8, -44.45, 15.0, 2.72);
  for (const side of [-1, 1]) {
    block(shade, side * 7.65, 16.5, -45.05, 3.3, 5.45, .22);
    for (const x of [side * 5.6, side * 9.55]) {
      shaft(carved, x, 16.6, -44.6, .28, .39, 6.0);
      block(carved, x, 19.65, -44.6, 1.0, .42, 1.0);
    }
    const wing = new THREE.Shape();
    wing.moveTo(side * 3.6, 20.0);
    wing.lineTo(side * 10.8, 20.0);
    wing.lineTo(side * 10.8, 23.3);
    wing.lineTo(side * 3.6, 20.57);
    wing.closePath();
    carve(new THREE.ExtrudeGeometry(wing, { depth: .65, bevelEnabled: false }), carved, 0, 0, -45);
  }
  shaft(sandstone, 0, 16.61, -44.8, 2.02, 2.02, 6.2, 24);
  for (const x of [-1.6, 1.6]) shaft(carved, x, 16.5, -43.46, .24, .32, 5.55);
  shaft(carved, 0, 19.73, -44.8, 2.32, 2.32, .47, 24);
  shaft(carved, 0, 21.2, -44.8, .34, 2.38, 2.55, 24);
  shaft(shade, 0, 22.8, -44.8, .56, .31, .89);
  shaft(carved, 0, 23.41, -44.8, .39, .59, .35);

  for (let z = -19; z <= 15; z += 2) {
    const { center, width } = gorge(z);
    const x = center - width + .45;
    block(shade, x, .35, z, .4, .23, 2.22);
    block(sandstone, x + .31, .47, z, .22, .18, 2.22);
  }
  block(dark, 15.5, 1.75, -39.1, 5, 3.7, .2);
  for (const x of [13.0, 17.2]) {
    carve(new THREE.DodecahedronGeometry(1, 0).scale(1.28, 2.4, 2.55), cliff, x, 1.52, -37.9);
  }
  carve(new THREE.DodecahedronGeometry(1, 0).scale(3.2, 1.8, 2.4), cliff, 15.4, 3.6, -38);

  for (const [material, parts] of groups) {
    const geometry = mergeGeometries(parts);
    parts.forEach(part => part.dispose());
    addMesh(geometry, material, root, true);
  }

  const researcher = guide.clone(true);
  researcher.position.set(surveyor[0], petraGround(...surveyor), surveyor[1]);
  researcher.rotation.y = .45;
  root.add(researcher);

  const patina = new THREE.MeshStandardMaterial({ color: '#65a999', emissive: '#268c77', emissiveIntensity: .46, roughness: .76 });
  const brass = new THREE.MeshStandardMaterial({ color: '#e4ba65', metalness: .25, roughness: .65 });
  const markers = surveyMarks.map(({ id, position: [x, z] }, index) => {
    const beacon = new THREE.Group();
    beacon.position.set(x, petraGround(x, z), z);
    root.add(beacon);
    addMesh(new THREE.CylinderGeometry(.28, .38, .82, 6), shade, beacon).position.y = .42;
    const emblem = new THREE.CylinderGeometry(.29, .29, .12, index === 1 ? 4 : 12).rotateX(Math.PI / 2);
    addMesh(emblem, patina, beacon).position.y = 1;
    return [id, beacon];
  });
  const table = new THREE.Group();
  table.position.set(surveyTable[0], petraGround(...surveyTable), surveyTable[1]);
  root.add(table);
  addMesh(new THREE.BoxGeometry(1.65, .87, .63), shade, table).position.y = .44;
  for (const x of [-.46, 0, .46]) {
    addMesh(new THREE.CylinderGeometry(.18, .18, .1, 12), brass, table).position.set(x, .94, 0);
  }
  const cache = new THREE.Group();
  cache.position.set(surveyCache[0], petraGround(...surveyCache), surveyCache[1]);
  root.add(cache);
  addMesh(new THREE.BoxGeometry(.86, .54, .62), shade, cache).position.y = .28;
  addMesh(new THREE.BoxGeometry(.93, .15, .69), brass, cache).position.y = .57;
  const lantern = new THREE.PointLight('#ffb154', 12, 5);
  lantern.position.set(.47, 1.13, -.18);
  cache.add(lantern);
  addMesh(new THREE.SphereGeometry(.13, 10, 6), brass, cache).position.copy(lantern.position);

  root.visible = false;
  scene.add(root);
  scene.updateMatrixWorld(true);
  return {
    root, cameraMeshes, groundHeight: petraGround, staticCameraMeshes: true,
    canStand(x, z) {
      return canWalkPetra(x, z) && !(
        z < -35.7 && z > -40 && (Math.abs(x - 13) < .8 || Math.abs(x - 17.2) < .8)
      ) && !(Math.abs(x - surveyTable[0]) < 1.1 && Math.abs(z - surveyTable[1]) < .6);
    },
    update(survey) {
      for (const [id, beacon] of markers) beacon.visible = survey.started && !survey.marks.has(id);
      cache.visible = survey.opened && !survey.complete;
    }
  };
}
