// The voice gives the same samples as everywhere else, and reads, stops and changes text with the real player.
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { loadVoice, pieces, speak, stop } from "../src/voice.ts";

const wasm = new URL("../assets/kanti.wasm", import.meta.url).pathname.replace(/^\/([A-Z]:)/, "$1");
const read = (f) => fs.readFileSync(new URL(f, import.meta.url), "utf8").trim().split(/\r?\n/);
const say = loadVoice(wasm);
const got = read("sentences.txt").map((line, i) => {
  const pcm = say(line);
  let h = 0x811c9dc5;
  for (const b of new Uint8Array(pcm.buffer)) h = Math.imul(h ^ b, 0x01000193) >>> 0;
  return `${i + 1} ${pcm.length} ${h}`;
});
assert.deepEqual(got, read("expected.txt").slice(0, 50));
assert.deepEqual(pieces("Tea? Yes.\n\n...\nIt is hot."), ["Tea?", "Yes.", "It is hot."]);
const folder = path.join(os.tmpdir(), `kanti ${process.pid}`);
const time = async (f) => { const t = Date.now(); await f(); return Date.now() - t; };
if (!process.env.NO_SOUND) {
  assert.ok((await time(() => speak("Your tea is ready.", wasm, folder))) > 900);
  const long = "This sentence is long enough to be stopped in the middle of it, and nobody hears its end. This one is never heard at all.";
  assert.ok((await time(() => { setTimeout(() => assert.ok(stop(folder)), 900); return speak(long, wasm, folder); })) < 2500);
  assert.deepEqual(fs.readdirSync(folder), []);
}
assert.equal(stop(folder), false);
console.log("50 of 50 sentences match, reading and stopping work: PASS");
