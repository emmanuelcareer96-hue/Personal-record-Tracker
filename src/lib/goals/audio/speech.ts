/**
 * Web Speech API Voice-Over Engine.
 * Provides clear, professional spoken announcements for task kicks,
 * nudges, and strong alarms directly in browser.
 */

export interface SpeechOptions {
  pitch?: number;
  rate?: number;
  voiceName?: string;
  volume?: number;
}

class SpeechEngine {
  private isSupported(): boolean {
    return typeof window !== "undefined" && "speechSynthesis" in window;
  }

  /**
   * Speaks an announcement string out loud.
   */
  public speak(text: string, options?: SpeechOptions): Promise<void> {
    return new Promise((resolve) => {
      if (!this.isSupported()) {
        resolve();
        return;
      }

      window.speechSynthesis.cancel(); // Cancel any lingering speech

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = options?.pitch ?? 1.0;
      utterance.rate = options?.rate ?? 1.0;
      utterance.volume = options?.volume ?? 1.0;

      const voices = window.speechSynthesis.getVoices();
      if (options?.voiceName) {
        const matched = voices.find((v) => v.name === options.voiceName);
        if (matched) utterance.voice = matched;
      } else {
        // Prefer natural English voices (e.g. Google US English, Samantha, Daniel)
        const preferred = voices.find(
          (v) =>
            v.lang.startsWith("en") &&
            (v.name.includes("Google") || v.name.includes("Natural") || v.name.includes("Enhanced"))
        );
        if (preferred) utterance.voice = preferred;
      }

      utterance.onend = () => resolve();
      utterance.onerror = () => resolve();

      window.speechSynthesis.speak(utterance);
    });
  }

  public stop(): void {
    if (this.isSupported()) {
      window.speechSynthesis.cancel();
    }
  }

  public getVoices(): SpeechSynthesisVoice[] {
    if (!this.isSupported()) return [];
    return window.speechSynthesis.getVoices();
  }
}

export const speechEngine = new SpeechEngine();
