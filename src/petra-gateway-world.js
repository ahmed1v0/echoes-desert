import * as THREE from 'three';

export function createPetraGateway(parent, gateway, groundHeight, sandstone, addTrail = false) {
  const [x, z] = gateway.position;
  const root = new THREE.Group();
  root.name = 'Hidden Petra passage';
  root.position.set(x, groundHeight(x, z), z);
  root.rotation.y = gateway.angle;
  parent.add(root);

  const entrance = [
    [-.85, .84, 0, .61, 1.08, .62], [.88, .81, -.08, .59, 1.05, .55],
    [.05, 1.89, -.08, 1.28, .31, .64], [-1.18, .31, -.13, .71, .48, .68],
    [1.26, .45, -.23, .62, .64, .64]
  ];
  if (addTrail) {
    for (const [offsetX, offsetZ] of [[1.85, 2.15], [2.6, 4.35], [3.7, 6.25]]) {
      const rise = groundHeight(x + offsetX, z + offsetZ) - root.position.y;
      entrance.push([offsetX, rise + .13, offsetZ, .23, .20, .21],
        [offsetX + .035, rise + .32, offsetZ, .15, .13, .16]);
    }
  }
  const stone = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1), sandstone, entrance.length);
  const transform = new THREE.Object3D();
  entrance.forEach(([px, py, pz, sx, sy, sz], index) => {
    transform.position.set(px, py, pz);
    transform.scale.set(sx, sy, sz);
    transform.rotation.y = index * .37;
    transform.updateMatrix();
    stone.setMatrixAt(index, transform.matrix);
  });
  const hollow = new THREE.Mesh(new THREE.BoxGeometry(1.42, 1.65, .13),
    new THREE.MeshBasicMaterial({ color: '#21171a' }));
  hollow.position.set(0, .83, -.39);
  root.add(stone, hollow);
  return root;
}
