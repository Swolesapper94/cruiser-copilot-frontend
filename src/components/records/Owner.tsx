"use client";
import { useRef, useEffect, useState, type FormEvent } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Cloud,
  KeyRound,
  LockKeyhole,
  LogOut,
  RefreshCw,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  accountSnapshot,
  confirmLogin,
  leaveGarage,
  refreshAccount,
  retrySave,
  submitAccount,
  useAccount,
} from "@/lib/client/account";

const manuals = [
  ["engine", "Engine repair", "1PZ · 1HZ · 1HD-T", "RM172E", "348"],
  ["chassis", "Chassis & body", "Land Cruiser 80 Series", "RM184E", "1,037"],
];
export function Manuals() {
  return (
    <div>
      <h2 className="mb-3 flex items-center gap-2 text-sm">
        <LockKeyhole size={15} className="text-practical" />
        Private repair manuals
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {manuals.map(([path, name, applies, id, pages]) => (
          <a
            className="panel-raised group flex items-center gap-3 p-4 hover:border-practical"
            key={id}
            href={"/api/garage/files/" + path}
            target="_blank"
            rel="noopener noreferrer"
          >
            <BookOpen size={23} className="shrink-0 text-practical" />
            <span className="flex-1">
              <span className="block text-sm font-semibold">{name}</span>
              <span className="block text-xs leading-5 text-shop-muted">
                {applies}
              </span>
              <span className="mt-1 block font-mono text-[11px] text-shop-muted">
                {id} · {pages} pages · PDF
              </span>
            </span>
            <ArrowUpRight
              aria-label="Opens a new tab"
              size={17}
              className="text-shop-muted group-hover:text-practical"
            />
          </a>
        ))}
      </div>
    </div>
  );
}
function notifyTabs() {
  if (typeof BroadcastChannel !== "undefined") {
    const channel = new BroadcastChannel("cruiser-access");
    channel.postMessage("changed");
    channel.close();
  }
}
function watchAccess() {
  void refreshAccount();
  const channel =
    typeof BroadcastChannel !== "undefined"
      ? new BroadcastChannel("cruiser-access")
      : null;
  if (channel) channel.onmessage = () => leaveGarage();
  const check = () => {
    if (!document.hidden) void refreshAccount();
  };
  const restore = (e: PageTransitionEvent) => {
    if (e.persisted) window.location.reload();
  };
  const protect = (e: BeforeUnloadEvent) => {
    if (accountSnapshot().sync !== "saved") {
      e.preventDefault();
      e.returnValue = true;
    }
  };
  const timer = setInterval(() => {
    if (accountSnapshot().phase === "signed") check();
  }, 60000);
  window.addEventListener("focus", check);
  window.addEventListener("pageshow", restore);
  window.addEventListener("beforeunload", protect);
  document.addEventListener("visibilitychange", check);
  return () => {
    channel?.close();
    clearInterval(timer);
    window.removeEventListener("focus", check);
    window.removeEventListener("pageshow", restore);
    window.removeEventListener("beforeunload", protect);
    document.removeEventListener("visibilitychange", check);
  };
}
// A synchronization error must never grow over the map controls in the header.
export function GarageNotice() {
  const account = useAccount();
  const problem = account.sync === "failed" || account.sync === "conflict";
  if (account.phase !== "signed" || account.preview ||
      !(problem || account.libraryError || account.offline)) return null;
  return (
    <div
      role="alert"
      className="w-full border-y border-practical/50 bg-shop-panel px-3 py-2 text-center text-sm text-shop-text"
    >
      {account.sync === "conflict" ? (
        <>
          This garage changed on another device. Your latest edit is
          unsaved. Export the vehicle record before reloading.{" "}
          <button
            className="underline"
            onClick={() => window.location.reload()}
          >
            Reload
          </button>
        </>
      ) : account.sync === "failed" ? (
        <>
          Changes haven’t saved. Keep this tab open.{" "}
          <button className="underline" onClick={retrySave}>
            Retry save
          </button>
        </>
      ) : (
        <>
          {account.offline
            ? "Could not refresh the garage."
            : "Photos or reference tables could not load."}{" "}
          <button
            className="underline"
            onClick={() => void refreshAccount()}
          >
            Try again
          </button>
        </>
      )}
    </div>
  );
}

