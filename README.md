# Read Aloud for Raycast

Select text in any app, call Raycast, and listen. It works offline, with no account and no API key.

![The four commands: Read Selected Text, Read Clipboard, Say Text, Stop Reading](preview.png)

**[Hear the voice](https://kantiai.com/?utm_source=raycast&utm_medium=listing)**: type a sentence and listen in your browser.

## Commands

| Command | What it does |
|---|---|
| Read Selected Text | Reads what you selected, in any app. Give it a hotkey, and one press is enough. |
| Read Clipboard | Reads the text you copied. |
| Say Text | Says the sentence you type. |
| Stop Reading | Quiet at once. |

A long text starts at once, because it is read sentence by sentence. A new text ends the one before. The first time, macOS asks if Raycast may see the text you select.

## Try it today

It is not in the Raycast Store yet. You need Raycast and Node 22:

```sh
git clone https://github.com/kantiai/raycast-read-aloud
cd raycast-read-aloud
npm install
npm run dev
```

The commands are then in Raycast, and they stay there after you stop `npm run dev`.

## About the voice

English, one file of 332 KB, and it runs on your computer. Your text is not sent anywhere.

The extension has the MIT License. The voice file `assets/kanti.wasm` has the Apache License 2.0, see `LICENSE-VOICE`, `NOTICE` and `CMUDICT-LICENSE`.
