import { MathUtils, Vector3 } from 'three';
import { asset } from './world.js';
import { isStoneFooting } from './footing.js';

const volumes = {
  desert_wind: .38,
  valley_score: .23,
  step_sand: .26,
  step_stone: .22,
  discovery: .28,
  echo_memory: .30,
  lookout_arrival: .44,
  panel_open: .22,
  guide_cloth: .33
};

export function createAudio(guidePosition, preferences) {
  if (!window.AudioContext) return undefined;
  let context;
  try {
    context = new AudioContext();
  } catch {
    return undefined;
  }
  const output = context.createGain();
  output.connect(context.destination);
  const master = context.createGain();
  const music = context.createGain();
  const effects = context.createGain();
  const worldMix = context.createGain();
  const interfaceEffects = context.createGain();
  master.connect(output);
  music.connect(worldMix);
  effects.connect(worldMix);
  worldMix.connect(master);
  interfaceEffects.connect(master);
  const setMix = mix => {
    const time = context.currentTime;
    master.gain.setTargetAtTime(mix.muted ? 0 : mix.master / 100, time, .05);
    music.gain.setTargetAtTime(mix.music / 100, time, .05);
    effects.gain.setTargetAtTime(mix.effects / 100, time, .05);
    interfaceEffects.gain.setTargetAtTime(mix.effects / 100, time, .05);
  };
  setMix(preferences);
  const guide = context.createPanner();
  guide.panningModel = 'equalpower';
  guide.distanceModel = 'linear';
  guide.refDistance = 1;
  guide.maxDistance = 13;
  guide.rolloffFactor = 1;
  [guide.positionX.value, guide.positionY.value, guide.positionZ.value] = guidePosition;
  guide.connect(interfaceEffects);

  const loading = new AbortController();
  const buffers = new Map();
  const forward = new Vector3();
  const up = new Vector3();
  const { listener } = context;
  const hasListenerParams = Boolean(listener.positionX && listener.forwardX);
  let stride = 0;

  function play(name, { loop = false, rate = 1, level = 1, destination = effects } = {}) {
    const buffer = buffers.get(name);
    if (!buffer || context.state !== 'running') return;
    const voice = context.createBufferSource();
    voice.buffer = buffer;
    voice.loop = loop;
    voice.playbackRate.value = rate;
    const gain = context.createGain();
    gain.gain.value = volumes[name] * level;
    voice.connect(gain);
    gain.connect(destination);
    voice.onended = () => { voice.disconnect(); gain.disconnect(); };
    voice.start();
  }

  context.resume().then(async () => {
    if (loading.signal.aborted) return;
    await Promise.all(Object.keys(volumes).map(async name => {
      try {
        const response = await fetch(asset(`audio/${name}.wav`), { signal: loading.signal });
        if (response.ok) buffers.set(name, await context.decodeAudioData(await response.arrayBuffer()));
      } catch (error) {
        if (!loading.signal.aborted) console.warn('تعذّر تحميل أحد أصوات اللعبة.', error);
      }
    }));
    if (context.state === 'closed') return;
    play('desert_wind', { loop: true });
    play('valley_score', { loop: true, destination: music });
  }).catch(() => {});

  return {
    update(dt, speed, player, camera) {
      if (context.state !== 'running') return;
      const time = context.currentTime;
      camera.getWorldDirection(forward);
      if (hasListenerParams) {
        listener.positionX.setValueAtTime(camera.position.x, time);
        listener.positionY.setValueAtTime(camera.position.y, time);
        listener.positionZ.setValueAtTime(camera.position.z, time);
        listener.forwardX.setValueAtTime(forward.x, time);
        listener.forwardY.setValueAtTime(forward.y, time);
        listener.forwardZ.setValueAtTime(forward.z, time);
      } else {
        up.setFromMatrixColumn(camera.matrixWorld, 1).normalize();
        listener.setPosition?.(camera.position.x, camera.position.y, camera.position.z);
        listener.setOrientation?.(forward.x, forward.y, forward.z, up.x, up.y, up.z);
      }
      if (speed < .14) {
        stride = .17;
        return;
      }
      stride += speed * dt;
      const pace = MathUtils.clamp((speed - 2.8) / 3.5, 0, 1);
      const spacing = .81 + .33 * pace;
      if (stride < spacing) return;
      stride %= spacing;
      play(isStoneFooting(player.x, player.z) ? 'step_stone' : 'step_sand', {
        rate: .92 + Math.random() * .16, level: .75 + .25 * pace
      });
    },
    discovery() { play('discovery'); },
    echo() { play('echo_memory', { destination: interfaceEffects }); },
    arrive() { play('lookout_arrival', { destination: interfaceEffects }); },
    panel() { play('panel_open', { destination: interfaceEffects }); },
    guide() { play('guide_cloth', { destination: guide }); },
    setMix,
    setPaused(paused) { worldMix.gain.setTargetAtTime(paused ? 0 : 1, context.currentTime, .13); },
    setSuspended(suspended) { output.gain.setTargetAtTime(suspended ? 0 : 1, context.currentTime, .10); },
    dispose() {
      loading.abort();
      context.close().catch(() => {});
    }
  };
}
