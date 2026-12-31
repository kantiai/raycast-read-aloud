import type { LaunchProps } from "@raycast/api";
import { read } from "./run";

export default async function Command(props: LaunchProps<{ arguments: Arguments.SayText }>) {
  await read(props.arguments.text, "Write something to say");
}
