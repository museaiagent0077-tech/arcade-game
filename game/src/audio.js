// Prism Panic — sound. One job: tiny synthesised blips through WebAudio,
// no audio files and no network. The context is created on the first user
// gesture, so browsers that block autoplay stay quiet until play starts.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx === null) {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      ctx = new AudioContext();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freq, duration, type, volume, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const now = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    catch(combo) {
      const base = 520 + combo * 60;
      blip(base, 0.12, 'sine', 0.16, base * 1.5);
    },
    wrong() {
      blip(160, 0.28, 'sawtooth', 0.14, 70);
    },
    cycle() {
      blip(740, 0.06, 'triangle', 0.1);
    },
    waveClear() {
      blip(523, 0.1, 'triangle', 0.14);
      setTimeout(() => blip(659, 0.1, 'triangle', 0.14), 90);
      setTimeout(() => blip(784, 0.16, 'triangle', 0.16), 180);
    },
    gameOver() {
      blip(392, 0.22, 'triangle', 0.16, 330);
      setTimeout(() => blip(311, 0.22, 'triangle', 0.16, 262), 200);
      setTimeout(() => blip(233, 0.4, 'triangle', 0.16, 175), 400);
    },
  };
}
