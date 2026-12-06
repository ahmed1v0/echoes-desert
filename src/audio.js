import { MathUtils, Vector3 } from 'three';
import { asset } from './world.js';
import { isStoneFooting } from './footing.js';

const volumes = {
  desert_wind: .38,
  valley_score: .23,
  step_sand: .26,
  step_stone: .22,
  horse_hoof: .31,
  discovery: .28,
  echo_memory: .30,
  lookout_arrival: .44,
  panel_open: .22,
  guide_cloth: .33,
  survival_hunt: .48, survival_build: .65, survival_fire: .56, survival_herd: .52
};

export function createAudio(guidePosition, preferences, survivalMode = false) {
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
  let wasMounted = false;
  let windVoice;
  let windAmount = .15;

  function play(name, { loop = false, rate = 1, volume = volumes[name], destination = effects } = {}) {
    const buffer = buffers.get(name);
    if (!buffer || context.state !== 'running') return;
    const voice = context.createBufferSource();
    voice.buffer = buffer;
    voice.loop = loop;
    voice.playbackRate.value = rate;
    const gain = context.createGain();
    gain.gain.value = volume;
    voice.connect(gain);
    gain.connect(destination);
    voice.onended = () => { voice.disconnect(); gain.disconnect(); };
    voice.start();
    return { voice, gain };
  }

  async function loadSound(name, signal) {
    const url = asset(`audio/${name}.wav`);
    if (!url) return;
    const response = await fetch(url, { signal });
    if (!response.ok) return;
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    if (!signal.aborted) buffers.set(name, buffer);
  }

  context.resume().then(async () => {
    if (loading.signal.aborted) return;
    const sounds = Object.keys(volumes).filter(name => survivalMode || !name.startsWith('survival_'));
    await Promise.all(sounds.map(async name => {
      try {
        await loadSound(name, loading.signal);
      } catch (error) {
        if (!loading.signal.aborted) console.warn('تعذّر تحميل أحد أصوات اللعبة.', error);
      }
    }));
    if (context.state === 'closed') return;
    windVoice = play('desert_wind', { loop: true, volume: volumes.desert_wind * (1 + windAmount - .15) });
    play('valley_score', { loop: true, destination: music });
  }).catch(() => {});

  return {
    setWind(amount) {
      if (Math.abs(amount - windAmount) < .025) return;
      windAmount = amount;
      windVoice?.gain.gain.setTargetAtTime(volumes.desert_wind * (1 + amount - .15), context.currentTime, .25);
    },
    update(dt, speed, player, camera, mounted, inPetra) {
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
      if (mounted !== wasMounted) {
        stride = .17;
        wasMounted = mounted;
      }
      if (speed < .14) {
        stride = .17;
        return;
      }
      stride += speed * dt;
      const pace = MathUtils.clamp((speed - 2.8) / 3.5, 0, 1);
      const spacing = mounted ? .76 + speed * .063 : .81 + .33 * pace;
      if (stride < spacing) return;
      stride %= spacing;
      const stone = inPetra ? player.z > -25 : isStoneFooting(player.x, player.z);
      const sound = mounted ? 'horse_hoof' : stone ? 'step_stone' : 'step_sand';
      play(sound, {
        rate: .92 + Math.random() * .16,
        volume: volumes[sound] * (mounted && !stone ? .72 : .75 + .25 * pace)
      });
    },
    discovery() { play('discovery'); },
    survival(kind) {
      if (kind === 'gather') play('discovery', { destination: interfaceEffects, volume: .22 });
      else if (kind === 'use') play('panel_open', { destination: interfaceEffects });
      else play(`survival_${kind === 'craft' ? 'build' : kind}`, { destination: interfaceEffects });
    },
    echo() { play('echo_memory', { destination: interfaceEffects }); },
    async playEchoAudio(name, signal, onEnded) {
      try {
        if (context.state !== 'running') await context.resume();
        if (signal.aborted || loading.signal.aborted) return false;
        if (!buffers.has(name)) await loadSound(name, signal);
        if (signal.aborted || loading.signal.aborted) return false;

        const playback = play(name, { volume: .76, destination: interfaceEffects });
        if (!playback) return false;
        const { voice, gain } = playback;
        const stop = () => {
          const now = context.currentTime;
          gain.gain.setTargetAtTime(0, now, .008);
          voice.stop(now + .04);
        };
        signal.addEventListener('abort', stop, { once: true });
        voice.addEventListener('ended', () => {
          signal.removeEventListener('abort', stop);
          if (!signal.aborted) onEnded();
        }, { once: true });
        return true;
      } catch {
        return false;
      }
    },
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
