import * as THREE from 'three';
import { raceGates, raceObstacles, raceSpawn } from './race.js';
import { groundHeight } from './world.js';

export function createRaceWorld(scene, sandstone) {
  const root = new THREE.Group();
  root.name = 'Race course';
  const poles = new THREE.CylinderGeometry(.1, .14, 2.75, 7);
  const cap = new THREE.SphereGeometry(.22, 10, 6);
  const base = new THREE.CylinderGeometry(.35, .5, .27, 7);
  const tape = new THREE.BoxGeometry(5.4, .52, .12);
  const rock = new THREE.DodecahedronGeometry(1, 0).scale(1.4, .85, 1.15);
  const timber = new THREE.MeshStandardMaterial({ color: '#57392b', roughness: .86 });
  const barrier = new THREE.MeshStandardMaterial({ color: '#dc926b', roughness: .9 });

  function place(parent, geometry, material, x, y, z) {
    const mesh = new THREE.Mesh(geometry, material);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  const markers = raceGates.map(([x, z], index) => {
    const [previousX, previousZ] = raceGates[index - 1] ?? raceSpawn;
    const gate = new THREE.Group();
    gate.rotation.y = Math.atan2(x - previousX, z - previousZ);
    gate.position.set(x, groundHeight(x, z), z);
    root.add(gate);
    const signal = new THREE.MeshStandardMaterial({ color: '#6c4f51', emissive: '#c77727', emissiveIntensity: 0 });
    place(gate, tape, signal, 0, 2.72, 0);
    for (const side of [-2.7, 2.7]) {
      place(gate, poles, timber, side, 1.38, 0);
      place(gate, base, sandstone, side, .18, 0);
      place(gate, cap, signal, side, 3.06, 0);
    }
    return signal;
  });
  for (const [x, z] of raceObstacles) {
    const y = groundHeight(x, z);
    place(root, rock, sandstone, x, y + .44, z).castShadow = true;
    place(root, rock, barrier, x + .55, y + .78, z).scale.setScalar(.48);
  }
  root.visible = false;
  scene.add(root);
  return {
    root,
    update(race) {
      root.visible = race?.result === 'running';
      if (!root.visible) return;
      for (const [index, signal] of markers.entries()) {
        signal.color.set(index === race.gate ? '#ffe197' : index < race.gate ? '#789587' : '#6c4f51');
        signal.emissiveIntensity = index === race.gate ? .7 : 0;
      }
    }
  };
}
