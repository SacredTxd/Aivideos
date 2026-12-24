"""Checks a recorded commentary: joins the clips, lets a speech recogniser write down what it hears, and prints every line that differs from the script.
   python3 dev/films/hear.py <film> [the mixed sound track, to check that the words can be heard over the music]"""
import json, os, re, subprocess, sys, difflib, tempfile
film = sys.argv[1]
d = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'voice', film)
book = json.load(open(f'{d}/lines.json'))
ids = list(book)
tmp = tempfile.mkdtemp()
mixed = sys.argv[2] if len(sys.argv) > 2 else None
with open(f'{tmp}/list.txt', 'w') as f:
    for i in ids:
        f.write(f"file '{d}/{i}.mp3'\nfile '{tmp}/gap.mp3'\n")
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', '1', '-b:a', '192k', f'{tmp}/gap.mp3'], check=True)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', *(['-i', mixed] if mixed else ['-f', 'concat', '-safe', '0', '-i', f'{tmp}/list.txt']), '-ac', '1', '-b:a', '64k', f'{tmp}/all.mp3'], check=True)
key = ['-H', f"xi-api-key: {os.environ['XI_API_KEY']}"] if 'XI_API_KEY' in os.environ else []
r = json.loads(subprocess.run(['curl', '-sS', '-m', '200', '-X', 'POST', *key, '-F', f'file=@{tmp}/all.mp3', '--form-string', 'model_id=scribe_v1', '--form-string', 'language_code=en', '--form-string', 'tag_audio_events=false', 'https://api.elevenlabs.io/v1/speech-to-text'], capture_output=True).stdout)
if 'text' not in r:
    sys.exit(str(r)[:500])
words = lambda s: re.findall(r"[a-z0-9']+", s.lower().replace('’', "'"))
said = [(w, i) for i in ids for w in words(book[i]['words'])]
heard = words(r['text'])
m = difflib.SequenceMatcher(None, [w for w, _ in said], heard, autojunk=False)
bad = [(said[a][1] if a < len(said) else 'end', ' '.join(w for w, _ in said[a:b]), ' '.join(heard[c:e])) for t, a, b, c, e in m.get_opcodes() if t != 'equal']
print(len(said), 'words said,', len(heard), 'heard,', len(bad), 'differences')
for b in bad:
    print(b)
