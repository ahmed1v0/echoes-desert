import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { groundHeight } from './world.js';

export function createCampScene(parent, makeHearth) {
  const wood = new THREE.MeshStandardMaterial({ color: 0x79523b, roughness: .95 });
  const poles = new THREE.MeshStandardMaterial({ color: 0xb48a63, roughness: .96 });
  const blackCloth = new THREE.MeshStandardMaterial({ color: 0x372b28, side: THREE.DoubleSide, roughness: 1 });
  const stripe = new THREE.MeshStandardMaterial({ color: 0x947355, side: THREE.DoubleSide, roughness: 1 });
  const leather = new THREE.MeshStandardMaterial({ color: 0x984f39, roughness: 1 });
  const clay = new THREE.MeshStandardMaterial({ color: 0xb46d4c, roughness: .91 });
  const iron = new THREE.MeshStandardMaterial({ color: 0x36383a, roughness: .62 });
  const wool = new THREE.MeshStandardMaterial({ color: 0xe1cdae, roughness: 1 });
  const goatCoat = new THREE.MeshStandardMaterial({ color: 0x5b4438, roughness: 1 });
  const seedlings = new THREE.MeshStandardMaterial({ color: 0x708b53, roughness: 1 });
  const allowed = new THREE.MeshBasicMaterial({ color: 0x9cdbad, transparent: true, opacity: .58, depthWrite: false });
  const denied = new THREE.MeshBasicMaterial({ color: 0xf08865, transparent: true, opacity: .56, depthWrite: false });
  const penRadius = 2.84;
  const templates = new Map();
  const models = new Map();
  const herd = new Map();
  const prototypeRoot = new THREE.Group();
  prototypeRoot.visible = false;
  parent.add(prototypeRoot);

  function box(root, material, x, y, z, width, height, depth, tilt = 0) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), material);
    mesh.position.set(x, y, z);
    mesh.rotation.x = tilt;
    root.add(mesh);
  }

  function geometry(root, material, shape, x, y, z) {
    const mesh = new THREE.Mesh(shape, material);
    mesh.position.set(x, y, z);
    root.add(mesh);
  }

  function template(type) {
    if (templates.has(type)) return templates.get(type);
    const raw = new THREE.Group();
    if (type === 'tent') {
      for (const x of [-2.33, 0, 2.33]) {
        box(raw, poles, x, .88, 1.69, .105, 2.28, .105);
        box(raw, poles, x, .64, -1.69, .105, 1.71, .105);
      }
      box(raw, blackCloth, 0, 1.75, 0, 5, .055, 3.65, .16);
      box(raw, blackCloth, 0, .77, -1.74, 4.8, 1.63, .06);
      box(raw, blackCloth, -2.35, .74, -.52, .06, 1.42, 2.38);
      for (const z of [-1.4, -.6, .20, 1]) box(raw, stripe, 0, 1.786 + z * .16, z, 4.99, .025, .12, .16);
      for (const y of [.40, .57, .74]) box(raw, stripe, 0, y, -1.77, 4.81, .036, .028);
    } else if (type === 'pen') {
      for (const x of [-penRadius, 0, penRadius]) {
        box(raw, poles, x, .33, -penRadius, .15, 1.32, .15);
        if (x) box(raw, poles, x, .33, penRadius, .15, 1.32, .15);
      }
      for (const x of [-.92, .92]) box(raw, poles, x, .37, penRadius, .15, 1.39, .15);
      for (const y of [.36, .73]) {
        box(raw, wood, 0, y, -penRadius, 5.67, .11, .1);
        for (const x of [-penRadius, penRadius]) {
          box(raw, wood, x, y, 0, .11, .11, 5.67);
          box(raw, wood, x * .66, y, penRadius, 1.92, .11, .1);
        }
      }
      box(raw, wood, 0, .10, -1.95, 1.34, .27, .42);
    } else if (type === 'bed') {
      box(raw, leather, 0, .045, 0, 1.19, .09, 2.13);
      for (const z of [-.86, -.76, .74, .87]) box(raw, stripe, 0, .09, z, 1.17, .018, .05);
      box(raw, wool, 0, .14, -.8, .72, .12, .37);
    } else if (type === 'cistern') {
      geometry(raw, clay, new THREE.LatheGeometry([
        new THREE.Vector2(.03, 0), new THREE.Vector2(.43, .055), new THREE.Vector2(.57, .55),
        new THREE.Vector2(.43, .99), new THREE.Vector2(.29, 1.08), new THREE.Vector2(.32, 1.17)
      ], 12), 0, 0, 0);
      geometry(raw, wood, new THREE.CylinderGeometry(.37, .34, .08, 12), 0, 1.17, 0);
    } else if (type === 'store' || type === 'bench') {
      const bench = type === 'bench';
      const width = bench ? 1.95 : 1.42;
      if (!bench) box(raw, wood, 0, .36, 0, width, .65, 1.13);
      else for (const x of [-.79, .79]) for (const z of [-.44, .44]) box(raw, wood, x, .35, z, .15, .95, .15);
      box(raw, poles, 0, .76, 0, width, .18, 1.2);
      box(raw, iron, 0, bench ? .90 : .57, bench ? .14 : .58, bench ? .48 : .19, .11, bench ? .26 : .04);
    } else if (type === 'lookout') {
      box(raw, poles, 0, 1.56, -1.29, 2.45, .15, 2.92);
      box(raw, poles, 0, .78, 1.47, 2.24, .16, 2.83, -.54);
      for (const x of [-1.16, 1.16]) {
        for (const z of [-2.6, -.01]) box(raw, wood, x, 1.16, z, .12, 2.8, .12);
        box(raw, wood, x, 2.36, -1.29, .11, .1, 2.69);
      }
      box(raw, wood, 0, 2.36, -2.62, 2.45, .1, .11);
    } else if (type === 'plot') {
      box(raw, clay, 0, .055, 0, 1.95, .18, 2.30);
      for (const x of [-.9, .9]) box(raw, poles, x, .14, 0, .13, .24, 2.34);
      for (const z of [-1.15, 1.15]) box(raw, poles, 0, .14, z, 1.90, .24, .13);
    } else if (type === 'market') {
      for (const x of [-1.92, 1.92]) for (const z of [-1.26, 1.26]) box(raw, poles, x, .97, z, .13, 2.24, .13);
      box(raw, leather, 0, 2.02, 0, 4.17, .065, 2.97, .06);
      box(raw, poles, 0, .64, -.76, 2.7, .15, .66);
      for (const x of [-1.16, 1.16]) box(raw, wood, x, .26, -.76, .15, .64, .49);
    }
    const result = new THREE.Group();
    const byMaterial = new Map();
    for (const mesh of raw.children) {
      mesh.updateMatrix();
      let geometry = mesh.geometry;
      if (geometry.index) {
        geometry = geometry.toNonIndexed();
        mesh.geometry.dispose();
      }
      geometry.applyMatrix4(mesh.matrix);
      if (!byMaterial.has(mesh.material)) byMaterial.set(mesh.material, []);
      byMaterial.get(mesh.material).push(geometry);
    }
    for (const [material, geometries] of byMaterial) {
      result.add(new THREE.Mesh(mergeGeometries(geometries), material));
      for (const value of geometries) value.dispose();
    }
    prototypeRoot.add(result);
    templates.set(type, result);
    return result;
  }

  const preview = new THREE.Group();
  parent.add(preview);
  // Keep preview materials reachable for disposal even when no template is active.
  const palette = new THREE.Mesh(new THREE.BufferGeometry(), [allowed, denied]);
  palette.visible = false;
  preview.add(palette);
  const firePrototype = makeHearth();
  prototypeRoot.add(firePrototype.base);
  const seedShape = new THREE.ConeGeometry(.13, .49, 5);
  geometry(prototypeRoot, seedlings, seedShape, 0, 0, 0);
  let previewShape;
  let previewType;
  function showPreview(candidate, valid) {
    preview.visible = Boolean(candidate);
    if (!candidate) return;
    if (candidate.type !== previewType) {
      if (previewShape) preview.remove(previewShape);
      previewShape = (candidate.type === 'fire' ? firePrototype.base : template(candidate.type)).clone(true);
      preview.add(previewShape);
      previewType = candidate.type;
    }
    previewShape.traverse(node => { if (node.isMesh) node.material = valid ? allowed : denied; });
    preview.position.set(candidate.x, groundHeight(candidate.x, candidate.z) + .015, candidate.z);
    preview.rotation.y = candidate.angle;
  }

  function updateBuilding(building, state) {
    let model = models.get(building.id);
    if (!model) {
      model = building.type === 'fire' ? makeHearth() : { base: template(building.type).clone(true) };
      if (building.type === 'plot') {
        model.crop = new THREE.Group();
        for (const x of [-.58, 0, .58]) for (const z of [-.68, 0, .68]) {
          geometry(model.crop, seedlings, seedShape, x, .31, z);
        }
        model.base.add(model.crop);
      }
      model.base.position.set(building.x, groundHeight(building.x, building.z), building.z);
      model.base.rotation.y = building.angle;
      parent.add(model.base);
      models.set(building.id, model);
    }
    if (model.fire) model.fire.visible = (state.fires[building.id]?.until ?? 0) > state.time;
    if (model.crop) {
      const remaining = (state.plots[building.id] ?? 0) - state.time;
      model.crop.visible = Object.hasOwn(state.plots, building.id);
      model.crop.scale.y = 1 - Math.max(0, remaining) / 70;
    }
  }

  const rounded = new THREE.SphereGeometry(1, 8, 5);
  const shin = new THREE.CylinderGeometry(.052, .04, .39, 5);
  const horn = new THREE.ConeGeometry(.062, .27, 5);
  geometry(prototypeRoot, goatCoat, rounded, 0, 0, 0);
  geometry(prototypeRoot, goatCoat, shin, 0, 0, 0);
  geometry(prototypeRoot, iron, horn, 0, 0, 0);
  function updateAnimal(animal, time, motion) {
    let model = herd.get(animal.id);
    if (!model) {
      const root = new THREE.Group();
      const sheep = animal.kind === 'sheep';
      const body = new THREE.Mesh(rounded, sheep ? wool : goatCoat);
      body.position.y = .59;
      body.scale.set(sheep ? .36 : .28, .32, .52);
      const face = new THREE.Mesh(rounded, goatCoat);
      face.position.set(0, .80, .46);
      face.scale.set(.15, .21, .19);
      root.add(body, face);
      const legs = [-1, 1].flatMap(x => [-1, 1].map(z => {
        const leg = new THREE.Mesh(shin, goatCoat);
        leg.position.set(x * .18, .225, z * .28);
        root.add(leg);
        return leg;
      }));
      for (const x of [-1, 1]) {
        const ear = new THREE.Mesh(sheep ? rounded : horn, sheep ? goatCoat : iron);
        if (sheep) ear.scale.set(.14, .054, .05);
        ear.position.set(x * .12, sheep ? .88 : 1.00, .42);
        ear.rotation.x = -.43;
        ear.rotation.z = x * -.30;
        root.add(ear);
      }
      parent.add(root);
      model = { root, legs, face };
      herd.set(animal.id, model);
    }
    model.root.visible = true;
    model.root.rotation.y = animal.facing;
    model.root.position.set(animal.x, groundHeight(animal.x, animal.z), animal.z);
    model.face.rotation.x = motion && !animal.moving ? Math.max(0, Math.sin(time * 2 + animal.id)) * .6 : 0;
    for (const [index, leg] of model.legs.entries()) {
      leg.rotation.x = motion && animal.moving ? Math.sin(time * 12 + animal.id) * (index === 0 || index === 3 ? .54 : -.54) : 0;
    }
  }

  return {
    showPreview,
    update(state, motion, player) {
      if (herd.size !== state.livestock.length) for (const [id, model] of herd) {
        if (state.livestock.some(animal => animal.id === id)) continue;
        // The hidden templates own the shared geometry.
        parent.remove(model.root);
        herd.delete(id);
      }
      for (const building of state.buildings) updateBuilding(building, state);
      for (const animal of state.livestock) {
        const existing = herd.get(animal.id);
        if (Math.hypot(animal.x - player.x, animal.z - player.z) >= 85) {
          if (existing) existing.root.visible = false;
          continue;
        }
        updateAnimal(animal, state.time, motion);
      }
    }
  };
}
