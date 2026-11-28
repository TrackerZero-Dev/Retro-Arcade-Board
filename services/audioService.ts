
import { SoundEvent } from "../types";

interface MusicProfile {
  tempo: number;
  notes: number[];
  oscType: OscillatorType;
  attack: number;
  decay: number;
  filterFreq?: number;
}

class AudioService {
  private ctx: AudioContext | null = null;
  private musicGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private musicVolume: number = 0.3;
  private sfxVolume: number = 0.4;
  private isPlayingMusic: boolean = false;
  private nextNoteTime: number = 0;
  private timerID: number | null = null;
  private musicSequence: number = 0;
  private initialized: boolean = false;
  private currentTheme: string = 'Cyberpunk';

  // Musical Profiles for each theme
  private profiles: Record<string, MusicProfile> = {
    'Cyberpunk': {
      tempo: 0.2, // Fast
      oscType: 'sawtooth',
      attack: 0.01,
      decay: 0.1,
      notes: [110, 110, 130.81, 130.81, 146.83, 146.83, 98, 98], // Driving Bass
      filterFreq: 2000
    },
    'Retro Handheld': {
      tempo: 0.25, // Standard
      oscType: 'square',
      attack: 0.001,
      decay: 0.15,
      // Classic-ish intervals
      notes: [329.63, 246.94, 261.63, 293.66, 261.63, 246.94, 220.00, 246.94], 
      filterFreq: 8000
    },
    'Vaporwave': {
      tempo: 0.35, // Slow, chill
      oscType: 'triangle',
      attack: 0.05,
      decay: 0.3,
      // Major 7th feel
      notes: [130.81, 164.81, 196.00, 246.94, 196.00, 164.81, 130.81, 98.00], 
      filterFreq: 800
    },
    'Dark Mode': {
      tempo: 0.4, // Very slow
      oscType: 'sine',
      attack: 0.1,
      decay: 0.4,
      notes: [55, 0, 65.41, 0, 49, 0, 73.42, 0], // Deep sub bass with pauses
      filterFreq: 400
    }
  };

  constructor() {
    // Postpone initialization
  }

