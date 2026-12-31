import path from "node:path";
import { environment, showHUD } from "@raycast/api";
import { showFailureToast } from "@raycast/utils";
import { pieces, speak } from "./voice";

export async function read(text: string | undefined, nothing: string) {
  if (!pieces(text ?? "").length) {
    await showHUD(nothing);
    return;
  }
  try {
    await showHUD("Reading aloud");
    await speak(text as string, path.join(environment.assetsPath, "kanti.wasm"), environment.supportPath);
  } catch (error) {
    await showFailureToast(error, { title: "Could not read this aloud" });
  }
}
