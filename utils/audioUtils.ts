
let audioCtx: AudioContext | null = null;

const ensureAudioContext = (): boolean => {
    if (typeof window === 'undefined') return false;
    if (audioCtx && audioCtx.state === 'running') return true;

    if (!audioCtx) {
        try {
            audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        } catch (e) {
            console.error("AudioContext not supported.", e);
            return false;
        }
    }
    
    return true;
};

// Sound definitions enhanced for notification-like sounds
const SOUNDS: Record<string, { freq: number; duration: number; delay: number; type?: OscillatorType; slideTo?: number }[]> = {
  // Estilo "Notificación WhatsApp" (Silbido suave)
  whistle: [
    { freq: 800, duration: 0.1, delay: 0, type: 'sine', slideTo: 1500 }, // Sube de tono
    { freq: 1500, duration: 0.2, delay: 0.15, type: 'sine', slideTo: 1000 }, // Baja suave
  ],
  // Estilo "iPhone Ding" (Vidrio)
  ding: [
    { freq: 2000, duration: 0.05, delay: 0, type: 'triangle' },
    { freq: 2500, duration: 0.4, delay: 0.05, type: 'sine' },
  ],
  // Estilo Gamer (Retro)
  retro: [
    { freq: 440, duration: 0.1, delay: 0, type: 'square' },
    { freq: 880, duration: 0.1, delay: 0.1, type: 'square' },
  ],
  // Clásicos
  sonar: [
    { freq: 800, duration: 0.1, delay: 0, type: 'sine' },
    { freq: 1200, duration: 0.3, delay: 0.15, type: 'sine' },
  ],
  siren: [
    { freq: 600, duration: 0.4, delay: 0, type: 'sawtooth', slideTo: 900 },
    { freq: 900, duration: 0.4, delay: 0.4, type: 'sawtooth', slideTo: 600 },
  ],
  beep: [
    { freq: 1500, duration: 0.1, delay: 0, type: 'sine' },
    { freq: 1500, duration: 0.1, delay: 0.2, type: 'sine' },
  ],
  bell: [
    { freq: 2200, duration: 0.05, delay: 0, type: 'triangle' },
    { freq: 2800, duration: 0.4, delay: 0.05, type: 'sine' },
  ],
};

// Vibration definitions
const VIBRATIONS = {
  long: [1000], // 1 second solid
  double: [400, 100, 400], // two pulses
  short: [200], // one short pulse
  triple: [100, 50, 100, 50, 100], // quick buzz
};

interface AlertOptions {
  repeat?: number;
  onRepeat?: () => void;
}

/**
 * Plays a synthesized alarm sound and vibration pattern, with repeat functionality.
 */
export const playCustomAlert = async (
  sound: string = 'whistle',
  vibration: string = 'long',
  options: AlertOptions = {}
) => {
  const { repeat = 1, onRepeat } = options;
  if (!ensureAudioContext() || !audioCtx) return;

  if (audioCtx.state === 'suspended') {
    try {
      await audioCtx.resume();
    } catch (e) {
      console.warn("Failed to resume audio context.", e);
      return;
    }
  }

  const playSingleAlert = () => {
    try {
      // Play Sound
      const soundSequence = SOUNDS[sound] || SOUNDS.whistle;
      soundSequence.forEach(tone => {
        if (!audioCtx) return;
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        oscillator.type = tone.type || 'sine';
        
        const startTime = audioCtx.currentTime + tone.delay;
        const endTime = startTime + tone.duration;

        oscillator.frequency.setValueAtTime(tone.freq, startTime);
        if (tone.slideTo) {
            oscillator.frequency.linearRampToValueAtTime(tone.slideTo, endTime);
        }

        // Envelope for smoother sound (remove clicking pop)
        gainNode.gain.setValueAtTime(0, startTime);
        gainNode.gain.linearRampToValueAtTime(0.5, startTime + 0.01);
        gainNode.gain.exponentialRampToValueAtTime(0.001, endTime);

        oscillator.start(startTime);
        oscillator.stop(endTime);
      });

      // Vibrate
      if (navigator.vibrate) {
        const vibrationPattern = VIBRATIONS[vibration as keyof typeof VIBRATIONS] || VIBRATIONS.long;
        navigator.vibrate(vibrationPattern);
      }
      
      // Trigger visual effect callback
      if (onRepeat) {
        onRepeat();
      }

    } catch (e) {
      console.error("Error playing single alert:", e);
    }
  };

  if (repeat <= 1) {
    playSingleAlert();
  } else {
    let count = 0;
    // Play immediately first time
    playSingleAlert();
    count++;
    
    const interval = setInterval(() => {
      if (count < repeat) {
        playSingleAlert();
        count++;
      } else {
        clearInterval(interval);
      }
    }, 1500); // Interval between repeats
  }
};

/**
 * Reproduce un sonido ultra corto y casi silencioso para mantener el AudioContext
 * activo y evitar que el navegador congele la pestaña en segundo plano.
 */
export const playSilentPing = async () => {
    if (!ensureAudioContext() || !audioCtx) return;
    
    // Si está suspendido (usuario no interactuó), intentamos reanudar, pero puede fallar si no hay gesto
    if (audioCtx.state === 'suspended') {
        try { await audioCtx.resume(); } catch (e) {}
    }

    try {
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        
        // Frecuencia muy baja y volumen casi cero
        oscillator.frequency.value = 100; 
        gainNode.gain.value = 0.001; 
        
        oscillator.start();
        oscillator.stop(audioCtx.currentTime + 0.01); // Solo 10ms
    } catch(e) {
        // Ignorar errores silenciosos
    }
};
