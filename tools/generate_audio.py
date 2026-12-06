"""Generate the original, loopable score and short sound effects for the game."""

from pathlib import Path
import sys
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


def hoof():
    time = timeline(.19)
    attack = 1 - np.exp(-time * 370)
    body = .42 * np.sin(2 * np.pi * 112 * time) * np.exp(-time * 44)
    rim = .19 * np.sin(2 * np.pi * 336 * time) * np.exp(-time * 98)
    grit = .38 * filtered_noise(time, 1250) * np.exp(-time * 29)
    return attack * (body + rim + grit) * np.clip((time[-1] - time) / .024, 0, 1)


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


def fade_memory(time, samples):
    return samples * np.minimum(time / .16, 1) * np.clip((time[-1] - time) / .7, 0, 1)


def memory_camp_thread():
    time = timeline(5.2)
    breeze = .23 * filtered_noise(time, 480) * (.68 + .32 * np.sin(2 * np.pi * .62 * time))
    flutter = sum(np.exp(-((time - offset) / width)**2) for offset, width in
                  [(.48, .12), (.72, .08), (1.1, .16), (3.65, .18), (3.93, .10)])
    cloth = .38 * filtered_noise(time, 1600) * flutter
    notes = [(1.2, 220, .18), (1.86, 329.63, .13), (2.72, 440, .10), (3.46, 329.63, .08)]
    return fade_memory(time, breeze + cloth + soft_tones(time, notes, 1.65))


def memory_arch_shadow():
    time = timeline(5.6)
    steps = np.zeros_like(time)
    for offset, weight in [(.62, .58), (1.26, .69), (1.93, .64), (2.58, .55), (3.26, .48)]:
        footfall = step('sand') * weight
        for delay, level in [(0, 1), (.17, .26), (.31, .11)]:
            start = round((offset + delay) * RATE)
            steps[start:start + len(footfall)] += footfall * level
    shade = .17 * filtered_noise(time, 320) * (.72 + .28 * np.cos(2 * np.pi * .31 * time))
    notes = [(1.13, 164.81, .13), (2.28, 246.94, .11), (3.46, 293.66, .095), (4.1, 329.63, .07)]
    return fade_memory(time, steps + shade + soft_tones(time, notes, 1.5))


def memory_ridge_stones():
    time = timeline(6.2)
    taps = np.zeros_like(time)
    for offset, pitch, weight in [(.63, 355, .21), (.81, 486, .12), (1.45, 303, .21)]:
        elapsed = np.maximum(0, time - offset)
        impact = (1 - np.exp(-elapsed * 190)) * np.exp(-elapsed * 29)
        taps += weight * impact * (np.sin(2 * np.pi * pitch * elapsed) + .34 * np.sin(2 * np.pi * pitch * 2.6 * elapsed))
    gust = .34 * filtered_noise(time, 660) * (.24 + .76 * np.exp(-((time - 3.5) / 1.22)**2))
    notes = [(1.84, 196, .17), (2.43, 293.66, .13), (3.28, 392, .10), (4.19, 587.33, .075)]
    return fade_memory(time, taps + gust + soft_tones(time, notes, 1.45))


def survival_effects():
    time = timeline(.31)
    snap = (1 - np.exp(-time * 300)) * np.exp(-time * 27)
    phase = 2 * np.pi * (620 * time - 380 * time**2)
    write('survival_hunt', snap * (.52 * filtered_noise(time, 3800) + .19 * np.sin(phase)))

    time = timeline(.55)
    build = np.zeros_like(time)
    for offset, pitch, weight in [(0, 148, .27), (.094, 235, .22), (.176, 116, .21)]:
        elapsed = np.maximum(0, time - offset)
        impact = (1 - np.exp(-elapsed * 260)) * np.exp(-elapsed * 27)
        build += weight * impact * (np.sin(2 * np.pi * pitch * elapsed) + .24 * np.sin(2 * np.pi * pitch * 2.1 * elapsed))
    write('survival_build', build + .19 * filtered_noise(time, 1300) * np.exp(-time * 9))

    time = timeline(.68)
    bursts = sum(np.exp(-((time - offset) / width)**2) for offset, width in
                 [(.075, .06), (.16, .013), (.23, .018), (.37, .025), (.43, .009)])
    write('survival_fire', .51 * filtered_noise(time, 3900) * bursts)

    time = timeline(.62)
    phase = 2 * np.pi * (230 * time - 55 * time**2)
    trill = (.63 + .37 * np.sin(time * 2 * np.pi * 12)) * np.sin(np.pi * time / time[-1])**1.7
    write('survival_herd', .19 * trill * (np.sin(phase) + .36 * np.sin(phase * 2) + .22 * np.sin(phase * 3)))


if __name__ == '__main__' and '--survival-only' not in sys.argv:
    write('step_sand', step('sand'))
    write('step_stone', step('stone'))
    write('discovery', chime())
    write('guide_cloth', guide())
    write('valley_score', score())
    write('echo_memory', echo_memory())
    write('lookout_arrival', lookout_arrival())
    write('panel_open', panel_open())
    write('memory_camp_thread', memory_camp_thread())
    write('memory_arch_shadow', memory_arch_shadow())
    write('memory_ridge_stones', memory_ridge_stones())
    write('horse_hoof', hoof())

if __name__ == '__main__':
    RANDOM = np.random.default_rng(46)
    survival_effects()
