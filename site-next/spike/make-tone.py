# Generates public/tone.wav (20 s, 220 Hz, mono 8 kHz) used by the audio persistence test.
import wave, struct, math
w = wave.open('public/tone.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(8000)
w.writeframes(b''.join(struct.pack('<h', int(8000 * math.sin(2 * math.pi * 220 * i / 8000))) for i in range(8000 * 20)))
w.close()
