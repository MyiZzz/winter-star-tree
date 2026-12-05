const BAR_LENGTH = 7.2;
const CHORDS = [
  { pad: [45, 52, 59, 64], bells: [76, 83, 78] },
  { pad: [42, 49, 57, 64], bells: [73, 81] },
  { pad: [38, 50, 57, 66], bells: [74, 78, 85] },
  { pad: [40, 47, 57, 66], bells: [76, 81, 71] },
];
const frequency = (note) => 440 * 2 ** ((note - 69) / 12);

export function createSound() {
  let context;
  let playing;
  let revision = 0;

  function tone(session, hz, at, { volume, attack, hold = 0, duration, type = 'sine' }) {
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = hz;
    envelope.gain.setValueAtTime(0, at);
    envelope.gain.linearRampToValueAtTime(volume, at + attack);
    envelope.gain.setValueAtTime(volume, at + attack + hold);
    envelope.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    oscillator.connect(envelope).connect(session.output);

    session.voices.add(oscillator);
    oscillator.addEventListener('ended', () => {
      oscillator.disconnect();
      envelope.disconnect();
      session.voices.delete(oscillator);
    }, { once: true });
    oscillator.start(at);
    oscillator.stop(at + duration);
  }

  function bell(session, note, at, level) {
    const hz = frequency(note);
    tone(session, hz, at, { volume: level, attack: 0.016, duration: 2.1 });
    tone(session, hz * 2.01, at, { volume: level * 0.35, attack: 0.013, duration: 1.3 });
    tone(session, hz * 3.97, at, { volume: level * 0.12, attack: 0.01, duration: 0.65 });
  }

  function stop() {
    if (!playing) return;
    const session = playing;
    playing = undefined;
    clearInterval(session.interval);
    const now = context.currentTime;
    session.output.gain.setTargetAtTime(0, now, 0.045);
    for (const voice of session.voices) voice.stop(now + 0.3);
    setTimeout(() => session.output.disconnect(), 350);
  }

  async function setEnabled(enabled) {
    const request = ++revision;
    if (!enabled) {
      stop();
      return;
    }
    if (playing) return;

    const Audio = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Audio) throw new Error('当前浏览器不支持 Web Audio');
    context ??= new Audio();
    await context.resume();
    if (request !== revision) return;

    const output = context.createGain();
    output.gain.value = 0.64;
    output.connect(context.destination);
    const session = { output, voices: new Set(), interval: undefined, nextChime: 0 };
    playing = session;

    let nextBar = context.currentTime + 0.03;
    let index = 0;
    function schedule() {
      if (nextBar > context.currentTime + 0.24) return;
      const at = Math.max(nextBar, context.currentTime + 0.03);
      const chord = CHORDS[index];
      chord.pad.forEach((note, voice) => {
        tone(session, frequency(note), at + 0.11 * voice, {
          volume: voice === 0 ? 0.032 : 0.016,
          type: voice === 0 ? 'triangle' : 'sine',
          attack: 1.65,
          hold: 1.75,
          duration: 8.5,
        });
      });
      chord.bells.forEach((note, beat) => {
        bell(session, note, at + [1.1, 3.05, 4.24][beat], 0.036 / (1 + beat * 0.2));
      });
      index = (index + 1) % CHORDS.length;
      nextBar = at + BAR_LENGTH;
    }

    schedule();
    session.interval = setInterval(schedule, 160);
  }

  function chime() {
    if (!playing || context.state !== 'running') return;
    const now = context.currentTime;
    if (now < playing.nextChime) return;
    playing.nextChime = now + 0.18;
    bell(playing, 81, now + 0.015, 0.046);
    bell(playing, 88, now + 0.13, 0.03);
  }

  function dispose() {
    ++revision;
    stop();
    const closing = context;
    context = undefined;
    if (closing && closing.state !== 'closed') return closing.close();
  }

  return { setEnabled, chime, dispose };
}
