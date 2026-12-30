"""Optional remaster of the original 1228 Foley sessions.

Run with a folder containing the three project takes shoes, rolling and
traction (48 kHz WAV). The normal game build is offline and uses the saved
masters in dku-online/assets/foley122. No model or audio editing dependencies
are needed by the player. NumPy and SciPy are only used here for mastering.
"""
from pathlib import Path
import sys
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt, resample_poly, fftconvolve

ROOT = Path('dku-online/assets/foley122')
FS = 24000
rng = np.random.default_rng(1228)


def samples(t):
    return round(t * FS)


def source(folder, name):
    hz, raw = wavfile.read(folder/(name+'.wav'))
    assert hz == 48000 and raw.dtype == np.int16
    y = raw.astype(float)/32768
    return resample_poly(y.mean(axis=1) if y.ndim == 2 else y, 1, 2)


def rms(y):
    return np.mean(y*y)**.5


def set_level(y, level):
    return y*(level/max(.0000001, rms(y)))


def band(y, lo, hi):
    return sosfilt(butter(2, [lo, hi], 'bandpass', fs=FS, output='sos'), y)


def clip(src, start, duration, fade_in=.003, fade_out=.036):
    a, n = samples(start), samples(duration)
    y = src[a:a+n].copy()
    for half, t in [(y, fade_in), (y[::-1], fade_out)]:
        m = samples(t)
        half[:m] *= .5-.5*np.cos(np.linspace(0, np.pi, m))
    return y


def impact(src, peak, duration=.32, pre=.035):
    # Locate the start of each heel (or mechanism) without cutting off its
    # attack. Limit latency relative to the contact marker to a few ms.
    a = samples(peak-pre)
    track = src[a:a+samples(pre+.025)]
    hits = np.nonzero(abs(track)>.13*max(abs(track)))[0]
    return clip(src, (a+hits[0])/FS-.006, duration, .002)


def put(name, y, level=.067, loop=False):
    x = set_level(y, level)
    x = .74*np.tanh(x/.74)
    if not loop:
        x[:96] *= np.sin(np.linspace(0, np.pi/2, 96))**2
        x[-660:] *= np.cos(np.linspace(0, np.pi/2, 660))**2
    wavfile.write(ROOT/(name+'.wav'), FS, np.rint(32767*x).astype('<i2'))
    print('%-14s %5.3fs rms %4.1f peak %4.1f'%(name,len(x)/FS,20*np.log10(rms(x)),20*np.log10(max(abs(x)))))


def foley_steps(shoes, tread):
    takes = {
        'stone': [.91, 1.96, 2.94, 3.98, 5.98, 6.99],
        'turf': [9.1, 10.05, 11.04, 13.09, 14.01, 15.03],
        'wood': [18.06, 19.10, 20.13, 21.08, 23.02, 24.03],
        'hall': [27.01, 28.01, 29.92, 31.83, 33.81, 34.84],
    }
    brush = [18.79, 19.6, 21.51, 23.78, 24.62, 26.59]
    for material, offsets in takes.items():
        for n, (pos, leaf) in enumerate(zip(offsets, brush)):
            x = impact(shoes, pos, .348)
            # Each material keeps the real attack, roll, toe and scuff of
            # that step. Only the small late reflection is synthetic.
            t = np.arange(len(x))/FS
            if material == 'stone':
                y = set_level(band(x, 67, 5200), .9)+set_level(band(x, 680, 5000), .165)
            elif material == 'turf':
                y = set_level(band(x, 75, 1200), .84)
                z = clip(tread, leaf-.096, len(x)/FS, .024, .08)
                y += set_level(band(z, 315, 3700), .275)
                y += set_level(band(x, 275, 3900), .185)
            elif material == 'wood':
                impulse = sum(np.sin(2*np.pi*hz*t)*np.exp(-t*decay)*w
                              for hz, decay, w in [(133+n, 39, 1), (314-2*n, 34, .68), (466+n, 46, .5)])
                body = fftconvolve(x, impulse)[:len(x)]
                y = set_level(band(x, 80, 4500), .93)+set_level(body, .34)
                y += set_level(band(x, 240, 1640), .14)
            else:
                dry = set_level(band(x, 105, 6300), .92)+set_level(band(x, 700, 5650), .204)
                room = band(rng.normal(size=len(t)), 175, 4700)*np.exp(-t*21.)
                for i, g in [(.021, .14), (.038, .09), (.057, -.08)]:
                    room[samples(i)] += g*55
                room[:samples(.014)] = 0
                y = dry+set_level(fftconvolve(dry, room)[:len(t)], .19)
            put(material+str(n+1), y, [.069, .065, .068, .064, .067, .071][n])


