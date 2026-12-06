"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Logo from "@/components/Logo";
import { encodePayload, generatePairings } from "@/utils/secretSanta";

const STORAGE_KEY = "rtnfg_santa_draft";
const MAX_AGE_MS = 1209600000; // 14 days
const SAVE_DEBOUNCE_MS = 400;

const uid = () => Math.random().toString(36).slice(2, 10);
const emptyParticipants = () => [0, 1, 2].map(() => ({ id: uid(), name: "" }));

const inputCls =
  "w-full rounded-lg border border-line bg-white px-3 py-2 text-sm placeholder:text-navy-soft/50 focus:border-forest focus:outline-none focus:ring-2 focus:ring-forest/25 disabled:bg-cream disabled:text-navy-soft";

function loadDraft() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (!d || typeof d.lastSaved !== "number" || Date.now() - d.lastSaved > MAX_AGE_MS) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    if (!Array.isArray(d.participants) || !Array.isArray(d.generatedResults)) {
      localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return d;
  } catch {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    return null;
  }
}

export default function AdminPage() {
  const [hydrated, setHydrated] = useState(false);
    const [budget, setBudget] = useState("");
  const [date, setDate] = useState("");
  const [participants, setParticipants] = useState(emptyParticipants);
  const [exclusions, setExclusions] = useState({}); // { name: [names] }
  const [generatedResults, setGeneratedResults] = useState([]); // [{ id, name, token }]
  const [isGenerated, setIsGenerated] = useState(false);
  const [copiedIds, setCopiedIds] = useState([]);
  const [showExclusions, setShowExclusions] = useState(false);
  const [error, setError] = useState("");
  const skipSave = useRef(false);

  // Restore on mount
  useEffect(() => {
    const d = loadDraft();
    skipSave.current = true; // don't rewrite (and extend) the draft just for viewing it
    if (d) {
      setBudget(d.budget || "");
      setDate(d.date || "");
      const ps = d.participants.filter((p) => p && typeof p.id === "string");
      while (ps.length < 3) ps.push({ id: uid(), name: "" });
      setParticipants(ps);
      setExclusions(d.exclusions || {});
      setGeneratedResults(d.generatedResults);
      setIsGenerated(!!d.isGenerated);
      setCopiedIds(Array.isArray(d.copiedIds) ? d.copiedIds : []);
    }
    setHydrated(true);
  }, []);

  // Debounced autosave
  useEffect(() => {
    if (!hydrated) return;
    if (skipSave.current) {
      skipSave.current = false;
      return;
    }
    const t = setTimeout(() => {
      try {
        localStorage.setItem(
          STORAGE_KEY,
          JSON.stringify({ budget, date, participants, exclusions, generatedResults, isGenerated, copiedIds, lastSaved: Date.now() })
        );
      } catch {}
    }, SAVE_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [hydrated, budget, date, participants, exclusions, generatedResults, isGenerated, copiedIds]);

  const names = useMemo(() => participants.map((p) => p.name.trim()).filter(Boolean), [participants]);
  const locked = isGenerated;

  const updateParticipant = (id, patch) => {
    if (patch.name !== undefined) {
      const old = participants.find((p) => p.id === id)?.name.trim();
      if (old && old !== patch.name.trim()) {
        setExclusions((ex) => {
          const out = {};
          for (const [k, list] of Object.entries(ex)) if (k !== old) out[k] = list.filter((x) => x !== old);
          return out;
        });
      }
    }
    setParticipants((ps) => ps.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  };

  const toggleExclusion = (a, b) => {
    setExclusions((ex) => {
      const has = (ex[a] || []).includes(b);
      const upd = (from, to) => {
        const s = new Set(ex[from] || []);
        if (has) s.delete(to);
        else s.add(to);
        return [...s];
      };
      return { ...ex, [a]: upd(a, b), [b]: upd(b, a) };
    });
  };

  const generate = () => {
    setError("");
    const named = participants.filter((p) => p.name.trim());
    if (named.length < 3) return setError("Add at least 3 participants.");
    if (new Set(named.map((p) => p.name.trim().toLowerCase())).size !== named.length)
      return setError("Participant names must be unique.");
    const pairs = generatePairings(named.map((p) => p.name.trim()), exclusions);
    if (!pairs) return setError("No valid draw exists with these exclusions.");
    const meta = { eventTitle: "", budget: budget.trim(), date, note: "" };
    setGeneratedResults(
      named.map((p) => {
        const giver = p.name.trim();
        const receiver = pairs[giver];
        return { id: p.id, name: giver, token: encodePayload({ giver, receiver, ...meta }) };
      })
    );
    setCopiedIds([]);
    setIsGenerated(true);
  };

  const copy = async (r) => {
    const url = `${window.location.origin}/reveal#s=${r.token}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = url;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopiedIds((ids) => (ids.includes(r.id) ? ids : [...ids, r.id]));
  };

  const reset = () => {
    if (!window.confirm("Start over? This clears the current draw and all invite links.")) return;
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    skipSave.current = true;
    setBudget(""); setDate("");
    setParticipants(emptyParticipants());
    setExclusions({});
    setGeneratedResults([]);
    setIsGenerated(false);
    setCopiedIds([]);
    setShowExclusions(false);
    setError("");
  };


  if (!hydrated) return null;

  // After generation, rows come from generatedResults (spoiler-free: no receivers anywhere in UI state)
  const rows = isGenerated
    ? generatedResults.map((r) => ({ ...r, p: participants.find((p) => p.id === r.id) }))
    : participants.map((p) => ({ id: p.id, name: p.name, p }));

  return (
    <div className="flex min-h-screen flex-col px-5 pb-28 pt-6">
      <header className="flex items-center gap-4">
        <Logo size={64} />
        <h1 className="text-[30px] font-extrabold leading-tight">RTN FG Secret Santa</h1>
      </header>

      <section className="mt-6 rounded-xl border border-line bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold">Event Settings</h2>
        <div className="grid grid-cols-2 gap-2">
          <input className={`${inputCls} col-span-2`} placeholder="Minimum budget (e.g. Rs 100)" aria-label="Minimum budget" value={budget} disabled={locked} onChange={(e) => setBudget(e.target.value)} />
          <div className="relative col-span-2">
            <input
              type="date"
              aria-label="Date"
              value={date}
              disabled={locked}
              onClick={(e) => { try { e.target.showPicker?.(); } catch {} }}
              onChange={(e) => setDate(e.target.value)}
              className={`${inputCls} peer block min-h-[38px] appearance-none text-left ${
                date ? "" : "[&::-webkit-datetime-edit]:opacity-0 focus:[&::-webkit-datetime-edit]:opacity-100"
              }`}
            />
            {!date && (
              <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-navy-soft/50 peer-focus:hidden">
                Date
              </span>
            )}
          </div>
        </div>
      </section>

      <section className="mt-6">
        <div className="mb-2 flex items-end justify-between">
          <h2 className="text-lg font-medium">Participants</h2>
          {isGenerated && <span className="text-xs text-navy-soft">{copiedIds.length}/{generatedResults.length} links copied</span>}
        </div>

        <ul className="overflow-hidden rounded-xl border border-line bg-white shadow-sm">
          {rows.map((r, i) => {
            const copied = copiedIds.includes(r.id);
            return (
              <li key={r.id} className={i > 0 ? "border-t border-line" : ""}>
                <div className="flex items-center gap-2 px-3 py-2">
                  {isGenerated ? (
                    <span className="flex-1 truncate py-1.5 text-[15px]">{r.name}</span>
                  ) : (
                    <input
                      className="min-w-0 flex-1 bg-transparent py-1.5 text-[15px] placeholder:text-navy-soft/50 focus:outline-none"
                      placeholder={`Participant ${i + 1}`}
                      value={r.name}
                      onChange={(e) => updateParticipant(r.id, { name: e.target.value })}
                    />
                  )}
                  {isGenerated ? (
                    <button
                      type="button"
                      onClick={() => copy(r)}
                      className={`w-[72px] rounded-md py-1.5 text-xs font-medium text-white transition ${copied ? "bg-forest-dark" : "bg-forest hover:bg-forest-dark"}`}
                    >
                      {copied ? "Copied" : "Copy Link"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      aria-label="Remove participant"
                      disabled={participants.length <= 3}
                      onClick={() => {
                        setParticipants((ps) => ps.filter((p) => p.id !== r.id));
                        setExclusions({});
                      }}
                      className="w-[72px] rounded-md py-1.5 text-xs text-navy-soft hover:text-red-700 disabled:opacity-30 disabled:hover:text-navy-soft"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </li>
            );
          })}
        </ul>

        {!isGenerated && (
          <div className="mt-3 flex items-center justify-between text-sm">
            <button type="button" className="font-medium text-forest hover:underline" onClick={() => setParticipants((ps) => [...ps, { id: uid(), name: "" }])}>
              + Add participant
            </button>
            {names.length >= 3 && (
              <button type="button" className="text-navy-soft hover:underline" onClick={() => setShowExclusions((s) => !s)}>
                {showExclusions ? "Hide exclusions" : "Exclusions"}
              </button>
            )}
          </div>
        )}

        {!isGenerated && showExclusions && (
          <div className="mt-3 space-y-3 rounded-xl border border-line bg-white p-4 shadow-sm">
            <p className="text-xs text-navy-soft">Tap people who must not draw each other (e.g. couples). Applies both ways.</p>
            {names.map((a) => (
              <div key={a}>
                <div className="mb-1 text-sm font-medium">{a}</div>
                <div className="flex flex-wrap gap-1.5">
                  {names.filter((b) => b !== a).map((b) => {
                    const on = (exclusions[a] || []).includes(b);
                    return (
                      <button key={b} type="button" onClick={() => toggleExclusion(a, b)}
                        className={`rounded-full px-2.5 py-1 text-xs ring-1 transition ${on ? "bg-navy text-white ring-navy" : "bg-white text-navy-soft ring-line hover:ring-navy"}`}>
                        {b}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        {isGenerated && (
          <p className="mt-3 text-xs text-navy-soft">
            Pairings are drawn. Send each person their own link. Matches stay hidden here so you can play too.
          </p>
        )}

        {error && <p role="alert" className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}

        <button type="button" onClick={reset} className="mt-6 w-full rounded-lg border border-line py-2.5 text-sm text-navy-soft hover:border-red-300 hover:text-red-700">
          Reset / Start Over
        </button>
      </section>

      <p className="mt-auto pt-10 text-center text-xs text-navy-soft">Made by Magical ❤️</p>

      {!isGenerated && (
        <div className="fixed inset-x-0 bottom-0 bg-gradient-to-t from-cream via-cream to-transparent px-5 pb-6 pt-8">
          <div className="mx-auto max-w-md">
            <button type="button" onClick={generate} className="w-full rounded-lg bg-forest py-3.5 text-sm font-semibold uppercase tracking-wide text-white shadow transition hover:bg-forest-dark">
              Generate Pairings
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
