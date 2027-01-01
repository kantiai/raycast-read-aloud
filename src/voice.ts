import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const RATE = 24000;
const LONGEST = 280;

// Two builds of the same voice. The faster one needs vector instructions, and this asks for them.
// prettier-ignore
const FAST = WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,7,1,96,2,123,123,1,123,3,2,1,0,10,11,1,9,0,32,0,32,1,253,186,1,11]));

type Exports = {
  memory: WebAssembly.Memory;
  kanti_init(): void;
  kanti_text_buf(): number;
  kanti_text_cap(): number;
  kanti_say(length: number, seed: number): number;
};

/** The voice. say() gives 24 kHz mono samples. */
export function loadVoice(wasmFile: string) {
  let chunks: Int16Array[] = [];
  const file = FAST ? wasmFile.replace(/kanti\.wasm$/, "kanti-simd.wasm") : wasmFile;
  const instance = new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync(file)), {
    env: {
      on_pcm(at: number, n: number) {
        chunks.push(new Int16Array(voice.memory.buffer, at, n).slice());
        return 0;
      },
    },
  });
  const voice = instance.exports as unknown as Exports;
  voice.kanti_init();
  return (text: string) => {
    const bytes = new TextEncoder().encode(text).subarray(0, voice.kanti_text_cap());
    chunks = [];
    new Uint8Array(voice.memory.buffer, voice.kanti_text_buf(), bytes.length).set(bytes);
    voice.kanti_say(bytes.length, 0x5eed1234);
    const all = new Int16Array(chunks.reduce((n, c) => n + c.length, 0));
    chunks.reduce((at, c) => (all.set(c, at), at + c.length), 0);
    return all;
  };
}

/** Sentences, so that the first words are heard at once, however long the text is. */
export function pieces(text: string) {
  const out: string[] = [];
  for (const line of text.split(/\n+/)) {
    for (let s of line
      .replace(/\s+/g, " ")
      .trim()
      .split(
        /(?<=[.!?]["')\]\u201d\u2019]?)(?<!\b(?:Mr|Mrs|Ms|Dr|Prof|St|Mt|Rev|[A-Z])\.) (?=["'(\u201c\u2018]?[\p{Lu}\p{N}])/u,
      )) {
      while (s.length > LONGEST) {
        const space = s.lastIndexOf(" ", LONGEST);
        out.push(s.slice(0, space > 0 ? space : LONGEST));
        s = s.slice(space > 0 ? space : LONGEST).trim();
      }
      out.push(s);
    }
  }
  return out.filter((s) => /[\p{L}\p{N}]/u.test(s));
}

export function wav(pcm: Int16Array) {
  const h = Buffer.alloc(44);
  h.write("RIFF", 0);
  h.writeUInt32LE(36 + pcm.byteLength, 4);
  h.write("WAVEfmt ", 8);
  h.writeUInt32LE(16, 16);
  h.writeUInt16LE(1, 20);
  h.writeUInt16LE(1, 22);
  h.writeUInt32LE(RATE, 24);
  h.writeUInt32LE(RATE * 2, 28);
  h.writeUInt16LE(2, 32);
  h.writeUInt16LE(16, 34);
  h.write("data", 36);
  h.writeUInt32LE(pcm.byteLength, 40);
  return Buffer.concat([h, Buffer.from(pcm.buffer, pcm.byteOffset, pcm.byteLength)]);
}

function play(file: string, onStart: (pid: number) => void) {
  const [command, args] =
    process.platform === "win32"
      ? [
          "powershell",
          ["-NoProfile", "-Command", `(New-Object Media.SoundPlayer '${file.replace(/'/g, "''")}').PlaySync()`],
        ]
      : ["/usr/bin/afplay", [file]];
  return new Promise<void>((resolve, reject) => {
    const p = spawn(command, args, { stdio: "ignore", windowsHide: true });
    p.on("spawn", () => onStart(p.pid as number));
    p.on("error", reject);
    p.on("exit", () => resolve());
  });
}

/** Ends what is being read now. The folder is shared by all commands. True if something was stopped. */
export function stop(folder: string) {
  const file = path.join(folder, "now");
  if (!fs.existsSync(file)) return false;
  const pid = Number(fs.readFileSync(file, "utf8").split(" ")[1]);
  fs.rmSync(file, { force: true });
  try {
    if (pid) process.kill(pid);
  } catch {
    // It has just ended by itself.
  }
  return true;
}

/** Reads the text aloud. A new text, or stop(), ends it. */
export async function speak(text: string, wasmFile: string, folder: string) {
  stop(folder);
  const say = loadVoice(wasmFile);
  const now = path.join(folder, "now");
  const turn = `${process.pid}-${Date.now()}`;
  const mine = () => fs.existsSync(now) && fs.readFileSync(now, "utf8").startsWith(turn);
  const file = path.join(folder, `${turn}.wav`);
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(now, turn);
  try {
    for (const piece of pieces(text)) {
      if (!mine()) return;
      fs.writeFileSync(file, wav(say(piece)));
      await play(file, (pid) => {
        if (mine()) fs.writeFileSync(now, `${turn} ${pid}`);
        else process.kill(pid);
      });
    }
  } finally {
    if (mine()) fs.rmSync(now, { force: true });
    fs.rmSync(file, { force: true });
  }
}
