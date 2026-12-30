const SpaceAudio = (() => {
    let ctx = null;
    let muted = false;

    const ensure = () => {
        if (!ctx) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) ctx = new AudioCtx();
        }
        if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
        return ctx;
    };

    const tone = (type, f1, f2, dur, peak) => {
        if (muted) return;
        const audio = ensure();
        if (!audio) return;
        const now = audio.currentTime;
        const osc = audio.createOscillator();
        const gain = audio.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(f1, now);
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), now + dur);
        gain.gain.setValueAtTime(peak, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
        osc.connect(gain);
        gain.connect(audio.destination);
        osc.start(now);
        osc.stop(now + dur);
    };

    const noise = (dur, peak, cutoff) => {
        if (muted) return;
        const audio = ensure();
        if (!audio) return;
        const len = Math.floor(audio.sampleRate * dur);
        const buf = audio.createBuffer(1, len, audio.sampleRate);
        const data = buf.getChannelData(0);
        for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
        const src = audio.createBufferSource();
        src.buffer = buf;
        const filter = audio.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(cutoff, audio.currentTime);
        filter.frequency.exponentialRampToValueAtTime(90, audio.currentTime + dur);
        const gain = audio.createGain();
        gain.gain.setValueAtTime(peak, audio.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + dur);
        src.connect(filter);
        filter.connect(gain);
        gain.connect(audio.destination);
        src.start();
    };

    return {
        unlock: () => ensure(),
        toggleMute: () => (muted = !muted),
        laser: () => tone('sawtooth', 980, 240, 0.08, 0.07),
        explosion: () => {
            noise(0.26, 0.16, 1100);
            tone('triangle', 170, 38, 0.24, 0.14);
        },
        hit: () => {
            noise(0.24, 0.18, 600);
            tone('square', 180, 55, 0.22, 0.12);
        },
        wave: () => {
            tone('sine', 440, 660, 0.12, 0.1);
            setTimeout(() => tone('sine', 660, 880, 0.16, 0.1), 90);
        },
        gameOver: () => {
            tone('sawtooth', 290, 140, 0.22, 0.1);
            setTimeout(() => tone('sawtooth', 190, 65, 0.36, 0.12), 180);
        },
    };
})();
