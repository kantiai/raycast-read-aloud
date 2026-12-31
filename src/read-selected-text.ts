import { getSelectedText } from "@raycast/api";
import { read } from "./run";

export default async function Command() {
  // Raycast throws when nothing is selected.
  const text = await getSelectedText().catch(() => "");
  await read(text, "Select some text first");
}