def ring(src, start, duration, low, high, blend=.31, speed=1.):
    # Join at natural adjacent samples on the far side of an internal
    # equal-power overlap. No end fade or silence once the transport starts.
    s = src[samples(start):samples(start+duration)]
    x = band(resample_poly(s, 100, round(100*speed)), low, high)
    ms = samples(.18)
    floor = np.maximum(0, fftconvolve(x*x, np.ones(ms)/ms, 'same'))**.5
    x *= np.clip((np.median(floor)/np.maximum(floor, 1.e-8))**.62, .54, 1.65)
    n = samples(blend)
    end = x[-n:]
    a = np.linspace(0, np.pi/2, n)
    joined = x[:-n].copy()
    joined[:n] = end*np.cos(a)+joined[:n]*np.sin(a)
    return np.roll(joined, len(joined)//3)


def layer(*signals):
    # Different recording lengths can be combined without a hard splice.
    n = len(signals[0][0])
    a = np.arange(n)
    return sum(np.interp(a*len(y)/n, np.arange(len(y)), set_level(y, level), period=len(y)) for y, level in signals)


def foley_wheels(shoes, wheels, tread):
    def tyre(pos, length, f, h):
        return ring(tread, pos, length, f, h)
    # Maple deck, four hard wheels, seam pairs, push and short ollie.
    put('roll-board', layer((ring(wheels, .72, 4.86, 68, 2100, speed=.79), .9),
                            (tyre(.97, 5.62, 190, 3200), .62)), .071, True)
    put('glide-board', layer((tyre(1.23, 5.68, 105, 2100), 1),
                             (ring(wheels, .83, 4.2, 95, 3700), .34)), .062, True)
    for i, (peak, toe, heel) in enumerate(zip([6.57, 7.07, 7.85], [9.34, 10.8, 14.43], [.91, 4.96, 3.98]), 1):
        sm = impact(wheels, peak, .186)
        put('joint'+str(i), band(sm, 160, 2600), .041)
        sole = band(impact(shoes, heel, .28), 85, 3600)
        scrape = band(impact(tread, toe, .28, .075), 240, 3950)
        put('push-board'+str(i), set_level(sole, .79)+set_level(np.roll(scrape, 850), .39), .072)
    for i, (pos, heel) in enumerate(zip([11.11, 13.59], [18.06, 20.13]), 1):
        clack = band(impact(wheels, pos, .31, .07), 80, 4500)
        body = band(impact(shoes, heel, .31), 56, 1050)
        put('land-board'+str(i), set_level(body, .88)+set_level(clack, .83)+set_level(np.roll(clack, 1230), .31), .114)
    # Aluminium stem, two much smaller wheels. Use different push takes.
    put('roll-scooter', layer((ring(wheels, 14.38, 5.24, 380, 5300, speed=.86), .255),
                              (tyre(1.52, 4.25, 155, 3050), .86),
                              (ring(wheels, 1.6, 3.38, 155, 2400, speed=1.22), .54)), .063, True)
    for i, (peak, toe, heel) in enumerate(zip([20.84, 21.44, 23.60], [10.4, 11.89, 14.73], [28.01, 31.83, 33.81]), 1):
        tick = np.roll(band(impact(wheels, peak, .27), 360, 4800), 1210)
        sole = band(impact(shoes, heel, .27), 150, 3500)
        scrape = band(impact(tread, toe, .27, .07), 410, 6050)
        put('push-scooter'+str(i), set_level(sole, .67)+set_level(tick, .25)+set_level(scrape, .41), .062)
    put('brake-scooter', band(impact(wheels, 48.69, .214, .09), 250, 5350), .043)
    # Bicycle. Tyre, pedal chain and ratchet have independent disc speeds.
    # Emphasise the rubber contact patch and roll off bearing rumble.
    # The light tread hiss follows local roughness even at steady speed.
    contact = tyre(.93, 6.45, 135, 860)
    n = samples(.087)
    texture = np.random.default_rng(522).normal(size=len(contact))
    grit = band(np.r_[texture[-n:], texture], 350, 2470)[n:]
    energy = fftconvolve(np.tile(contact, 3)**2, np.ones(n)/n, 'same')
    env = np.sqrt(np.maximum(0, energy[len(contact):2*len(contact)]))
    hiss = grit*np.clip((env/rms(contact))**.41, .71, 1.30)
    put('tyre-bike', layer((contact, .67),
                            (ring(wheels, 24.5, 5.88, 140, 1850), .58),
                            (tyre(1.3, 5.51, 995, 3470), .105),
                            (hiss, .73)), .054, True)
    chain = ring(wheels, 31.1, 6.64, 1160, 5800, speed=1.27)
    # Two unequal impulses per crank revolution. An integral number of
    # cycles keeps the pressure envelope continuous across the loop.
    phase = np.arange(len(chain))*12*np.pi/len(chain)
    drive = .66+.26*np.cos(2*phase)+.08*np.sin(phase)
    put('chain-bike', drive*np.tanh(set_level(chain, .43)), .020, True)
    put('coast-bike', ring(wheels, 38.13, 6.71, 920, 6650, speed=1.94), .032, True)
    for i, peak in enumerate([45.24, 45.7, 46.98], 1):
        sound = band(impact(wheels, peak, .218, .1), 380, 5400)
        put('brake-bike'+str(i), sound, .056)


if __name__ == '__main__':
    folder = Path(sys.argv[1])
    ROOT.mkdir(parents=True, exist_ok=True)
    shoes, wheels, tread = (source(folder, key) for key in ('shoes', 'rolling', 'traction'))
    foley_steps(shoes, tread)
    foley_wheels(shoes, wheels, tread)
