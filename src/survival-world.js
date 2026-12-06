import * as THREE from 'three';
import { groundHeight } from './world.js';
import { resources } from './survival.js';

export function createSurvivalWorld(scene) {
  const group = new THREE.Group();
  group.name = 'desert-survival';
  scene.add(group);
  const rock = new THREE.DodecahedronGeometry(.38, 0);
  const branch = new THREE.CylinderGeometry(.055, .085, .87, 5);
  const leaf = new THREE.ConeGeometry(.11, .54, 4);
  const colors = Object.fromEntries(Object.entries({
    wood: 0x795139, stone: 0xb8a793, fiber: 0xa5ba70, dates: 0x9c5142, water: 0x319998
  }).map(([id, color]) => [id, new THREE.MeshStandardMaterial({ color, roughness: .85 })]));
  const rim = new THREE.MeshStandardMaterial({ color: 0xa88467, roughness: .95 });
  const basin = new THREE.CylinderGeometry(.65, .55, .25, 11);
  const water = new THREE.CircleGeometry(.54, 11);
  const resourceMeshes = new Map();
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
      for (let i = 0; i < 7; i++) {
        const edge = new THREE.Mesh(rock, rim);
        edge.position.set(Math.sin(i * .898) * .64, .14, Math.cos(i * .898) * .64);
        edge.scale.set(.5, .49, .63);
        marker.add(edge);
      }
      continue;
    }
    for (let i = 0; i < 4; i++) {
      const geometry = site.item === 'wood' ? branch : site.item === 'fiber' ? leaf : rock;
      const mesh = new THREE.Mesh(geometry, colors[site.item]);
      mesh.position.set(Math.sin(i * 2.4) * .4, .15, Math.cos(i * 2.4) * .4);
      mesh.rotation.set(site.item === 'wood' ? Math.PI * .43 : .4, i * 2.4, .30);
      if (site.item === 'dates') mesh.scale.setScalar(.5);
      marker.add(mesh);
    }
  }
  return {
    group,
    update(state) {
      for (const site of resources) resourceMeshes.get(site.id).visible = (state.gathered[site.id] ?? 0) <= state.time;
    }
  };
}
