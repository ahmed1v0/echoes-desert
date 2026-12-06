import * as THREE from 'three';
import { campTrough, goatTrail } from './camp.js';
import { groundHeight } from './world.js';

export function createCampWorld(scene) {
  const campObjects = new THREE.Group();
  scene.add(campObjects);
  const sphere = new THREE.IcosahedronGeometry(1, 1);
  const cube = new THREE.BoxGeometry(1, 1, 1);
  const peg = new THREE.CylinderGeometry(1, 1, 1, 10);
  const horn = new THREE.ConeGeometry(1, 1, 7);
  const material = color => new THREE.MeshStandardMaterial({ color, roughness: .94 });
  const cream = material('#dcc4a0');
  const brown = material('#765445');
  const dark = material('#3b3028');
  const wood = material('#8d603e');
  const brass = material('#d4a76e');
  const leather = material('#a96c41');
  const water = material('#587f82');
  const fodder = material('#a38b53');

  function part(parent, geometry, finish, position, scale) {
    const object = new THREE.Mesh(geometry, finish);
    object.position.set(...position);
    object.scale.set(...scale);
    object.castShadow = object.receiveShadow = true;
    parent.add(object);
    return object;
  }

  function group(parent, name) {
    const object = new THREE.Group();
    object.name = name;
    parent.add(object);
    return object;
  }

  function place(object, [x, z]) {
    object.position.set(x, groundHeight(x, z), z);
  }

  const waterskin = group(campObjects, 'Camp waterskin');
  part(waterskin, sphere, leather, [0, .31, 0], [.28, .27, .15]);
  part(waterskin, peg, brass, [0, .56, 0], [.067, .14, .067]);
  part(waterskin, cube, dark, [0, .345, .145], [.44, .057, .031]);
  part(waterskin, cube, wood, [0, .075, 0], [.52, .14, .31]);

  const provisions = group(campObjects, 'Camp provisions');
  part(provisions, cube, wood, [0, .22, 0], [.62, .38, .48]);
  part(provisions, cube, leather, [0, .43, 0], [.66, .095, .51]);
  for (const x of [-.20, .20]) part(provisions, cube, brass, [x, .25, .249], [.064, .45, .022]);
  part(provisions, cube, dark, [0, .362, .268], [.087, .071, .032]);
  const supplyObjects = { waterskin, provisions };

  const trough = group(campObjects, 'Goat trough');
  place(trough, campTrough);
  part(trough, cube, wood, [0, .21, 0], [.86, .05, .46]);
  for (const z of [-.23, .23]) part(trough, cube, wood, [0, .31, z], [.92, .23, .058]);
  for (const x of [-.43, .43]) part(trough, cube, wood, [x, .28, 0], [.058, .29, .46]);
  part(trough, cube, water, [0, .27, 0], [.79, .028, .395]);
  const hay = part(trough, sphere, fodder, [-.15, .33, .02], [.27, .08, .18]);

  const goat = group(campObjects, 'Camp goat');
  part(goat, sphere, cream, [0, .52, 0], [.20, .22, .39]);
  part(goat, sphere, cream, [0, .66, .24], [.13, .19, .15]);
  const tail = part(goat, sphere, cream, [0, .67, -.35], [.071, .138, .072]);
  tail.rotation.x = -.68;
  const head = group(goat, 'Goat head');
  head.position.set(0, .73, .31);
  part(head, sphere, cream, [0, .04, .06], [.122, .13, .145]);
  part(head, sphere, brown, [0, -.035, .158], [.094, .067, .080]);
  const legs = [];
  for (const sign of [-1, 1]) {
    const ear = part(head, sphere, brown, [sign * .124, .055, .022], [.118, .036, .052]);
    ear.rotation.z = -sign * .47;
    const point = part(head, horn, dark, [sign * .071, .160, .012], [.032, .19, .035]);
    point.rotation.set(-.33, 0, -sign * .24);
    part(head, sphere, dark, [sign * .104, .067, .113], [.024, .023, .025]);
    for (const z of [-.24, .23]) {
      const leg = group(goat, 'Goat leg');
      leg.position.set(sign * .121, .46, z);
      part(leg, peg, cream, [0, -.21, 0], [.044, .43, .047]);
      part(leg, cube, dark, [0, -.433, .024], [.096, .048, .108]);
      legs.push(leg);
    }
  }

  let waypoint;
  let gait;
  return {
    root: campObjects,
    goatPosition: goat.position,
    sync(camp) {
      for (const [id, object] of Object.entries(supplyObjects)) object.visible = !camp.collected.has(id);
      hay.visible = camp.goat === 'fed';
    },
    reset(camp) {
      place(goat, goatTrail[0]);
      goat.rotation.y = Math.PI * .4;
      head.position.y = .73;
      head.rotation.x = 0;
      for (const leg of legs) leg.rotation.x = 0;
      waypoint = 1;
      gait = 0;
      for (const [id, object] of Object.entries(supplyObjects)) place(object, camp.supplies[id]);
      this.sync(camp);
    },
    update(camp, player, dt, animate) {
      const near = Math.hypot(player.x - goat.position.x, player.z - goat.position.z) < 4.8;
      const moving = camp.goat === 'following' && near;
      let arrived = false;
      if (moving) {
        const [x, z] = goatTrail[waypoint];
        const dx = x - goat.position.x;
        const dz = z - goat.position.z;
        const distance = Math.hypot(dx, dz);
        const step = dt * 2.15;
        goat.rotation.y = Math.atan2(dx, dz);
        if (distance <= step) {
          place(goat, goatTrail[waypoint]);
          arrived = ++waypoint === goatTrail.length;
          if (arrived) goat.rotation.y = -.74;
        } else {
          place(goat, [goat.position.x + dx * step / distance, goat.position.z + dz * step / distance]);
        }
      }
      if (animate) gait += dt * (moving ? 9 : 2);
      legs.forEach((leg, index) => { leg.rotation.x = animate && moving ? Math.sin(gait) * .32 * (index % 3 === 0 ? 1 : -1) : 0; });
      head.position.y = camp.goat === 'fed' ? .57 : .73;
      head.rotation.x = camp.goat === 'fed' ? .45 + (animate ? .12 * Math.sin(gait) : 0) : 0;
      return arrived;
    }
  };
}
