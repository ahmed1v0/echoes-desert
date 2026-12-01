import * as THREE from 'three';
import { canStand, groundHeight } from './world.js';

const { clamp, damp } = THREE.MathUtils;
const moveKeys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'ShiftRight',
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const followDistance = 4.8;
const wallPadding = .26;
const recoveryPause = .12;

export function createController(camera, {
  player, animations, obstacles, cameraMeshes, staticCameraMeshes = false
}, preferences) {
  const mixer = new THREE.AnimationMixer(player);
  const actions = new Map(animations.map(clip => [clip.name, mixer.clipAction(clip)]));
  const keys = new Set();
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
  animation.play();

  function shiftHeld() {
    return keys.has('ShiftLeft') || keys.has('ShiftRight');
  }

  function positionCamera(dt) {
    focus.copy(player.position);
    focus.y += 1.42;
    if (!staticCameraMeshes || yaw !== previousYaw || pitch !== previousPitch || !focus.equals(previousFocus)) {
      const horizontal = Math.cos(pitch);
      cameraDirection.set(Math.sin(yaw) * horizontal, Math.sin(pitch), Math.cos(yaw) * horizontal);
      ray.set(focus, cameraDirection);
      ray.far = followDistance + wallPadding;
      hits.length = 0;
      ray.intersectObjects(cameraMeshes, false, hits);
      clearance = hits.length ? clamp(hits[0].distance - wallPadding, .22, followDistance) : followDistance;
      previousFocus.copy(focus);
      previousYaw = yaw;
      previousPitch = pitch;
    }
    if (clearance < followDistance && clearance <= distance) {
      distance = clearance;
      recoveryRemaining = recoveryPause;
    } else {
      // A brief gap at a rock edge should not start pulling the camera back out.
      const recoveryTime = Math.max(0, dt - recoveryRemaining);
      recoveryRemaining = Math.max(0, recoveryRemaining - dt);
      distance = damp(distance, clearance, 5.5, recoveryTime);
    }
    camera.position.copy(focus).addScaledVector(cameraDirection, distance);
    camera.lookAt(focus);
  }

  function step(dt) {
    yaw += (Number(keys.has('ArrowLeft')) - Number(keys.has('ArrowRight'))) * dt * 1.6;
    pitch = clamp(pitch + (Number(keys.has('ArrowUp')) - Number(keys.has('ArrowDown'))) * dt, .03, .85);
    const forward = Number(keys.has('KeyW')) - Number(keys.has('KeyS'));
    const right = Number(keys.has('KeyD')) - Number(keys.has('KeyA'));
    direction.set(right * Math.cos(yaw) - forward * Math.sin(yaw),
      -forward * Math.cos(yaw) - right * Math.sin(yaw));
    direction.normalize();
    const sprint = preferences.sprintMode === 'toggle' ? sprintToggled : shiftHeld();
    const targetSpeed = sprint ? 6.3 : 3.8;
    const response = forward || right ? (velocity.dot(direction) < 0 ? 17 : 11) : 17;
    velocity.x = damp(velocity.x, direction.x * targetSpeed, response, dt);
    velocity.y = damp(velocity.y, direction.y * targetSpeed, response, dt);

    const { x, z } = player.position;
    const nextX = x + velocity.x * dt;
    const nextZ = z + velocity.y * dt;
    const zFirst = Math.abs(velocity.y) > Math.abs(velocity.x);
    // Slide along the free axis with the largest intended travel taking priority.
    if (zFirst && canStand(x, nextZ, obstacles)) player.position.z = nextZ;
    if (canStand(nextX, player.position.z, obstacles)) player.position.x = nextX;
    if (!zFirst && canStand(player.position.x, nextZ, obstacles)) player.position.z = nextZ;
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
    viewYaw() { return yaw; },
    setKey(code, down) {
      if (!moveKeys.includes(code)) return false;
      if (down) {
        if (preferences.sprintMode === 'toggle' && (code === 'ShiftLeft' || code === 'ShiftRight') && !shiftHeld()) {
          sprintToggled = !sprintToggled;
        }
        keys.add(code);
      } else {
        keys.delete(code);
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
    stop() {
      keys.clear();
      velocity.set(0, 0);
      sprintToggled = false;
    }
  };
}

