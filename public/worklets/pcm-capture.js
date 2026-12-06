// AudioWorklet: converts microphone audio (any sample rate) into 16 kHz,
// 16-bit mono PCM chunks (~40 ms each) for the Gemini Live API, and reports
// the input level for the UI meter.
const TARGET_RATE = 16000;
const CHUNK = 640; // 40 ms at 16 kHz

class PcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.ratio = sampleRate / TARGET_RATE;
    this.acc = 0;
    this.sum = 0;
    this.count = 0;
    this.out = new Int16Array(CHUNK);
    this.n = 0;
    this.energy = 0;
    this.energyCount = 0;
  }

  process(inputs) {
    const channel = inputs[0] && inputs[0][0];
    if (!channel) return true;

    for (let i = 0; i < channel.length; i++) {
      const s = channel[i];
      this.energy += s * s;
      this.energyCount++;
      // Box-filter decimation: average the input samples that fall into each output sample.
      this.sum += s;
      this.count++;
      this.acc += 1;
      if (this.acc >= this.ratio) {
        this.acc -= this.ratio;
        const v = Math.max(-1, Math.min(1, this.sum / this.count));
        this.sum = 0;
        this.count = 0;
        this.out[this.n++] = v < 0 ? v * 0x8000 : v * 0x7fff;
        if (this.n === CHUNK) {
          const level = Math.sqrt(this.energy / this.energyCount);
          this.energy = 0;
          this.energyCount = 0;
          const pcm = this.out.slice(0);
          this.port.postMessage({ pcm: pcm.buffer, level }, [pcm.buffer]);
          this.n = 0;
        }
      }
    }
    return true;
  }
}

registerProcessor('pcm-capture', PcmCapture);
