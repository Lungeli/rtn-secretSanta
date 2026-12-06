"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Logo from "@/components/Logo";
import seal from "@/components/seal.png";
import { decodeFromHash } from "@/utils/secretSanta";

function Envelope({ open, onOpen, children }) {
  return (
    <div className="relative mx-auto block w-full max-w-[340px] [perspective:900px]">
      <div
        role={open ? undefined : "button"}
        tabIndex={open ? undefined : 0}
        aria-label={open ? undefined : "Tap the seal to reveal your match"}
        onClick={open ? undefined : onOpen}
        onKeyDown={open ? undefined : (e) => (e.key === "Enter" || e.key === " ") && onOpen()}
        className={`relative w-full ${open ? "aspect-[1.05]" : "aspect-[1.6] cursor-pointer"}`}
      >
        {/* back */}
        <div className="absolute inset-0 rounded-md bg-[#e9e4d6] shadow-[0_10px_24px_rgba(27,42,73,.18)]" />
        {/* front pocket */}
        <div className="absolute inset-0 rounded-md bg-[#f4f1e8]" style={{ clipPath: "polygon(0 0, 50% 58%, 100% 0, 100% 100%, 0 100%)" }} />
        <div className="absolute inset-0" style={{ clipPath: "polygon(0 0, 50% 58%, 0 100%)", background: "linear-gradient(90deg,#ebe7da,#f4f1e8)" }} />
        <div className="absolute inset-0" style={{ clipPath: "polygon(100% 0, 50% 58%, 100% 100%)", background: "linear-gradient(270deg,#ebe7da,#f4f1e8)" }} />
        {/* letter: revealed content fills the envelope */}
        {children && (
          <div className="absolute inset-0 z-[25] flex animate-rise flex-col items-center justify-center overflow-auto rounded-md border border-gold/60 bg-[#fffdf7] p-5 shadow-[0_10px_24px_rgba(27,42,73,.18)]">
            {children}
          </div>
        )}
        {/* flap */}
        <div
          className="absolute inset-x-0 top-0 h-[58%] origin-top transition-transform duration-700 ease-in-out [transform-style:preserve-3d]"
          style={{ transform: open ? "rotateX(180deg)" : "none", zIndex: open ? 0 : 20, transitionProperty: "transform, z-index", transitionDelay: open ? "0s, .3s" : "0s" }}
        >
          <div className="h-full w-full bg-[#faf8f1] shadow" style={{ clipPath: "polygon(0 0, 100% 0, 50% 100%)", backfaceVisibility: "hidden" }} />
        </div>
        {/* wax seal */}
        <div className={`absolute left-1/2 top-[58%] z-30 -translate-x-1/2 -translate-y-1/2 transition-all duration-500 ${open ? "scale-50 opacity-0" : "scale-100 opacity-100"}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={seal.src} width={88} height={88} alt="Wax seal" className="object-contain mix-blend-multiply drop-shadow-md" />
        </div>
      </div>
    </div>
  );
}

function Strip() {
  return (
    <div className="fixed inset-x-0 bottom-0 mx-auto max-w-md" aria-hidden="true">
      <div className="h-1.5" style={{ background: "repeating-linear-gradient(135deg,#c9a24b 0 8px,#f6f3ea 8px 16px)" }} />
      <div className="h-8 bg-navy" style={{ backgroundImage: "radial-gradient(circle at 20px 12px,#c9a24b 1.5px,transparent 2px),radial-gradient(circle at 60px 22px,#3f7d58 6px,transparent 7px)", backgroundSize: "80px 32px" }} />
    </div>
  );
}

export default function RevealPage() {
  const [data, setData] = useState(undefined); // undefined = loading, null = invalid
  const [open, setOpen] = useState(false);
  const [showMatch, setShowMatch] = useState(false);

  useEffect(() => {
    const read = () => {
      setData(decodeFromHash(window.location.hash));
      setOpen(false);
      setShowMatch(false);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);

  const unwrap = () => {
    setOpen(true);
    setTimeout(() => setShowMatch(true), 600);
  };

  if (data === undefined) return null;

  if (data === null) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center px-8 text-center">
        <Logo size={72} />
        <h1 className="mt-5 text-2xl font-medium text-gold-dark">This link looks broken</h1>
        <p className="mt-2 text-sm text-navy-soft">Ask your organizer to send your invite link again.</p>
        <Link href="/" className="mt-6 text-sm font-medium text-forest hover:underline">Organize your own draw</Link>
      </div>
    );
  }

  const { giver, receiver, eventTitle, budget, date, note } = data;
  const dateObj = date ? new Date(date + "T00:00:00") : null;
  const prettyDate = dateObj
    ? `${dateObj.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} - ${dateObj.toLocaleDateString("en-US", { weekday: "long" })}`
    : "";

  return (
    <div className="flex min-h-screen flex-col items-center px-6 pb-24 pt-14 text-center text-gold-dark">
      <Logo size={56} className="mb-4" />
      {eventTitle && <p className="mb-2 text-xs font-semibold uppercase tracking-widest">{eventTitle}</p>}
      <h1 className="text-[28px] font-medium leading-tight">Hey {giver},
        <br />
        Ready to play Secret Santa?
      </h1>

      <div className="mt-10 w-full">
        <Envelope open={open} onOpen={unwrap}>
          {showMatch && (
            <>
              <p className="text-sm">You are gifting to</p>
              <p className="mt-1 break-words text-[40px] font-semibold leading-tight">{receiver}</p>
              {(budget || prettyDate) && (
                <div className="mt-5 text-sm">
                  {budget && <p>Minimum budget: {budget}</p>}
                  {prettyDate && <p>Date: {prettyDate}</p>}
                </div>
              )}
              {note && <p className="mt-2 text-sm italic">&ldquo;{note}&rdquo;</p>}
              <p className="mt-5 text-xs opacity-70">Don't share with others, keep it secret!</p>
            </>
          )}
        </Envelope>
      </div>

      {!open && (
        <div className="mt-10">
          <p className="text-[28px] font-medium leading-tight">Tap the seal to reveal your match</p>
          <p className="mt-3 text-sm opacity-80">Make sure nobody is peeking over your shoulder!</p>
        </div>
      )}

      <p className="mt-auto pt-10 text-xs opacity-80">Made by Magical ❤️</p>

      <Strip />
    </div>
  );
}
