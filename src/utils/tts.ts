export function speak(text: string): void {
    stop();
    
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1.5;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;
    
    speechSynthesis.speak(utterance);
}

export function stop(): void {
    speechSynthesis.cancel();
}

export function isSpeaking(): boolean {
    return speechSynthesis.speaking;
}
