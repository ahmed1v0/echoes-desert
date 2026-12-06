import * as THREE from 'three';
import { groundHeight } from './world.js';
import { activeWildlife, sites } from './survival-expedition.js';

export function createExpeditionScene(parent, fauna) {
  const root = new THREE.Group();
  root.name = 'valley-discoveries';
  parent.add(root);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const rock = new THREE.DodecahedronGeometry(1, 0);
  const oval = new THREE.SphereGeometry(1, 8, 5);
  const leaf = new THREE.ConeGeometry(1, 1, 3);
  const meshParts = new Map();

  function part(geometry, color, x, y, z, sx, sy, sz, angle = 0) {
    const key = geometry.id + ':' + color;
    if (!meshParts.has(key)) meshParts.set(key, { geometry, color, parts: [] });
    meshParts.get(key).parts.push({ x, y: groundHeight(x, z) + y, z, sx, sy, sz, angle });
  }

  function stones(x, z, count, angle = 0) {
    for (let index = 0; index < count; index++) {
      part(rock, 0xb48462, x + Math.cos(angle) * index * .68, .21 + index % 3 * .07,
        z + Math.sin(angle) * index * .68, .55, .43, .45, index * .55);
    }
  }

  function palm(x, z, scale = 1) {
    part(cube, 0x745741, x, 1.36 * scale, z, .24, 2.95 * scale, .24);
    for (let index = 0; index < 7; index++) {
      const angle = index * Math.PI * 2 / 7;
      part(oval, 0x506c48, x + Math.sin(angle) * .56 * scale, 2.86 * scale + index % 2 * .14,
        z + Math.cos(angle) * .56 * scale, .17 * scale, .10 * scale, .91 * scale, angle);
    }
  }

  for (const { id, x, z } of sites) {
    if (id === 'oasis' || id === 'dunes') {
      palm(x - 2.8, z - 2.7, 1.18);
      palm(x + 2, z - 2.95, .88);
      if (id === 'oasis') {
        part(oval, 0x426a63, x + .25, .045, z + .7, 2.5, .13, 1.62, .24);
        for (let index = 0; index < 20; index++) {
          const angle = index * 1.493;
          part(leaf, 0x758b51, x + Math.sin(angle) * 3.1, .28, z + Math.cos(angle) * 2.1,
            .10, .48 + index % 5 * .11, .15, index);
        }
      }
    } else if (id === 'cave') {
      part(rock, 0x885c48, x - 2.4, .95, z - 1.65, 1.1, 2.09, 2.3);
      part(rock, 0x855846, x + 2.35, 1.1, z - 1.6, 1.24, 2.65, 2.6, -1);
      part(rock, 0xa17354, x, 3.18, z - 2, 3.62, 1.06, 2.48, .25);
      part(rock, 0x55382d, x - .3, .93, z - 3.85, 2.6, 2.05, .81, -.2);
    } else if (id === 'post') {
      for (const dx of [-2.7, 2.7]) for (const dz of [-1.8, 1.8]) {
        part(cube, 0xa27d57, x + dx, .93, z + dz, .12, 2.24, .12);
      }
      part(cube, 0x635044, x, 1.95, z, 5.65, .1, 3.9, .12);
      part(cube, 0x966041, x - 2.05, .34, z, .79, .75, 1.2);
      part(oval, 0xb77551, x + 2.12, .38, z - 1.15, .38, .58, .38);
    } else if (id === 'ruins' || id === 'shelter') {
      for (const side of [-1, 1]) for (let index = 0; index < 5; index++) {
        const dx = side * (1 + index * .66);
        stones(x + dx + .5, z - 3, 3, Math.PI * .5);
        part(cube, 0xb28c69, x + dx, .37 + (4 - index) * .11, z - 2.8,
          .70, .69 + (4 - index) * .23, .77, side * .12);
      }
    } else if (id === 'oldCamp') {
      stones(x - 2.2, z - 1.4, 7);
      part(cube, 0x6e4d3c, x + .94, .28, z + .95, .13, .74, .14, .4);
      part(rock, 0x584638, x - .8, .06, z - .08, .78, .12, .65);
    } else {
      for (let index = 0; index < 24; index++) {
        const dx = Math.sin(index * 2.04) * (index % 6 + 1);
        const dz = Math.cos(index * 1.34) * (index % 8 + 1);
        part(oval, 0x77844d, x + dx, .18, z + dz, .38, .32, .29);
      }
    }
  }

  const scratch = new THREE.Object3D();
  for (const { geometry, color, parts } of meshParts.values()) {
    const material = new THREE.MeshStandardMaterial({ color, roughness: .96 });
    const mesh = new THREE.InstancedMesh(geometry, material, parts.length);
    for (const [index, value] of parts.entries()) {
      scratch.position.set(value.x, value.y, value.z);
      scratch.rotation.y = value.angle;
      scratch.scale.set(value.sx, value.sy, value.sz);
      scratch.updateMatrix();
      mesh.setMatrixAt(index, scratch.matrix);
    }
    root.add(mesh);
  }

  const animalMaterials = Object.fromEntries(Object.entries({
    camel: 0xad825a, wolf: 0x6e685d, fox: 0xbc8559, snake: 0xb69e62
  }).map(([kind, color]) => [kind, new THREE.MeshStandardMaterial({ color, roughness: 1 })]));
  const models = fauna.map(animal => {
    const figure = new THREE.Group();
    const camel = animal.kind === 'camel';
    const snake = animal.kind === 'snake';
    const coat = animalMaterials[animal.kind];
    function piece(geometry, x, y, z, sx, sy, sz) {
      const mesh = new THREE.Mesh(geometry, coat);
      mesh.position.set(x, y, z);
      mesh.scale.set(sx, sy, sz);
      figure.add(mesh);
      return mesh;
    }
    const legs = [];
    if (snake) {
      for (let index = 0; index < 7; index++) piece(oval, Math.sin(index * .92) * .13, .08, index * .17, .075, .067, .15);
    } else {
      piece(oval, 0, camel ? 1.42 : .51, 0, camel ? .43 : .24, camel ? .48 : .23, camel ? .84 : .56);
      piece(oval, 0, camel ? 1.91 : .64, camel ? .63 : .55, camel ? .19 : .15, camel ? .65 : .17, .23);
      piece(oval, 0, camel ? 2.44 : .62, camel ? .83 : .72, .17, .13, .26);
      if (camel) piece(oval, 0, 1.94, -.10, .37, .36, .52);
      else {
        for (const x of [-.10, .10]) piece(leaf, x, .82, .57, .10, .23, .11);
        piece(oval, 0, .45, -.62, .12, .13, .35);
      }
      for (const x of [-1, 1]) for (const z of [-1, 1]) {
        legs.push(piece(cube, x * (camel ? .25 : .16), camel ? .68 : .22, z * (camel ? .54 : .35),
          camel ? .11 : .074, camel ? 1.38 : .43, camel ? .12 : .086));
      }
    }
    root.add(figure);
    return { figure, legs };
  });

  const dustGeometry = new THREE.BufferGeometry();
  const particles = new Float32Array(95 * 3);
  dustGeometry.setAttribute('position', new THREE.BufferAttribute(particles, 3));
  const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
    color: 0xe8b990, size: .055, transparent: true, opacity: 0, depthWrite: false
  }));
  dust.frustumCulled = false;
  root.add(dust);
  return {
    update(time, climate, player, motion) {
      for (const [index, animal] of fauna.entries()) {
        const { figure, legs } = models[index];
        figure.visible = activeWildlife(animal, time, climate.night) && Math.hypot(player.x - animal.x, player.z - animal.z) < 85;
        if (!figure.visible) continue;
        figure.position.set(animal.x, groundHeight(animal.x, animal.z), animal.z);
        figure.rotation.y = animal.facing;
        for (const [legIndex, leg] of legs.entries()) leg.rotation.x = motion ? Math.sin(time * 7 + legIndex * Math.PI / 2) * .3 : 0;
      }
      dust.visible = motion && climate.storm > .08;
      if (!dust.visible) return;
      dust.position.copy(player);
      dust.material.opacity = climate.storm * .63;
      for (let index = 0; index < particles.length; index += 3) {
        particles[index] = (index * 2.098 + time * 12) % 22 - 11;
        particles[index + 1] = (index * .119) % 3.8 + .15;
        particles[index + 2] = (index * .853 + time * 3) % 17 - 8.5;
      }
      dustGeometry.attributes.position.needsUpdate = true;
    }
  };
}
