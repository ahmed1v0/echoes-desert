import * as THREE from 'three';

const { clamp, damp } = THREE.MathUtils;
const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const followDistance = 4.8;
const ridingDistance = 6.2;
const wallPadding = .26;
const recoveryPause = .12;
const ridingPose = [
  ['leg_L', -.64, -.64], ['leg_R', -.64, .64],
  ['shin_L', .87, .44], ['shin_R', .87, -.44],
  ['arm_L', -.57, -.15], ['arm_R', -.57, .15],
  ['elbow_L', -.37, .15], ['elbow_R', -.37, -.15]
];

export function createController(camera, { player, animations, ...navigation }, preferences) {
  const mixer = new THREE.AnimationMixer(player);
  const actions = new Map(animations.map(clip => [clip.name, mixer.clipAction(clip)]));
  const keys = new Set();
  const touchKeys = new Set();
  const velocity = new THREE.Vector2();
  const direction = new THREE.Vector2();
  const focus = new THREE.Vector3();
  const previousFocus = new THREE.Vector3();
  const cameraDirection = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const hits = [];
  let animation = actions.get('Idle');
  let animationName = 'Idle';
  let yaw = 0;
  let pitch = .28;
  let previousYaw;
  let previousPitch;
  let clearance = followDistance;
  let distance = followDistance;
  let recoveryRemaining = 0;
  let sprintToggled = false;
  let horse;
  let riderHeight = 0;
  let previousFollowDistance;
  let restPose = [];
  animation.play();

  function held(code) {
    return keys.has(code) || touchKeys.has(code);
  }

  function shiftHeld() {
    return held('ShiftLeft') || held('ShiftRight');
  }

  function isSprinting() {
    return preferences.sprintMode === 'toggle' ? sprintToggled : shiftHeld();
  }

  function positionCamera(dt) {
    const targetDistance = horse ? ridingDistance : followDistance;
    focus.copy(player.position);
    focus.y += horse ? 1.12 : 1.42;
    if (!navigation.staticCameraMeshes || targetDistance !== previousFollowDistance || yaw !== previousYaw ||
        pitch !== previousPitch || !focus.equals(previousFocus)) {
      const horizontal = Math.cos(pitch);
      cameraDirection.set(Math.sin(yaw) * horizontal, Math.sin(pitch), Math.cos(yaw) * horizontal);
      ray.set(focus, cameraDirection);
      ray.far = targetDistance + wallPadding;
      hits.length = 0;
      const { cameraMeshes } = navigation;
      ray.intersectObjects(cameraMeshes, false, hits);
      clearance = hits.length ? clamp(hits[0].distance - wallPadding, .22, targetDistance) : targetDistance;
      previousFocus.copy(focus);
      previousYaw = yaw;
      previousPitch = pitch;
      previousFollowDistance = targetDistance;
    }
    if (clearance <= distance) {
      distance = clearance;
      recoveryRemaining = clearance < targetDistance ? recoveryPause : 0;
    } else {
      // A brief gap at a rock edge should not start pulling the camera back out.
      const recoveryTime = Math.max(0, dt - recoveryRemaining);
      recoveryRemaining = Math.max(0, recoveryRemaining - dt);
      distance = damp(distance, clearance, 5.5, recoveryTime);
    }
    camera.position.copy(focus).addScaledVector(cameraDirection, distance);
    camera.lookAt(focus);
  }

  function canRideAt(x, z, horseYaw) {
    const { canStand } = navigation;
    const forwardX = Math.sin(horseYaw) * .82;
    const forwardZ = Math.cos(horseYaw) * .82;
    const sideX = Math.cos(horseYaw) * .20;
    const sideZ = -Math.sin(horseYaw) * .20;
    return canStand(x, z) &&
      canStand(x + forwardX, z + forwardZ) && canStand(x - forwardX, z - forwardZ) &&
      canStand(x + sideX, z + sideZ) && canStand(x - sideX, z - sideZ);
  }

  function seatRider() {
    player.position.copy(horse.position);
    player.position.y += riderHeight;
    player.rotation.y = horse.rotation.y;
  }

  function stop() {
    keys.clear();
    touchKeys.clear();
    velocity.set(0, 0);
    sprintToggled = false;
  }

  function mount(horseRoot, saddleHeight) {
    if (horse || !canRideAt(horseRoot.position.x, horseRoot.position.z, horseRoot.rotation.y)) return false;
    horse = horseRoot;
    // The rider's hips are 0.84 m above the model's origin.
    riderHeight = saddleHeight - .84;
    stop();
    mixer.stopAllAction();
    for (const [name, pitch, spread] of ridingPose) {
      const joint = player.getObjectByName(name);
      if (!joint) continue;
      restPose.push([joint, joint.quaternion.clone()]);
      joint.rotation.set(pitch, 0, spread);
    }
    seatRider();
    return true;
  }

  function dismount() {
    if (!horse) return false;
    const { canStand, groundHeight } = navigation;
    const { x, z } = horse.position;
    const sideX = Math.cos(horse.rotation.y);
    const sideZ = -Math.sin(horse.rotation.y);
    for (const side of [-1, 1]) {
      const landX = x + sideX * side;
      const landZ = z + sideZ * side;
      if (!canStand(landX, landZ) ||
          !canStand(x + sideX * side * .5, z + sideZ * side * .5)) continue;
      stop();
      horse = undefined;
      player.position.set(landX, groundHeight(landX, landZ), landZ);
      for (const [joint, rotation] of restPose) joint.quaternion.copy(rotation);
      restPose = [];
      animation = actions.get('Idle');
      animationName = 'Idle';
      animation.reset().play();
      mixer.update(0);
      return true;
    }
    return false;
  }

  function stepHorse(dt) {
    const { x, z } = horse.position;
    const nextX = x + velocity.x * dt;
    const nextZ = z + velocity.y * dt;
    const zFirst = Math.abs(velocity.y) > Math.abs(velocity.x);
    const currentYaw = horse.rotation.y;
    if (zFirst && canRideAt(x, nextZ, currentYaw)) horse.position.z = nextZ;
    if (canRideAt(nextX, horse.position.z, currentYaw)) horse.position.x = nextX;
    if (!zFirst && canRideAt(horse.position.x, nextZ, currentYaw)) horse.position.z = nextZ;
    const dx = horse.position.x - x;
    const dz = horse.position.z - z;
    const speed = Math.hypot(dx, dz) / dt;
    if (speed > .12) {
      const angle = Math.atan2(dx, dz) - currentYaw;
      const nextYaw = currentYaw + Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 9));
      if (canRideAt(horse.position.x, horse.position.z, nextYaw)) horse.rotation.y = nextYaw;
    }
    horse.position.y = navigation.groundHeight(horse.position.x, horse.position.z);
    seatRider();
    positionCamera(dt);
    return speed;
  }

  function step(dt, canSprint = true, sneaking = false) {
    yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * dt * 1.6;
    pitch = clamp(pitch + (Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'))) * dt, .03, .85);
    const forward = Number(held('KeyW')) - Number(held('KeyS'));
    const right = Number(held('KeyD')) - Number(held('KeyA'));
    direction.set(right * Math.cos(yaw) - forward * Math.sin(yaw),
      -forward * Math.cos(yaw) - right * Math.sin(yaw));
    direction.normalize();
    const sprint = canSprint && isSprinting();
    const targetSpeed = horse ? (sprint ? 11.2 : 7.2) : sneaking ? 1.55 : sprint ? 6.3 : 3.8;
    const response = forward || right ? (velocity.dot(direction) < 0 ? 17 : 11) : 17;
    velocity.x = damp(velocity.x, direction.x * targetSpeed, response, dt);
    velocity.y = damp(velocity.y, direction.y * targetSpeed, response, dt);

    if (horse) return stepHorse(dt);

    const { canStand, groundHeight } = navigation;
    const { x, z } = player.position;
    const nextX = x + velocity.x * dt;
    const nextZ = z + velocity.y * dt;
    const zFirst = Math.abs(velocity.y) > Math.abs(velocity.x);
    // Slide along the free axis with the largest intended travel taking priority.
    if (zFirst && canStand(x, nextZ)) player.position.z = nextZ;
    if (canStand(nextX, player.position.z)) player.position.x = nextX;
    if (!zFirst && canStand(player.position.x, nextZ)) player.position.z = nextZ;
    player.position.y = groundHeight(player.position.x, player.position.z);
    const speed = Math.hypot(player.position.x - x, player.position.z - z) / dt;
    if (speed > .12) {
      const target = Math.atan2(player.position.x - x, player.position.z - z);
      const angle = target - player.rotation.y;
      player.rotation.y += Math.atan2(Math.sin(angle), Math.cos(angle)) * (1 - Math.exp(-dt * 12));
    }
    const moving = animationName !== 'Idle';
    const nextName = speed < (moving ? .12 : .19) ? 'Idle' :
      speed > (animationName === 'Run' ? 4.28 : 4.72) ? 'Run' : 'Walk';
    if (nextName !== animationName) {
      const next = actions.get(nextName);
      const stridePhase = moving && nextName !== 'Idle' ? animation.time / animation.getClip().duration : 0;
      next.reset();
      next.time = stridePhase * next.getClip().duration;
      next.fadeIn(.18).play();
      animation.fadeOut(.18);
      animation = next;
      animationName = nextName;
    }
    if (animationName !== 'Idle') {
      const cruiseSpeed = animationName === 'Run' ? 6.3 : 3.8;
      animation.setEffectiveTimeScale(clamp(speed / cruiseSpeed, .28, 1.22));
    }
    mixer.update(dt);
    positionCamera(dt);
    return speed;
  }

  return {
    step,
    positionCamera,
    mount,
    dismount,
    isMounted() { return horse !== undefined; },
    isSprinting,
    viewYaw() { return yaw; },
    restoreView(nextYaw) {
      yaw = nextYaw;
      pitch = .28;
      previousFollowDistance = undefined;
    },
    setNavigation(next) {
      navigation = next;
      previousFollowDistance = undefined;
      distance = followDistance;
      recoveryRemaining = 0;
      stop();
    },
    centerView() {
      yaw = player.rotation.y - Math.PI;
      pitch = .28;
    },
    setKey(code, down, source = 'keyboard') {
      if (!moveKeys.includes(code)) return false;
      const pressed = source === 'touch' ? touchKeys : keys;
      if (down) {
        if (preferences.sprintMode === 'toggle' && (code === 'ShiftLeft' || code === 'ShiftRight') && !shiftHeld()) {
          sprintToggled = !sprintToggled;
        }
        pressed.add(code);
      } else {
        pressed.delete(code);
      }
      return true;
    },
    setControlPreferences(next) {
      if (next.sprintMode !== preferences.sprintMode) sprintToggled = false;
      preferences = next;
    },
    look(dx, dy) {
      const multiplier = preferences.mouseSensitivity / 100;
      yaw -= dx * .0022 * multiplier;
      pitch = clamp(pitch - dy * .002 * multiplier, .03, .85);
    },
    stop
  };
}

