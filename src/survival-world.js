import * as THREE from 'three';
import { groundHeight } from './world.js';
import { resources, waterSource } from './survival.js';
import { hearth } from './survival-hunt.js';

export function createSurvivalWorld(scene) {
  const group = new THREE.Group();
  group.name = 'desert-survival';
  scene.add(group);
  const rock = new THREE.DodecahedronGeometry(.38, 0);
  const branch = new THREE.CylinderGeometry(.055, .085, .87, 5);
  const leaf = new THREE.ConeGeometry(.11, .54, 4);
  const colors = Object.fromEntries(Object.entries({
    wood: 0x795139, stone: 0xb8a793, fiber: 0xa5ba70, dates: 0x9c5142, water: 0x319998, herbs: 0x648742,
    clay: 0xba6d55, metal: 0x637783
  }).map(([id, color]) => [id, new THREE.MeshStandardMaterial({ color, roughness: .85 })]));
  const rim = new THREE.MeshStandardMaterial({ color: 0xa88467, roughness: .95 });
  const basin = new THREE.CylinderGeometry(.65, .55, .25, 11);
  const water = new THREE.CircleGeometry(.54, 11);
  const resourceMeshes = new Map();
  const waterSurfaces = new Map();
  const targetRing = new THREE.Mesh(new THREE.RingGeometry(.63, .685, 28),
    new THREE.MeshBasicMaterial({ color: 0xf4c694, transparent: true, opacity: .8, depthWrite: false, side: THREE.DoubleSide }));
  targetRing.rotation.x = -Math.PI / 2;
  targetRing.visible = false;
  group.add(targetRing);
  for (const site of resources) {
    const marker = new THREE.Group();
    marker.position.set(site.x, groundHeight(site.x, site.z), site.z);
    group.add(marker);
    resourceMeshes.set(site.id, marker);
    if (site.item === 'water') {
      const base = new THREE.Mesh(basin, rim);
      base.position.y = .10;
      const surface = new THREE.Mesh(water, colors.water);
      surface.rotation.x = -Math.PI / 2;
      surface.position.y = .23;
      marker.add(base, surface);
      waterSurfaces.set(site.id, surface);
      for (let i = 0; i < 7; i++) {
        const edge = new THREE.Mesh(rock, rim);
        edge.position.set(Math.sin(i * .898) * .64, .14, Math.cos(i * .898) * .64);
        edge.scale.set(.5, .49, .63);
        marker.add(edge);
      }
      continue;
    }
    for (let i = 0; i < 4; i++) {
      const geometry = site.item === 'wood' ? branch : ['fiber', 'herbs'].includes(site.item) ? leaf : rock;
      const mesh = new THREE.Mesh(geometry, colors[site.item]);
      mesh.position.set(Math.sin(i * 2.4) * .4, .15, Math.cos(i * 2.4) * .4);
      mesh.rotation.set(site.item === 'wood' ? Math.PI * .43 : .4, i * 2.4, .30);
      if (site.item === 'dates') mesh.scale.setScalar(.5);
      marker.add(mesh);
    }
  }
  const flames = new THREE.ConeGeometry(.25, .67, 5);
  const flameMaterial = new THREE.MeshBasicMaterial({ color: 0xffa247 });
  const coals = new THREE.MeshStandardMaterial({ color: 0x342625, roughness: 1 });
  const pot = new THREE.CylinderGeometry(.31, .24, .28, 10, 1, true);
  function makeHearth() {
    const base = new THREE.Group();
    for (let i = 0; i < 7; i++) {
      const edge = new THREE.Mesh(rock, rim);
      edge.position.set(Math.sin(i * .898) * .58, .10, Math.cos(i * .898) * .58);
      edge.scale.set(.55, .42, .58);
      base.add(edge);
    }
    for (let i = 0; i < 3; i++) {
      const log = new THREE.Mesh(branch, coals);
      log.rotation.set(Math.PI / 2, 0, i * 1.04);
      log.position.y = .095 + i * .033;
      base.add(log);
    }
    const fire = new THREE.Mesh(flames, flameMaterial);
    fire.position.y = .38;
    fire.visible = false;
    const kettle = new THREE.Mesh(pot, coals);
    kettle.position.set(.65, .14, -.30);
    base.add(fire, kettle);
    return { base, fire };
  }
  const trailFire = makeHearth();
  trailFire.base.position.set(hearth.x, groundHeight(hearth.x, hearth.z), hearth.z);
  group.add(trailFire.base);

  const body = new THREE.SphereGeometry(1, 8, 5);
  const wing = new THREE.ConeGeometry(.32, .75, 4);
  const plumage = Object.fromEntries(Object.entries({
    sandgrouse: 0xba9365, houbara: 0xc0a489, quail: 0x9c7650, pigeon: 0x7c8893
  }).map(([kind, color]) => [kind, new THREE.MeshStandardMaterial({ color, roughness: 1 })]));
  const beak = new THREE.ConeGeometry(.047, .16, 5);
  const birdMeshes = new Map();
  function renderBird(bird, time, motion) {
    let model = birdMeshes.get(bird.id);
    if (!model) {
      const root = new THREE.Group();
      const torso = new THREE.Mesh(body, plumage[bird.kind]);
      torso.scale.set(.19, .21, .35);
      torso.position.y = .27;
      const head = new THREE.Mesh(body, plumage[bird.kind]);
      head.scale.set(.095, .13, .10);
      head.position.set(0, .41, .29);
      const bill = new THREE.Mesh(beak, coals);
      bill.rotation.x = Math.PI / 2;
      bill.position.set(0, .40, .44);
      const wings = [-1, 1].map(side => {
        const pivot = new THREE.Group();
        const mesh = new THREE.Mesh(wing, plumage[bird.kind]);
        mesh.position.set(side * .37, 0, -.05);
        mesh.rotation.z = side * -Math.PI / 2;
        mesh.scale.set(1, 1, .225);
        pivot.position.set(side * .12, .29, 0);
        pivot.add(mesh);
        root.add(pivot);
        return pivot;
      });
      root.add(torso, head, bill);
      root.scale.setScalar(bird.kind === 'houbara' ? 1.55 : bird.kind === 'quail' ? .81 : 1.05);
      group.add(root);
      model = { root, wings, head, bill };
      birdMeshes.set(bird.id, model);
    }
    const { root, wings, head, bill } = model;
    root.visible = bird.mode !== 'taken';
    root.position.set(bird.x, groundHeight(bird.x, bird.z) + bird.height, bird.z);
    root.rotation.set(bird.mode === 'down' ? .94 : 0, bird.facing, bird.mode === 'down' ? .65 : 0, 'YXZ');
    const flap = bird.height > .2 ? (motion ? Math.sin(time * 21 + bird.id) * .68 : .12) : -1.22;
    wings[0].rotation.z = -flap;
    wings[1].rotation.z = flap;
    const bob = motion && bird.mode === 'feeding' ? Math.max(0, Math.sin(time * 4 + bird.id)) * .13 : 0;
    head.position.y = .41 - bob;
    bill.position.y = .40 - bob;
  }
  return {
    group,
    makeHearth,
    highlight(site) {
      targetRing.visible = Boolean(site);
      if (!site) return;
      targetRing.scale.setScalar(site.item === 'water' ? 1.3 : 1);
      targetRing.position.copy(resourceMeshes.get(site.id).position);
      targetRing.position.y += .16;
    },
    update(state) {
      for (const site of resources) {
        if (site.item === 'water') waterSurfaces.get(site.id).visible = waterSource(state, site.id).remaining > 0;
        else resourceMeshes.get(site.id).visible = (state.gathered[site.id] ?? 0) <= state.time;
      }
    },
    animate(state, birds, motion) {
      trailFire.fire.visible = (state.fires[hearth.id]?.until ?? 0) > state.time;
      trailFire.fire.scale.y = motion ? 1 + Math.sin(state.time * 16) * .19 : 1;
      for (const bird of birds) renderBird(bird, state.time, motion);
    }
  };
}
