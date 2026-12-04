# Тайминги слов озвучки: python transcribe.py [mp3] -> words.json (формат как в crysis/voice: [{w, t, e}])
# Нужен: pip install faster-whisper. Модель скачается при первом запуске (~1.5 ГБ для medium).
import json, sys, os
from faster_whisper import WhisperModel
HERE = os.path.dirname(os.path.abspath(__file__))
src = sys.argv[1] if len(sys.argv) > 1 else os.path.join(HERE, 'witcher3_voice_main.mp3')
m = WhisperModel('medium', device='auto', compute_type='auto')
segs, _ = m.transcribe(src, language='ru', word_timestamps=True, vad_filter=False, condition_on_previous_text=False)
W = [{'w': w.word.strip(), 't': round(w.start, 2), 'e': round(w.end, 2)} for s in segs for w in s.words]
json.dump(W, open(os.path.join(HERE, 'words.json'), 'w', encoding='utf-8'), ensure_ascii=False)
print(len(W), 'слов,', W[-1]['e'], 'с')
