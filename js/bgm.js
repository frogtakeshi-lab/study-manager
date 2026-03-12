/* =============================================
   BGM / White Noise Generator (Web Audio API)
   ============================================= */
const BGM = (() => {
    let audioCtx = null;
    let sourceNode = null;
    let gainNode = null;
    let playing = false;
    let currentType = 'none';

    function getContext() {
        if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        return audioCtx;
    }

    function createWhiteNoise(ctx) {
        const bufferSize = 2 * ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        return source;
    }

    function createBrownNoise(ctx) {
        // Brown noise = integrated white noise, sounds like rain/wind
        const bufferSize = 2 * ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let last = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (last + 0.02 * white) / 1.02;
            last = data[i];
            data[i] *= 3.5;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        return source;
    }

    function createPinkNoise(ctx) {
        // Pink noise = 1/f noise, sounds like fire crackling
        const bufferSize = 2 * ctx.sampleRate;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            b0 = 0.99886 * b0 + white * 0.0555179;
            b1 = 0.99332 * b1 + white * 0.0750759;
            b2 = 0.96900 * b2 + white * 0.1538520;
            b3 = 0.86650 * b3 + white * 0.3104856;
            b4 = 0.55000 * b4 + white * 0.5329522;
            b5 = -0.7616 * b5 - white * 0.0168980;
            data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
            data[i] *= 0.11;
            b6 = white * 0.115926;
        }
        const source = ctx.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        return source;
    }

    function play(type, volume) {
        stop();
        if (type === 'none') return;

        const ctx = getContext();
        gainNode = ctx.createGain();
        gainNode.gain.value = (volume || 30) / 100;
        gainNode.connect(ctx.destination);

        switch (type) {
            case 'rain': sourceNode = createBrownNoise(ctx); break;
            case 'fire': sourceNode = createPinkNoise(ctx); break;
            case 'whitenoise': sourceNode = createWhiteNoise(ctx); break;
            case 'wind':
                sourceNode = createBrownNoise(ctx);
                // Add subtle LFO for wind effect
                const lfo = ctx.createOscillator();
                const lfoGain = ctx.createGain();
                lfo.frequency.value = 0.3;
                lfoGain.gain.value = 0.3;
                lfo.connect(lfoGain);
                lfoGain.connect(gainNode.gain);
                lfo.start();
                break;
            default: return;
        }

        sourceNode.connect(gainNode);
        sourceNode.start();
        playing = true;
        currentType = type;
    }

    function stop() {
        if (sourceNode) {
            try { sourceNode.stop(); } catch (e) { }
            sourceNode.disconnect();
            sourceNode = null;
        }
        if (gainNode) { gainNode.disconnect(); gainNode = null; }
        playing = false;
        currentType = 'none';
    }

    function setVolume(vol) {
        if (gainNode) gainNode.gain.value = vol / 100;
    }

    function toggle(type, volume) {
        if (playing && currentType === type) {
            stop();
        } else {
            play(type, volume);
        }
        return playing;
    }

    function isPlaying() { return playing; }

    return { play, stop, setVolume, toggle, isPlaying };
})();
