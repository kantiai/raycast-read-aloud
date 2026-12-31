import { Clipboard } from "@raycast/api";
import { read } from "./run";

export default async function Command() {
  await read(await Clipboard.readText(), "There is no text on the clipboard");
}