  public init() {
    if (this.initialized) return;
    
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      this.ctx = new AudioContextClass();
      
      this.musicGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.musicGain.gain.value = this.musicVolume;
      this.sfxGain.gain.value = this.sfxVolume;

      this.musicGain.connect(this.ctx.destination);
      this.sfxGain.connect(this.ctx.destination);
      
      this.initialized = true;
    }
  }

  public setTheme(themeName: string) {
    if (this.profiles[themeName]) {
      this.currentTheme = themeName;
    }
  }

  public resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  public setVolumes(music: number, sfx: number) {
    this.musicVolume = music / 100;
    this.sfxVolume = sfx / 100;
    
    if (this.musicGain) {
        this.musicGain.gain.setTargetAtTime(this.musicVolume, this.ctx?.currentTime || 0, 0.1);
    }
    if (this.sfxGain) {
        this.sfxGain.gain.setTargetAtTime(this.sfxVolume, this.ctx?.currentTime || 0, 0.1);
    }
  }

  // --- Music Scheduler ---

  public startMusic() {
    if (!this.initialized) this.init();
    this.resume();
    
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.musicSequence = 0;
    this.nextNoteTime = this.ctx!.currentTime;
    this.scheduler();
  }

  public stopMusic() {
    this.isPlayingMusic = false;
    if (this.timerID !== null) {
      window.clearTimeout(this.timerID);
      this.timerID = null;
    }
  }

  private scheduler() {
    if (!this.ctx || !this.isPlayingMusic) return;

    // Schedule ahead
    while (this.nextNoteTime < this.ctx.currentTime + 0.1) {
      this.playNote(this.nextNoteTime);
      const profile = this.profiles[this.currentTheme] || this.profiles['Cyberpunk'];
      this.nextNoteTime += profile.tempo;
    }
    
    this.timerID = window.setTimeout(() => this.scheduler(), 25);
  }

  private playNote(time: number) {
    if (!this.ctx || !this.musicGain) return;

    const profile = this.profiles[this.currentTheme] || this.profiles['Cyberpunk'];

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    // Optional Filter for nicer sound
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = profile.filterFreq || 1000;

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.musicGain);

    // Get frequency (loop through notes)
    const noteIndex = this.musicSequence % profile.notes.length;
    const freq = profile.notes[noteIndex];

    if (freq > 0) { // 0 is a rest
        osc.type = profile.oscType;
        osc.frequency.value = freq;
        
        // Envelope
        gain.gain.setValueAtTime(0, time);
        gain.gain.linearRampToValueAtTime(0.5, time + profile.attack);
        gain.gain.exponentialRampToValueAtTime(0.01, time + profile.attack + profile.decay);

        osc.start(time);
        osc.stop(time + profile.attack + profile.decay + 0.1);
    }

    // Rhythm: Hi-hats and Kicks logic based on sequence
    if (this.currentTheme === 'Dark Mode') {
       // Sparse percussion
       if (this.musicSequence % 8 === 0) this.playKick(time);
    } else {
       // Standard beat
       if (this.musicSequence % 2 !== 0) this.playHiHat(time);
       if (this.musicSequence % 4 === 0) this.playKick(time);
    }

    this.musicSequence++;
  }

  private playHiHat(time: number) {
      if (!this.ctx || !this.musicGain) return;
      
      // Different hats for different themes
      const isRetro = this.currentTheme === 'Retro Handheld';
      
      const bufferSize = this.ctx.sampleRate * 0.05;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
          data[i] = isRetro ? (Math.random() > 0.5 ? 1 : -1) : (Math.random() * 2 - 1);
      }
      
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      
      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'highpass';
      noiseFilter.frequency.value = isRetro ? 3000 : 7000;
      
      const noiseEnvelope = this.ctx.createGain();
      noiseEnvelope.gain.setValueAtTime(isRetro ? 0.15 : 0.3, time);
      noiseEnvelope.gain.exponentialRampToValueAtTime(0.01, time + 0.05);
      
      noise.connect(noiseFilter);
      noiseFilter.connect(noiseEnvelope);
      noiseEnvelope.connect(this.musicGain);
      
      noise.start(time);
  }

  private playKick(time: number) {
     if (!this.ctx || !this.musicGain) return;
     
     const isChill = this.currentTheme === 'Vaporwave';
     
     const osc = this.ctx.createOscillator();
     const gain = this.ctx.createGain();
     
     osc.connect(gain);
     gain.connect(this.musicGain);
     
     osc.frequency.setValueAtTime(isChill ? 100 : 150, time);
     osc.frequency.exponentialRampToValueAtTime(0.01, time + 0.5);
     
     gain.gain.setValueAtTime(isChill ? 0.6 : 0.8, time);
     gain.gain.exponentialRampToValueAtTime(0.01, time + 0.5);
     
     osc.start(time);
     osc.stop(time + 0.5);
  }

  // --- Sound Effects ---
  // (Kept mostly the same, ensuring initialized check)
  public playSound(event: SoundEvent) {
    if (!this.ctx || !this.initialized) return;
    this.resume();

    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.sfxGain!);

    switch (event) {
      case 'move':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(600, t);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
        osc.start(t);
        osc.stop(t + 0.05);
        break;

      case 'rotate':
        osc.type = 'square';
        osc.frequency.setValueAtTime(400, t);
        osc.frequency.linearRampToValueAtTime(600, t + 0.05);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;
      
      case 'place':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(400, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;

      case 'drop':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(200, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.2);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.2);
        osc.start(t);
        osc.stop(t + 0.2);
        break;
        
      case 'hardDrop':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(10, t + 0.2);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.2);
        osc.start(t);
        osc.stop(t + 0.2);
        break;
      
      case 'pongHit':
        switch (this.currentTheme) {
          case 'Cyberpunk':
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(800, t);
            osc.frequency.exponentialRampToValueAtTime(400, t + 0.08);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.08);
            break;
          case 'Retro Handheld':
            osc.type = 'square';
            osc.frequency.setValueAtTime(440, t);
            gain.gain.setValueAtTime(0.15, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
            break;
          case 'Vaporwave':
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(523.25, t);
            gain.gain.setValueAtTime(0.2, t);
            gain.gain.linearRampToValueAtTime(0.1, t + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
            break;
          default: // Dark Mode
            osc.type = 'sine';
            osc.frequency.setValueAtTime(350, t);
            gain.gain.setValueAtTime(0.1, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
            break;
        }
        osc.start(t);
        osc.stop(t + 0.2);
        break;

      case 'pongCriticalHit':
        switch (this.currentTheme) {
          case 'Cyberpunk': {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(400, t);
            osc.frequency.exponentialRampToValueAtTime(50, t + 0.2);
            gain.gain.setValueAtTime(0.2, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
            
            // Add noise burst
            const noise = this.ctx.createBufferSource();
            const bufferSize = this.ctx.sampleRate * 0.1;
            const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
            noise.buffer = buffer;
            const noiseGain = this.ctx.createGain();
            noiseGain.gain.setValueAtTime(0.1, t);
            noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
            noise.connect(noiseGain);
            noiseGain.connect(this.sfxGain!);
            noise.start(t);
            break;
          }
          case 'Retro Handheld':
            osc.type = 'square';
            osc.frequency.setValueAtTime(220, t);
            gain.gain.setValueAtTime(0.2, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.15);
            break;
          case 'Vaporwave': {
            // Play a chord
            const freqs = [523.25, 659.25, 783.99];
            freqs.forEach((freq, i) => {
              const o = this.ctx!.createOscillator();
              o.type = 'triangle';
              o.frequency.value = freq;
              const g = this.ctx!.createGain();
              g.gain.setValueAtTime(0, t);
              g.gain.linearRampToValueAtTime(0.1, t + 0.05 + i*0.02);
              g.gain.exponentialRampToValueAtTime(0.01, t + 0.3);
              o.connect(g);
              g.connect(this.sfxGain!);
              o.start(t);
              o.stop(t+0.3);
            });
            // no need for the default osc
            osc.disconnect();
            break;
          }
          default: // Dark Mode
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(150, t);
            gain.gain.setValueAtTime(0.2, t);
            gain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);
            break;
        }
        osc.start(t);
        osc.stop(t + 0.2);
        break;
      
      case 'pongWall':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, t);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;

      case 'clear':
        const notes = [523.25, 659.25, 783.99, 1046.50]; 
        notes.forEach((freq, i) => {
            const o = this.ctx!.createOscillator();
            const g = this.ctx!.createGain();
            o.type = 'square';
            o.frequency.value = freq;
            o.connect(g);
            g.connect(this.sfxGain!);
            
            const start = t + i * 0.05;
            g.gain.setValueAtTime(0, start);
            g.gain.linearRampToValueAtTime(0.1, start + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, start + 0.3);
            o.start(start);
            o.stop(start + 0.3);
        });
        break;

      case 'eat':
        // High pitched cute blip
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, t);
        osc.frequency.exponentialRampToValueAtTime(1760, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;
      
      case 'flap':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(1200, t + 0.05);
        gain.gain.setValueAtTime(0.05, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.05);
        osc.start(t);
        osc.stop(t + 0.05);
        break;

      case 'scorePoint':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1046.50, t); // C6
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;
        
      case 'levelUp':
        const lvlNotes = [440, 554, 659, 880, 1108, 1318]; 
        lvlNotes.forEach((freq, i) => {
            const o = this.ctx!.createOscillator();
            const g = this.ctx!.createGain();
            o.type = 'sawtooth';
            o.frequency.value = freq;
            o.connect(g);
            g.connect(this.sfxGain!);
            
            const start = t + i * 0.06;
            g.gain.setValueAtTime(0, start);
            g.gain.linearRampToValueAtTime(0.1, start + 0.02);
            g.gain.exponentialRampToValueAtTime(0.001, start + 0.4);
            o.start(start);
            o.stop(start + 0.4);
        });
        break;

      case 'gameOver':
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.exponentialRampToValueAtTime(10, t + 1.5);
        
        const lfo = this.ctx.createOscillator();
        lfo.frequency.value = 10;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 50;
        lfo.connect(lfoGain);
        lfoGain.connect(osc.frequency);
        lfo.start(t);
        lfo.stop(t + 1.5);

        gain.gain.setValueAtTime(0.3, t);
        gain.gain.linearRampToValueAtTime(0, t + 1.5);
        osc.start(t);
        osc.stop(t + 1.5);
        break;

      case 'merge': {
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const mergeGain = this.ctx.createGain();
        osc1.connect(mergeGain);
        osc2.connect(mergeGain);
        mergeGain.connect(this.sfxGain!);

        osc1.type = 'sine';
        osc2.type = 'triangle';

        osc1.frequency.setValueAtTime(440, t);
        osc2.frequency.setValueAtTime(440 * 1.5, t);
        
        mergeGain.gain.setValueAtTime(0, t);
        mergeGain.gain.linearRampToValueAtTime(0.15, t + 0.02);
        mergeGain.gain.exponentialRampToValueAtTime(0.01, t + 0.2);

        osc1.start(t);
        osc2.start(t);
        osc1.stop(t + 0.2);
        osc2.stop(t + 0.2);
        break;
      }
      
      case 'spawn':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(1000, t);
        osc.frequency.exponentialRampToValueAtTime(800, t + 0.1);
        gain.gain.setValueAtTime(0.08, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;
      
      case 'shoot':
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, t);
        osc.frequency.linearRampToValueAtTime(600, t + 0.1);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.linearRampToValueAtTime(0, t + 0.1);
        osc.start(t);
        osc.stop(t + 0.1);
        break;

      case 'pop':
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, t);
        osc.frequency.exponentialRampToValueAtTime(1200, t + 0.05);
        gain.gain.setValueAtTime(0.2, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
        osc.start(t);
        osc.stop(t + 0.05);
        break;

      case 'bounce':
        osc.type = 'square';
        osc.frequency.setValueAtTime(150, t);
        osc.frequency.exponentialRampToValueAtTime(50, t + 0.05);
        gain.gain.setValueAtTime(0.1, t);
        gain.gain.exponentialRampToValueAtTime(0.01, t + 0.05);
        osc.start(t);
        osc.stop(t + 0.05);
        break;

      // Rock Paper Scissors
      case 'rpsShoot': {
        // A quick "swish" noise
        const bufferSize = this.ctx.sampleRate * 0.1;
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;
        
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(1000, t);
        filter.frequency.exponentialRampToValueAtTime(3000, t + 0.1);
        
        const noiseGain = this.ctx.createGain();
        noiseGain.gain.setValueAtTime(0.1, t);
        noiseGain.gain.exponentialRampToValueAtTime(0.01, t + 0.1);
        
        noise.connect(filter);
        filter.connect(noiseGain);
        noiseGain.connect(this.sfxGain!);
        noise.start(t);
        break;
      }

      case 'rpsWin': {
        // Fanfare arpeggio
        const freqs = [440, 554.37, 659.25, 880]; // A Major
        freqs.forEach((f, i) => {
           const o = this.ctx!.createOscillator();
           o.type = 'triangle';
           o.frequency.value = f;
           const g = this.ctx!.createGain();
           g.gain.setValueAtTime(0, t + i * 0.05);
           g.gain.linearRampToValueAtTime(0.1, t + i * 0.05 + 0.05);
           g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + 0.3);
           o.connect(g);
           g.connect(this.sfxGain!);
           o.start(t + i * 0.05);
           o.stop(t + i * 0.05 + 0.4);
        });
        break;
      }

      case 'rpsLose': {
        // Dissonant descending
        const freqs = [300, 212, 150]; 
        freqs.forEach((f, i) => {
           const o = this.ctx!.createOscillator();
           o.type = 'sawtooth';
           o.frequency.value = f;
           const g = this.ctx!.createGain();
           g.gain.setValueAtTime(0, t + i * 0.1);
           g.gain.linearRampToValueAtTime(0.1, t + i * 0.1 + 0.05);
           g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.1 + 0.4);
           o.connect(g);
           g.connect(this.sfxGain!);
           o.start(t + i * 0.1);
           o.stop(t + i * 0.1 + 0.5);
        });
        break;
      }
      
      case 'rpsDraw': {
        // Dull double thud
        [0, 0.15].forEach(offset => {
           const o = this.ctx!.createOscillator();
           o.type = 'square';
           o.frequency.setValueAtTime(150, t + offset);
           o.frequency.exponentialRampToValueAtTime(50, t + offset + 0.1);
           const g = this.ctx!.createGain();
           g.gain.setValueAtTime(0.1, t + offset);
           g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.1);
           o.connect(g);
           g.connect(this.sfxGain!);
           o.start(t + offset);
           o.stop(t + offset + 0.1);
        });
        break;
      }
    }
  }
}

export const audioService = new AudioService();
