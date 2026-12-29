"use client";
import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useSyncExternalStore,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Hand, Mic, MicOff, Volume2, X } from "lucide-react";
import { phrase, recognitionType, type Recognition } from "./voice";
import g from "./garage.module.css";

type Command = (text: string) => boolean;
type Layer = "guide" | "model" | "graph" | "stage";
const key = "cruiser:gloves";
function stopRecognition(r: Recognition | null) {
  try {
    r?.abort();
  } catch {
    /* device already stopped */
  }
}
function preference() {
  try {
    return localStorage.getItem(key) === "on";
  } catch {
    return false;
  }
}
function subscribe(refresh: () => void) {
  window.addEventListener("storage", refresh);
  return () => window.removeEventListener("storage", refresh);
}
function useControls() {
  const saved = useSyncExternalStore(subscribe, preference, () => false);
  const [gloves, setGloves] = useState<boolean>();
  const [listening, listen] = useState(false);
  const [message, say] = useState("");
  const [reading, setReading] = useState(false);
  const mic = useRef<Recognition | null>(null);
  const output = useRef<SpeechSynthesisUtterance | null>(null);
  const handlers = useRef<Partial<Record<Layer, Command>>>({});
  const timer = useRef<number>(0);
  const quiet = useRef<number>(0);
  function inform(note: string) {
    say(note);
    window.clearTimeout(quiet.current);
    quiet.current = window.setTimeout(() => say(""), 4200);
  }
  function toggle(value: boolean) {
    setGloves(value);
    try {
      localStorage.setItem(key, value ? "on" : "off");
    } catch {
      /* private browsing */
    }
  }
  function stop(reason = "Voice off") {
    const r = mic.current;
    mic.current = null;
    window.clearTimeout(timer.current);
    listen(false);
    stopRecognition(r);
    inform(reason);
  }
  function silence() {
    if (!output.current) return;
    output.current = null;
    window.speechSynthesis.cancel();
    setReading(false);
  }
  function read(text: string) {
    if (reading) {
      silence();
      return;
    }
    const synth = window.speechSynthesis;
    const local = synth
      ?.getVoices()
      .find((v) => v.localService && /^en\b/i.test(v.lang));
    if (!local || !window.SpeechSynthesisUtterance) {
      inform("No local English voice available. Read the step on screen.");
      return;
    }
    if (mic.current) stop("Voice paused for readout");
    const speech = new SpeechSynthesisUtterance(text);
    output.current = speech;
    speech.voice = local;
    speech.rate = 0.94;
    speech.onend = speech.onerror = () => {
      if (output.current === speech) {
        output.current = null;
        setReading(false);
      }
    };
    setReading(true);
    synth.speak(speech);
  }
  function start() {
    if (mic.current) return;
    const Type = recognitionType();
    if (!Type || !window.isSecureContext) {
      inform("Speech unavailable here. Use the touch controls.");
      return;
    }
    silence();
    try {
      const r = new Type();
      mic.current = r;
      r.lang = "en-US";
      r.continuous = true;
      r.interimResults = false;
      const reset = () => {
        window.clearTimeout(timer.current);
        timer.current = window.setTimeout(
          () => stop("Voice off after 60 seconds of inactivity"),
          60000,
        );
      };
      r.onerror = (e) => {
        if (mic.current === r)
          stop(
            e.error === "not-allowed" || e.error === "service-not-allowed"
              ? "Microphone blocked. Check browser permissions."
              : e.error === "no-speech"
                ? "No speech detected. Tap Voice to retry."
                : "Speech unavailable. Touch controls still work.",
          );
      };
      r.onend = () => {
        if (mic.current === r) stop("Listening ended. Tap Voice to restart.");
      };
      r.onresult = (e) => {
        if (mic.current !== r || document.hidden) return;
        // Take one final phrase per result event, never replay older entries.
        const result = e.results[e.results.length - 1];
        if (!result?.isFinal || e.results.length - 1 < e.resultIndex) return;
        const cmd = phrase(result[0].transcript);
        if (["stop listening", "voice off", "microphone off"].includes(cmd)) {
          stop();
          return;
        }
        const { graph, model, guide, stage } = handlers.current;
        // Only the stage navigator may receive commands inside a service
        // dialog. All nested dialogs and any underlying model stay inert.
        if (stage) {
          if (!document.querySelector("dialog[open][data-service-desk]") ||
              document.querySelector("dialog[open]:not([data-service-desk])")) return;
        } else if (document.querySelector("dialog[open]:not([data-component-map])")) return;
        let ok = true;
        if (cmd === "gloves on" || cmd === "gloves off")
          toggle(cmd.endsWith("on"));
        else if (stage) ok = stage(cmd);
        else if (graph) ok = graph(cmd);
        else ok = !!(model?.(cmd) || guide?.(cmd));
        if (mic.current !== r) return;
        if (ok) reset();
        inform(ok ? "Command received" : "Try a command from Voice help");
      };
      listen(true);
      inform("Listening");
      reset();
      r.start();
    } catch {
      stop("Could not start voice. Use the touch controls.");
    }
  }
  const hide = useEffectEvent(() => {
    if (document.hidden) {
      if (mic.current) stop("Voice off");
      silence();
    }
  });
  useEffect(() => {
    window.speechSynthesis?.getVoices();
    const shutdown = () => {
      const r = mic.current;
      mic.current = null;
      stopRecognition(r);
      window.clearTimeout(timer.current);
      window.clearTimeout(quiet.current);
      if (output.current) {
        output.current = null;
        window.speechSynthesis.cancel();
      }
    };
    document.addEventListener("visibilitychange", hide);
    return () => {
      document.removeEventListener("visibilitychange", hide);
      shutdown();
    };
  }, []);
  return {
    gloves: gloves ?? saved,
    toggle,
    start,
    stop,
    read,
    reading,
    silence,
    listening,
    message,
    register(layer: Layer, command: Command) {
      const commands = handlers.current;
      commands[layer] = command;
      return () => {
        delete commands[layer];
      };
    },
  };
}
const Garage = createContext<ReturnType<typeof useControls> | null>(null);
export function GarageProvider({ children }: { children: ReactNode }) {
  const value = useControls();
  return <Garage.Provider value={value}>{children}</Garage.Provider>;
}
export function useGarage() {
  return useContext(Garage);
}
export function useGarageCommands(
  layer: Layer,
  command: Command,
  enabled = true,
) {
  const garage = useGarage();
  useLayoutEffect(() => {
    if (!garage || !enabled) return;
    return garage.register(layer, command);
  });
}
export function GarageBar({
  compact = false,
  readStep,
  explorer = false,
  stages = false,
}: {
  compact?: boolean;
  readStep?: string;
  explorer?: boolean;
  stages?: boolean;
}) {
  const api = useGarage();
  const dialog = useRef<HTMLDialogElement>(null);
  const [supported, available] = useState(true);
  if (!api) return null;
  const { gloves, listening, reading, message } = api;
  return (
    <div
      className={g.bar}
      data-compact={compact || undefined}
      data-gloves={gloves || undefined}
    >
      <button
        type="button"
        title="Glove mode"
        aria-label="Glove mode"
        aria-pressed={gloves}
        onClick={() => api.toggle(!gloves)}
      >
        <Hand />
        {!compact && "Gloves"}
      </button>
      <button
        type="button"
        title={listening ? "Stop listening" : "Voice navigation"}
        aria-label={listening ? "Stop listening" : "Voice navigation"}
        data-live={listening || undefined}
        onClick={() => {
          if (listening) {
            api.stop();
            return;
          }
          available(!!recognitionType() && window.isSecureContext);
          dialog.current?.showModal();
        }}
      >
        {listening ? <MicOff /> : <Mic />}
        {!compact && (listening ? "Stop" : "Voice")}
      </button>
      {readStep && (
        <button
          type="button"
          aria-label={reading ? "Stop reading" : "Read step aloud"}
          onClick={() => api.read(readStep)}
        >
          <Volume2 />
          {!stages && (reading ? "Stop" : "Read")}
        </button>
      )}
      {message && (
        <span className={g.toast} role="status">
          {message}
        </span>
      )}
      <dialog className={g.help} ref={dialog} aria-label="Voice commands">
        <button
          type="button"
          className={g.close}
          aria-label="Close voice help"
          onClick={() => dialog.current?.close()}
        >
          <X />
        </button>
        <h3>Voice navigation</h3>
        <p>
          {supported
            ? "Your browser may send audio to its speech provider. Cruiser Copilot stores no audio or transcripts."
            : "Speech recognition is unavailable in this browser. Use the buttons or try a supported browser over HTTPS."}
        </p>
        {stages ? <dl><dt>Stage review</dt>
          <dd>Next stage · Previous stage · Read stage · Gloves on · Gloves off</dd>
          <dd>Navigation only. Voice cannot approve service or record a decision.</dd>
        </dl> : <dl>
          {!explorer && (
            <>
              <dt>Repair guide</dt>
              <dd>
                Next step · Previous step · Step five · Read step · Show part
              </dd>
              <dt>Timing animation</dt>
              <dd>
                Play animation · Pause · Replay · Next scene · Previous scene
              </dd>
            </>
          )}
          <dt>Pump model</dt>
          <dd>
            Show the plunger · Show the head · Explode · Assemble · Zoom in ·
            Zoom out · Open component map
          </dd>
          <dt>Camplate and plunger</dt>
          <dd>
            Animate relationship · Pair only · With rollers · Ghost pump · Play
            · Pause · Step forward · Side view · Open exploded pump
          </dd>
          <dt>Automatic advance</dt>
          <dd>
            Show running pump · Show cold start · Cold idle · Warm up · Under
            load · Show automatic advance · Timer piston · Roller ring · Low RPM
            · High RPM · Low pressure · Stuck piston
          </dd>
          <dt>Boost compensator</dt>
          <dd>
            Show boost compensator · Show diaphragm · Off boost · On boost ·
            Lost signal
          </dd>
          <dt>Governor</dt>
          <dd>
            Show governor · Show flyweights · Light pedal · Add throttle · Speed
            rises · Spill port · Cutaway
          </dd>
          <dt>Fuel delivery</dt>
          <dd>
            Show fuel delivery · Compare · Stuck low · Normal · More fuel · Less
            fuel · Show the spill ring · Outlets · Cutaway
          </dd>
          <dt>Component map</dt>
          <dd>
            Show tests · Show links · Show list · Open one · Go back · Close
            component map
          </dd>
        </dl>}
        <p>
          English commands only. Say “stop listening” or tap the lit mic.
          Listening ends after 60 seconds without a command or when you leave
          this tab. A tap is required to save work.
        </p>
        {supported && (
          <button
            className={g.start}
            onClick={() => {
              dialog.current?.close();
              api.start();
            }}
          >
            {" "}
            <Mic /> Start listening
          </button>
        )}
      </dialog>
    </div>
  );
}
