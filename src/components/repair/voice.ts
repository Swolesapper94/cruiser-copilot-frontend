import { pumpIds, pumpParts, type PumpId } from "../explorer/pumpParts";

// Recognition is a navigation input only. Unknown or compound commands fall
// through. No generic clicks, form inputs, writes or transcripts in storage.
export function phrase(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[.,!?]+$/, "")
    .replace(/[- ]+/g, " ")
    .replace(/^please /, "")
    .replace(/ please$/, "")
    // Keep the original spoken command as an alias for existing users.
    .replace(/^(?:open |view |show )?(?:the )?component map$/, "open ontology")
    .replace(/^close (?:the )?component map$/, "close ontology");
}
const digits = [
  "zero",
  "one",
  "two",
  "three",
  "four",
  "five",
  "six",
  "seven",
  "eight",
  "nine",
  "ten",
];
export function spokenIndex(text: string, prefix: string) {
  const word = text.startsWith(prefix + " ")
    ? text.slice(prefix.length + 1)
    : "";
  return (/^\d+$/.test(word) ? Number(word) : digits.indexOf(word)) - 1;
}
const aliases: Partial<Record<PumpId, string[]>> = {
  cam: ["cam", "cam plate", "camplate"],
  shaft: ["shaft"],
  plunger: ["plunger", "spill ring"],
  head: [
    "head",
    "distributor head",
    "plug",
    "plug bolt",
    "bolt",
    "head plug",
    "gasket",
  ],
  delivery: ["delivery valve"],
  solenoid: ["solenoid", "shutoff solenoid"],
  timer: ["timer"],
  rollers: ["rollers"],
};
export function namedPart(command: string) {
  const word = command.replace(/^(?:show me|show|find|locate) (?:the )?/, "");
  if (word === command) return;
  return pumpIds.find(
    (k) =>
      pumpParts[k].toLowerCase().replace("&", "and") === word ||
      aliases[k]?.includes(word),
  );
}
export type Recognition = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start(): void;
  abort(): void;
  onend: () => void;
  onerror: (event: { error: string }) => void;
  onresult: (event: {
    resultIndex: number;
    results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }>;
  }) => void;
};
export function recognitionType() {
  type Constructor = new () => Recognition;
  const browser = window as Window & {
    SpeechRecognition?: Constructor;
    webkitSpeechRecognition?: Constructor;
  };
  return browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
}
