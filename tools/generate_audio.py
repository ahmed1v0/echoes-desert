"""Generate the original, loopable score and short sound effects for the game."""

from pathlib import Path
import wave
import numpy as np

DESTINATION = Path(__file__).resolve().parents[1] / 'assets' / 'audio'
RATE = 16000
RANDOM = np.random.default_rng(29)


def timeline(duration):
    return np.arange(round(RATE * duration)) / RATE


def write(name, samples):
    with wave.open(str(DESTINATION / f'{name}.wav'), 'wb') as sound:
        sound.setparams((1, 2, RATE, 0, 'NONE', 'not compressed'))
        sound.writeframes(np.int16(np.clip(samples, -1, 1) * 32767).tobytes())


def filtered_noise(time, cutoff):
    signal = RANDOM.normal(0, 1, len(time))
    spectral = np.fft.rfft(signal)
    filter_gain = np.exp(-np.fft.rfftfreq(len(time), 1 / RATE) / cutoff)
    return np.fft.irfft(spectral * filter_gain, n=len(time))


def step(surface):
    time = timeline(.28)
    impact = (1 - np.exp(-time * 180)) * np.exp(-time * 19)
    if surface == 'sand':
        return impact * (filtered_noise(time, 1050) * .8 + .11 * np.sin(2 * np.pi * 66 * time))
    tap = np.sin(2 * np.pi * 217 * time) * np.exp(-time * 24)
    return impact * (filtered_noise(time, 2250) * .56 + tap * .22)


def chime():
    time = timeline(1.5)
    tone = np.zeros_like(time)
    for offset, pitch in [(0, 392), (.12, 587.33), (.27, 783.99)]:
        elapsed = np.maximum(0, time - offset)
        envelope = (1 - np.exp(-elapsed * 48)) * np.exp(-elapsed * 5)
        tone += .17 * envelope * np.sin(2 * np.pi * pitch * elapsed)
    return tone


def guide():
    time = timeline(.56)
    cloth = filtered_noise(time, 1600) * np.sin(np.pi * time / time[-1])**4
    tap = np.sin(2 * np.pi * 147 * time) * (1 - np.exp(-time * 60)) * np.exp(-time * 27)
    return .38 * cloth + .20 * tap


def score():
    time = timeline(26)
    melody = np.zeros_like(time)
    for offset, pitch in [(1.5, 146.83), (4.3, 174.61), (7.8, 196.00), (14.1, 164.81), (18.3, 146.83)]:
        elapsed = np.maximum(0, time - offset)
        pluck = (1 - np.exp(-elapsed * 68)) * np.exp(-elapsed * 1.3)
        phase = 2 * np.pi * pitch * elapsed + .06 * np.sin(elapsed * 5)
        melody += .11 * pluck * (np.sin(phase) + .34 * np.sin(phase * 2) + .17 * np.sin(phase * 3))
    swell = .5 - .5 * np.cos(time * 2 * np.pi / 26)
    drone = .021 * (np.sin(time * 2 * np.pi * 73.42) + .30 * np.sin(time * 2 * np.pi * 110))
    return melody + drone * swell


def soft_tones(time, notes, decay):
    mix = np.zeros_like(time)
    for offset, pitch, amplitude in notes:
        elapsed = np.maximum(0, time - offset)
        envelope = (1 - np.exp(-elapsed * 27)) * np.exp(-elapsed * decay)
        phase = 2 * np.pi * pitch * elapsed
        mix += amplitude * envelope * (np.sin(phase) + .16 * np.sin(phase * 2))
    return mix * np.clip((time[-1] - time) / .13, 0, 1)


def echo_memory():
    time = timeline(1.07)
    notes = [(0, 220, .17), (.09, 329.63, .12), (.22, 440, .065)]
    return soft_tones(time, notes, 5) + .025 * filtered_noise(time, 740) * np.sin(np.pi * time / time[-1])**3


def lookout_arrival():
    time = timeline(2.38)
    notes = [(0, 146.83, .19), (.16, 196, .16), (.34, 293.66, .13),
             (.54, 369.99, .10), (.73, 440, .08)]
    return soft_tones(time, notes, 2.8)


def panel_open():
    time = timeline(.13)
    envelope = np.sin(np.pi * time / time[-1])**2
    phase = 2 * np.pi * (385 * time - 360 * time**2)
    return .13 * envelope * np.sin(phase)


if __name__ == '__main__':
    write('step_sand', step('sand'))
    write('step_stone', step('stone'))
    write('discovery', chime())
    write('guide_cloth', guide())
    write('valley_score', score())
    write('echo_memory', echo_memory())
    write('lookout_arrival', lookout_arrival())
    write('panel_open', panel_open())
