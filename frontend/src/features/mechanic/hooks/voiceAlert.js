/** Two-tone chime + spoken alert so a mechanic on a bike hears new jobs without looking at the phone. */
export function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880, 990].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.14, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.18 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.32);
    });
  } catch {
    /* audio is blocked until the user interacts with the page */
  }
}

export function speak(text, lang = 'hi') {
  if (!('speechSynthesis' in window)) return;
  try {
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
    const voice = window.speechSynthesis.getVoices().find((v) => v.lang?.toLowerCase().startsWith(utterance.lang.toLowerCase().slice(0, 2)));
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(utterance);
  } catch {
    /* speech not available */
  }
}
