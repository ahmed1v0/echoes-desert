import * as THREE from 'three';
import sites from '../data/echoes.json';
import { groundHeight } from './world.js';

export function nearbyEcho(position) {
  return sites.find(({ position: [x, z] }) => (position.x - x) ** 2 + (position.z - z) ** 2 < 2.6 ** 2);
}

const trailMarkers = [[3.9, 2.6], [14, -18], [1.3, -56], [-.7, -80.4]];

export function addEchoMarkers(scene, { sandstone, scarf }) {
  const stones = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), sandstone,
    sites.length * 3 + trailMarkers.length * 2);
  const stakes = new THREE.InstancedMesh(new THREE.CylinderGeometry(.035, .05, .94, 5), sandstone, sites.length);
  const ribbons = new THREE.InstancedMesh(new THREE.PlaneGeometry(.62, .36), scarf, sites.length);
  ribbons.name = 'Echo flags';
  ribbons.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const ribbonPoses = [];
  const marker = new THREE.Object3D();
  let stoneIndex = 0;

  function stone(x, z, height, scale, turn) {
    marker.position.set(x, groundHeight(x, z) + height, z);
    marker.rotation.set(.07, turn, .08);
    marker.scale.set(...scale);
    marker.updateMatrix();
    stones.setMatrixAt(stoneIndex++, marker.matrix);
  }

  sites.forEach(({ position: [x, z] }, index) => {
    const turn = -.36 + index * .77;
    const y = groundHeight(x, z);
    stone(x - .18, z + .15, .12, [.52, .19, .38], turn);
    stone(x + .08, z + .11, .27, [.30, .14, .23], turn + .8);
    stone(x + .13, z + .09, .42, [.18, .11, .15], turn + 1.4);
    marker.scale.setScalar(1);
    marker.position.set(x, y + .51, z);
    marker.rotation.set(0, turn, .08);
    marker.updateMatrix();
    stakes.setMatrixAt(index, marker.matrix);
    marker.position.set(x + Math.cos(turn) * .27, y + .84, z - Math.sin(turn) * .27);
    marker.rotation.z = -.20;
    marker.updateMatrix();
    ribbons.setMatrixAt(index, marker.matrix);
    ribbonPoses.push({ position: marker.position.clone(), turn });
  });

  trailMarkers.forEach(([x, z], index) => {
    stone(x, z, .12, [.33, .18, .28], index);
    stone(x - .03, z + .04, .31, [.21, .13, .16], index + .9);
  });
  stones.receiveShadow = true;
  ribbons.computeBoundingSphere();
  ribbons.boundingSphere.radius += .12;
  scene.add(stones, stakes, ribbons);

  let windTime = 0;
  return dt => {
    windTime += dt;
    marker.scale.setScalar(1);
    for (let index = 0; index < ribbonPoses.length; index++) {
      const { position, turn } = ribbonPoses[index];
      const breeze = windTime * 2.25 + index * 1.83;
      marker.position.copy(position);
      marker.rotation.set(.06 * Math.sin(breeze * 1.4), turn, -.20 + .08 * Math.sin(breeze));
      marker.updateMatrix();
      ribbons.setMatrixAt(index, marker.matrix);
    }
    ribbons.instanceMatrix.needsUpdate = true;
  };
}
