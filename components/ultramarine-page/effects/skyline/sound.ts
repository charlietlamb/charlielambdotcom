// Created only on a user gesture, with no assets or stored preferences.
export function ambience() {
  const ctx = new AudioContext();
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
  const samples = noise.getChannelData(0);
  for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;

  function tone(hz: number, volume = 0) {
    const gain = ctx.createGain();
    gain.gain.value = volume;
    gain.connect(ctx.destination);
    const source = ctx.createOscillator();
    source.frequency.value = hz;
    source.connect(gain);
    source.start();
    return { pitch: source.frequency, level: gain.gain };
  }
  function air(cutoff: number, pan = 0) {
    const layer = ctx.createBufferSource();
    layer.loop = true;
    layer.buffer = noise;
    const filter = ctx.createBiquadFilter(),
      stereo = ctx.createStereoPanner(),
      gain = ctx.createGain();
    gain.gain.value = 0;
    filter.frequency.value = cutoff;
    stereo.pan.value = pan;
    layer
      .connect(filter)
      .connect(stereo)
      .connect(gain)
      .connect(ctx.destination);
    layer.start(0, Math.random() * 2);
    return { pitch: filter.frequency, pan: stereo.pan, level: gain.gain };
  }
  tone(50, 0.018);
  tone(100.3, 0.009);
  const boost = tone(36),
    wind = air(600),
    street = air(190, -0.19),
    train = air(460);
  function set(param: AudioParam, value: number) {
    param.setTargetAtTime(value, ctx.currentTime, 0.12);
  }
  return {
    update(y: number, pace: number, distance: number, bearing: number) {
      const above = Math.min(1, Math.max(0, (y - 20) / 320));
      const nearby = Math.max(0, 1 - distance / 135);
      set(wind.pitch, 520 + pace * 1500 + above * 400);
      set(wind.level, 0.009 + 0.061 * above + 0.09 * pace);
      set(street.level, 0.1 * Math.max(0, 1 - Math.abs(y + 37) / 110));
      set(train.pan, Math.sin(bearing));
      set(train.pitch, 330 + 450 * nearby);
      set(
        train.level,
        nearby * nearby * (0.21 + 0.06 * Math.sin(ctx.currentTime * 33)),
      );
      set(boost.level, 0.054 * pace * pace);
      set(boost.pitch, 36 + 47 * pace);
    },
    stop: () => ctx.close(),
  };
}
