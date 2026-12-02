"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { emptyProgress, grade, migrate, type Progress, type SessionRecord } from "./srs";

const KEY = "algdat-trainer:progress:v1";

interface Store {
  ready: boolean;
  progress: Progress;
  answer: (factId: string, correct: boolean) => void;
  recordSession: (r: SessionRecord) => void;
  reset: () => void;
  importJson: (json: string) => boolean;
}

const Ctx = createContext<Store | null>(null);

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return emptyProgress();
    return migrate(JSON.parse(raw)) ?? emptyProgress();
  } catch {}
  return emptyProgress();
}

export function ProgressProvider({ children }: { children: React.ReactNode }) {
  const [progress, setProgress] = useState<Progress>(emptyProgress);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage after mount
    setProgress(load());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(progress));
    } catch {}
  }, [progress, ready]);

  const answer = useCallback((factId: string, correct: boolean) => {
    setProgress((p) => ({ ...p, facts: { ...p.facts, [factId]: grade(p.facts[factId], correct, Date.now()) } }));
  }, []);

  const recordSession = useCallback((r: SessionRecord) => {
    setProgress((p) => ({ ...p, sessions: [...p.sessions, r] }));
  }, []);

  const reset = useCallback(() => setProgress(emptyProgress()), []);

  const importJson = useCallback((json: string) => {
    try {
      const p = migrate(JSON.parse(json));
      if (p) {
        setProgress(p);
        return true;
      }
    } catch {}
    return false;
  }, []);

  const value = useMemo(
    () => ({ ready, progress, answer, recordSession, reset, importJson }),
    [ready, progress, answer, recordSession, reset, importJson],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useProgress() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useProgress must be used inside ProgressProvider");
  return v;
}
