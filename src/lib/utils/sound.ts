export function playTimerSound(stopping: boolean) {
  try {
    const audio = new AudioContext();
    const tone = audio.createOscillator();
    const gain = audio.createGain();
    tone.type = "sine";
    tone.frequency.value = stopping ? 660 : 440;
    gain.gain.setValueAtTime(0.08, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + 0.19);
    tone.connect(gain).connect(audio.destination);
    tone.onended = () => { void audio.close().catch(() => {}); };
    tone.start();
    tone.stop(audio.currentTime + 0.2);
  } catch {
    // Timer controls remain usable if audio is unavailable.
  }
}
