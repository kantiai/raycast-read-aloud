import { environment, showHUD } from "@raycast/api";
import { stop } from "./voice";

export default async function Command() {
  await showHUD(stop(environment.supportPath) ? "Stopped" : "Nothing is being read");
}
