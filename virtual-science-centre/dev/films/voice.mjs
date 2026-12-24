// Records the commentary of a film with ElevenLabs, one clip a line, and measures it:
//   node dev/films/voice.mjs <film> [line id…]
// A line is only recorded when its words have changed since its last recording (dev/films/voice/<film>/lines.json), so that nothing is paid
// for twice. The key is not in this project: the network adds it, or set XI_API_KEY. Then it writes src/films/<film>/voice.data.ts.
import { execFileSync, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'vite';

const [film, ...only] = process.argv.slice(2);
const VOICE = 'JBFqnCBsd6RMkjVDRZzb'; // "George", a warm British storyteller, one of the service's own voices
const MODEL = 'eleven_multilingual_v2';
const SETTINGS = { stability: 0.52, similarity_boost: 0.78, style: 0.12, use_speaker_boost: true, speed: 0.95 };
const root = new URL('../../', import.meta.url).pathname;
const dir = `${root}dev/films/voice/${film}`;
mkdirSync(dir, { recursive: true });
const book = existsSync(`${dir}/lines.json`) ? JSON.parse(readFileSync(`${dir}/lines.json`, 'utf8')) : {};
const vite = await createServer({ root, configFile: false, server: { middlewareMode: true }, logLevel: 'error', cacheDir: `${process.env.WORK ?? '/tmp'}/vite-voice`, optimizeDeps: { noDiscovery: true } });
const { SCRIPT } = await vite.ssrLoadModule(`/src/films/${film}/script.ts`);
await vite.close();

/** how a line is read out: numbers with a space in them are said as words */
const SAID = [[/20 000/g, 'twenty thousand'], [/40 000/g, 'forty thousand'], [/11 000/g, 'eleven thousand'], [/67 000/g, 'sixty-seven thousand'], [/300 000/g, 'three hundred thousand']];
const spoken = (s) => SAID.reduce((a, [from, to]) => a.replace(from, to), s);
const text = (l) => (l ? l.say.map(spoken).join(' ') : undefined);
let paid = 0;
for (const [i, l] of SCRIPT.entries()) {
  if (only.length && !only.includes(l.id)) continue;
  const said = text(l);
  if (/\d \d/.test(said)) throw new Error(`Say how to read the number in ${l.id}: ${said}`);
  const hash = createHash('sha256').update(JSON.stringify([said, VOICE, MODEL, SETTINGS])).digest('hex').slice(0, 16);
  if (book[l.id]?.hash === hash && existsSync(`${dir}/${l.id}.mp3`)) continue;
  const body = JSON.stringify({ text: said, model_id: MODEL, voice_settings: SETTINGS, previous_text: text(SCRIPT[i - 1]), next_text: text(SCRIPT[i + 1]) });
  const key = process.env.XI_API_KEY ? ['-H', `xi-api-key: ${process.env.XI_API_KEY}`] : [];
  const answer = JSON.parse(execFileSync('curl', ['-sS', '-m', '90', '-X', 'POST', '-H', 'content-type: application/json', ...key, '--data-binary', '@-', `https://api.elevenlabs.io/v1/text-to-speech/${VOICE}/with-timestamps?output_format=mp3_44100_192`], { input: body, maxBuffer: 1 << 28 }).toString());
  if (!answer.audio_base64) throw new Error(`${l.id}: ${JSON.stringify(answer).slice(0, 400)}`);
  writeFileSync(`${dir}/${l.id}.mp3`, Buffer.from(answer.audio_base64, 'base64'));
  const { characters, character_start_times_seconds: starts, character_end_times_seconds: ends } = answer.alignment;
  if (characters.join('') !== said) throw new Error(`${l.id}: the times do not fit the words`);
  let at = 0;
  const pieces = l.say.map((s) => {
    const n = at;
    at += spoken(s).length + 1;
    return +starts[n].toFixed(2);
  });
  book[l.id] = { hash, seconds: +(ends[ends.length - 1] + 0.12).toFixed(2), starts: pieces.map((p, k) => (k ? p : 0)), words: said };
  writeFileSync(`${dir}/lines.json`, `${JSON.stringify(book, null, 1)}\n`);
  paid += said.length;
  console.log(l.id, book[l.id].seconds, 's,', said.length, 'characters');
}
const rows = SCRIPT.filter((l) => book[l.id]).map((l) => `  ${l.id}: { seconds: ${book[l.id].seconds}, starts: [${book[l.id].starts.join(', ')}] },`);
writeFileSync(`${root}src/films/${film}/voice.data.ts`, `// How long each line of the commentary is, measured from the recording by dev/films/voice.mjs. Do not edit by hand.\nimport type { Voice } from '../kit/script';\n\nexport const VOICE: Voice = {\n${rows.join('\n')}\n};\n`);
console.log(`${rows.length} of ${SCRIPT.length} lines, ${paid} characters this time`);
void spawnSync;