export function Owner() {
  const account = useAccount();
  const signed = account.phase === "signed";
  const panel = useRef<HTMLDialogElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [busy, wait] = useState(false);
  const [error, fail] = useState("");
  const [setup, toggle] = useState(false);
  useEffect(watchAccess, []);
  useEffect(() => {
    if (
      account.phase === "guest" &&
      new URLSearchParams(window.location.search).get("setup") === "1"
    ) {
      const t = setTimeout(() => {
        toggle(true);
        panel.current?.showModal();
      }, 0);
      return () => clearTimeout(t);
    }
  }, [account.phase]);
  useEffect(() => {
    if (!account.until) return;
    const clock = setTimeout(
      leaveGarage,
      Math.max(0, account.until - Date.now()),
    );
    return () => clearTimeout(clock);
  }, [account.until]);
  async function signIn(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const password = data.get("password");
    if (setup && data.get("confirm") !== password)
      return fail("Enter the same password in both fields.");
    wait(true);
    fail("");
    try {
      const result = await submitAccount("login", {
        password,
        ...(setup ? { code: data.get("code") } : {}),
      });
      if (!result.ok) {
        fail(
          result.status === 429
            ? "Too many attempts. Try again in 15 minutes."
            : result.status === 401
              ? setup
                ? "Check the setup code. If you already used it, sign in with your password."
                : "Check your password and try again."
              : "Sign-in is unavailable. Try again shortly.",
        );
        return;
      }
      form.current?.reset();
      toggle(false);
      if (!(await confirmLogin()))
        return fail(
          "Allow cookies for this site and sign in with your password.",
        );
      notifyTabs();
      window.location.replace("/");
    } catch {
      fail(
        "Connection interrupted. If you just set a password, try signing in with it.",
      );
    } finally {
      wait(false);
    }
  }
  async function signOut(all = false) {
    wait(true);
    fail("");
    try {
      const result = await submitAccount("logout", { all });
      if (!result.ok) throw Error();
      notifyTabs();
      leaveGarage();
    } catch {
      fail("Could not sign out. Reconnect and try again.");
      wait(false);
    }
  }
  if (account.preview) return <>
    <button className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-practical px-3 text-sm text-practical"
      onClick={() => panel.current?.showModal()}><ShieldCheck size={16}/>Private preview</button>
    <dialog ref={panel} className="m-auto max-h-[90dvh] w-[min(94vw,500px)] overflow-auto rounded-[5px] bg-shop-panel p-5 text-shop-text">
      <div className="mb-4 flex items-center justify-between gap-2"><strong>Private development garage</strong>
        <button aria-label="Close preview guide" className="min-h-11 min-w-11" onClick={() => panel.current?.close()}><X/></button>
      </div>
      <p className="mb-4 text-sm">Read-only snapshot. New practice cases are temporary. Changes to this plan stay in this tab.</p>
      <p role="status" className="mb-4 text-sm">{account.libraryError ? "Evidence unavailable. Reload to retry." :
        account.edition ? "January atlas, photo library and fuel evidence loaded" : "Opening verified evidence…"}</p>
      <div className="mb-4 grid gap-2">
        {[
          ["Holder and filter service", "/?assembly=injectors&component=holder"],
          ["Injector clamp and component map", "/?assembly=injectors&component=bolt"],
          ["Blind engine diagnosis", "/?assembly=bottom&trace=running&workspace=1&practice=1"],
          ["Running injection pump", "/?assembly=pump&component=timer&view=running&workspace=1"],
          ["Radiator and intercooler", "/?assembly=radiator&component=core"],
        ].map(([title,path]) => <a className="panel-raised rounded-lg p-3 text-practical" key={path} href={path}>{title}</a>)}
      </div>
      <Manuals/>
      <div className="mt-3 flex flex-wrap gap-4 text-sm text-practical">
        <a href="/api/garage/files/illustrated-parts" target="_blank" rel="noreferrer">Illustrated parts</a>
        <a href="/api/garage/files/transmission" target="_blank" rel="noreferrer">Transmission manual</a>
      </div>
    </dialog>
  </>;
  const problem = account.sync === "failed" || account.sync === "conflict";
  return (
    <>
      <button
        onClick={() => {
          toggle(false);
          fail("");
          panel.current?.showModal();
        }}
        className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-[#57472e] bg-[#1e1a14] px-3 font-semibold text-practical hover:border-practical"
        disabled={account.phase === "loading"}
      >
        {signed ? <ShieldCheck size={16} /> : <KeyRound size={16} />}
        {signed
          ? "Private garage"
          : account.phase === "loading"
            ? "Checking…"
            : "Sign in"}
        {signed && (
          <span
            className={
              "hidden border-l border-shop-line pl-2 sm:inline " +
              (problem ? "text-danger" : "text-shop-muted")
            }
          >
            {problem
              ? "Unsaved"
              : account.sync === "saving"
                ? "Saving…"
                : account.offline
                  ? "Offline"
                  : "Saved"}
          </span>
        )}
      </button>
      <dialog
        ref={panel}
        aria-labelledby="access-title"
        className="m-auto max-h-[90dvh] w-[min(26rem,92vw)] overflow-auto rounded-[5px] border border-shop-line bg-shop-deep p-6 text-left text-sm leading-relaxed text-shop-text shadow-2xl backdrop:bg-black/75"
        onClose={() => {
          form.current?.reset();
          fail("");
        }}
        onCancel={(e) => {
          if (busy) e.preventDefault();
        }}
      >
        <div className="mb-4 flex items-center justify-between">
          <span className="label-caps flex items-center gap-2 text-practical">
            <LockKeyhole size={15} />
            Owner access
          </span>
          <button
            onClick={() => panel.current?.close()}
            aria-label="Close sign-in panel"
            disabled={busy}
            className="p-2 text-shop-muted hover:text-shop-text"
          >
            <X size={18} />
          </button>
        </div>
        <h2 id="access-title" className="mb-2 text-2xl">
          {signed
            ? "Your private garage"
            : setup
              ? "Set your password"
              : "Sign in to your garage"}
        </h2>
        {signed ? (
          <div className="space-y-4">
            <p className="flex items-center gap-2 text-shop-muted">
              <Cloud size={18} className="text-practical" />
              {account.sync === "saved"
                ? "Records saved"
                : account.sync === "saving"
                  ? "Saving records…"
                  : "Changes unsaved"}
            </p>
            <p className="text-shop-muted">
              This device stays signed in until{" "}
              {new Date(account.until).toLocaleDateString()}. Sign out when you
              finish on a shared device.
            </p>
            <a href="/garage" className="btn-primary w-full">
              <BookOpen size={16} />
              History & repair manuals
            </a>
            <button
              className="btn-secondary w-full"
              disabled={busy || account.sync === "saving"}
              onClick={() => signOut()}
            >
              <LogOut size={16} />
              Sign out
            </button>
            <button
              className="btn-ghost w-full"
              disabled={busy || account.sync === "saving"}
              onClick={() => signOut(true)}
            >
              Sign out on all devices
            </button>
          </div>
        ) : account.phase === "error" ? (
          <>
            <p className="mb-3">Could not reach your private garage.</p>
            <button
              className="btn-secondary"
              onClick={() => void refreshAccount()}
            >
              <RefreshCw size={15} />
              Retry connection
            </button>
          </>
        ) : (
          <>
            <p className="mb-5 text-shop-muted">
              {setup
                ? "Use your one-time setup code here. Save this password in your password manager for your other devices."
                : "Open your truck, photos, service history and repair manuals on this device."}
            </p>
            <form
              key={String(setup)}
              ref={form}
              onSubmit={signIn}
              method="post"
              className="space-y-4"
            >
              {setup && (
                <label className="block">
                  One-time setup code
                  <input
                    className="field mt-1 font-mono"
                    name="code"
                    autoComplete="off"
                    autoCapitalize="characters"
                    spellCheck={false}
                    maxLength={80}
                    required
                  />
                </label>
              )}
              <label className="block">
                {setup ? "New password" : "Password"}
                <input
                  className="field mt-1"
                  type="password"
                  required
                  name="password"
                  minLength={14}
                  maxLength={128}
                  autoComplete={setup ? "new-password" : "current-password"}
                />
              </label>
              {setup && (
                <>
                  <p className="text-xs text-shop-muted">
                    Use at least 14 characters. A long, unique passphrase works
                    well.
                  </p>
                  <label className="block">
                    Confirm password
                    <input
                      className="field mt-1"
                      type="password"
                      required
                      name="confirm"
                      minLength={14}
                      maxLength={128}
                      autoComplete="new-password"
                    />
                  </label>
                </>
              )}
              <button className="btn-primary w-full" disabled={busy}>
                {busy
                  ? "Connecting…"
                  : setup
                    ? "Set password & open garage"
                    : "Sign in"}
              </button>
            </form>
            <button
              className="btn-ghost mt-2 w-full"
              disabled={busy}
              onClick={() => {
                toggle(!setup);
                fail("");
              }}
            >
              {setup
                ? "I already have a password"
                : "First time? Use setup code"}
            </button>
          </>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {error}
          </p>
        )}
      </dialog>
    </>
  );
}
