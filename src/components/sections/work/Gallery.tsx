"use client";

import * as m from "motion/react-m";
import { AnimatePresence, MotionConfig } from "motion/react";
import { useTranslations } from "next-intl";
import Image from "next/image";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { useLenisRef, useMotionEnabled } from "@/components/motion/MotionProvider";
import { PatternPlaceholder } from "@/components/ui/PatternPlaceholder";
import { cn } from "@/lib/cn";

export type GalleryImage = { src: string; alt: string; width: number; height: number };

/** `custom` = signed offset: the exiting image reads the latest direction, not its own stale one. */
const SLIDE = {
  enter: (shift: number) => ({ opacity: 0, x: shift }),
  center: { opacity: 1, x: 0 },
  exit: (shift: number) => ({ opacity: 0, x: -shift }),
};

/** An already framed screenshot: its own ratio, rounded, nothing drawn around it. */
const shot = "relative block aspect-[178/93] overflow-hidden rounded-lg outline-offset-[3px]";
/** The generated stand-in does need a frame. */
const frame =
  "relative block overflow-hidden rounded-[14px] border border-line bg-visual-base outline-offset-[3px]";

/**
 * Screenshot gallery: a large first image, then a grid. Each image is a real link to the file
 * (works without JS); with JS it opens a lightbox (native <dialog>: focus trap, Esc and focus
 * return come from the browser) browsed with ← →.
 * Screenshots come already framed (1780×930): shown at that ratio, with no border of our own.
 * No screenshots → generated pattern frames.
 */
export function Gallery({
  images,
  name,
  monogram,
  pattern,
  eager = true,
}: {
  images: GalleryImage[];
  name: string;
  monogram: string;
  pattern: number;
  /** Preload the large first image. Off when something else (the video) sits above it. */
  eager?: boolean;
}) {
  const t = useTranslations("work");
  const [index, setIndex] = useState<number | null>(null);

  if (images.length === 0) {
    return (
      <div>
        <p className="mb-3 font-mono text-xs text-cm">{t("pending")}</p>
        {/* Kept low: empty frames shouldn't take a whole screen. */}
        <div className="grid grid-cols-2 gap-4">
          <div className={cn(frame, "col-span-2 aspect-[16/9] md:aspect-[3/1]")}>
            <PatternPlaceholder
              monogram={monogram}
              variant={pattern}
              monogramClassName="text-[clamp(72px,12vw,160px)]"
            />
          </div>
          {[1, 2].map((offset) => (
            <div key={offset} className={cn(frame, "aspect-[4/3] md:aspect-[5/2]")}>
              <PatternPlaceholder
                monogram={monogram}
                variant={pattern + offset}
                monogramClassName="text-[clamp(40px,6vw,72px)]"
              />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const [first, ...rest] = images;
  const open = (i: number) => (event: MouseEvent<HTMLAnchorElement>) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return;
    event.preventDefault();
    setIndex(i);
  };
  const label = (i: number) => `${t("open", { n: i + 1, total: images.length })}: ${images[i].alt}`;

  return (
    <>
      <div className="grid gap-4">
        <a href={first.src} onClick={open(0)} aria-label={label(0)} className={cn(shot, "group")}>
          <Image
            src={first.src}
            alt={first.alt}
            fill
            priority={eager}
            sizes="(min-width: 1320px) 1240px, calc(100vw - 32px)"
            className="object-cover transition-transform duration-500 ease-out group-hocus:scale-[1.01]"
          />
        </a>
        {rest.length > 0 && (
          <ul className="grid grid-cols-2 gap-2 md:gap-4 lg:grid-cols-3">
            {rest.map((img, i) => (
              <li key={img.src}>
                <a
                  href={img.src}
                  onClick={open(i + 1)}
                  aria-label={label(i + 1)}
                  className={cn(shot, "group")}
                >
                  <Image
                    src={img.src}
                    alt={img.alt}
                    fill
                    sizes="(min-width: 1024px) 400px, 50vw"
                    className="object-cover transition-transform duration-500 ease-out group-hocus:scale-[1.02]"
                  />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      <Lightbox images={images} name={name} index={index} onIndex={setIndex} />
    </>
  );
}

function Lightbox({
  images,
  name,
  index,
  onIndex,
}: {
  images: GalleryImage[];
  name: string;
  index: number | null;
  onIndex: (i: number | null) => void;
}) {
  const t = useTranslations("work.lightbox");
  const enabled = useMotionEnabled();
  const lenisRef = useLenisRef();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [direction, setDirection] = useState(1);
  const total = images.length;

  // Open/close the native dialog from state; pause smooth scrolling behind it.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (index !== null && !dialog.open) {
      dialog.showModal();
      lenisRef.current?.stop();
    } else if (index === null && dialog.open) {
      dialog.close();
    }
  }, [index, lenisRef]);

  const go = (step: number) => {
    if (index === null) return;
    setDirection(step);
    onIndex((index + step + total) % total);
  };

  const image = index !== null ? images[index] : null;
  const counter = (n: number) => String(n).padStart(2, "0");
  const shift = enabled ? 24 * direction : 0;

  return (
    <dialog
      ref={dialogRef}
      aria-label={t("label", { name })}
      onClose={() => {
        lenisRef.current?.start();
        onIndex(null);
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") go(1);
        else if (event.key === "ArrowLeft") go(-1);
      }}
      // A click on the dark area (the dialog itself, not its content) closes it.
      onClick={(event) => {
        if (event.target === event.currentTarget) dialogRef.current?.close();
      }}
      className="fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none bg-bg p-0 text-fg backdrop:bg-transparent"
    >
      {image && index !== null && (
        <MotionConfig reducedMotion={enabled ? "never" : "always"}>
          <div className="pointer-events-none flex h-full flex-col">
            <div className="pointer-events-auto flex items-center justify-between gap-4 border-b border-line px-4 py-3 font-mono text-xs text-muted md:px-10">
              <span className="min-w-0 truncate">
                <span className="text-num tabular-nums">{counter(index + 1)}</span>
                <span className="text-cm"> / {counter(total)}</span>
                <span aria-hidden="true">{"  ·  "}</span>
                {name}
              </span>
              <button
                type="button"
                autoFocus
                onClick={() => dialogRef.current?.close()}
                className="rounded-lg border border-line px-3 py-2 transition-[color,border-color,background-color,opacity,scale] duration-150 active:scale-[0.97] hocus:border-muted hocus:text-fg"
              >
                {t("close")} <kbd className="text-cm">esc</kbd>
              </button>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center justify-center px-2 py-6 md:px-24">
              <AnimatePresence mode="popLayout" initial={false} custom={shift}>
                <m.div
                  key={image.src}
                  custom={shift}
                  variants={SLIDE}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{ duration: 0.25, ease: "easeOut" }}
                  className="[container-type:size] pointer-events-auto relative flex size-full items-center justify-center"
                >
                  <Image
                    src={image.src}
                    alt={image.alt}
                    width={image.width}
                    height={image.height}
                    sizes="100vw"
                    // Largest box of the image's ratio that fits the stage. Not `w-auto`: that
                    // sizes from the loaded file, which shrinks when it's narrower than asked.
                    style={{ width: `min(100cqw, 100cqh * ${image.width / image.height})` }}
                    className="h-auto rounded-lg"
                  />
                </m.div>
              </AnimatePresence>

              {total > 1 && (
                <>
                  <NavButton side="left" label={t("prev")} onClick={() => go(-1)} />
                  <NavButton side="right" label={t("next")} onClick={() => go(1)} />
                </>
              )}
            </div>

            <p className="pointer-events-auto flex flex-wrap justify-between gap-2 border-t border-line px-4 py-3 font-mono text-xs text-muted md:px-10">
              <span className="text-fg-2">{image.alt}</span>
              {total > 1 && (
                <span aria-hidden="true" className="hidden text-cm sm:inline">
                  {t("hint")}
                </span>
              )}
            </p>
          </div>
        </MotionConfig>
      )}
    </dialog>
  );
}

function NavButton({
  side,
  label,
  onClick,
}: {
  side: "left" | "right";
  label: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={cn(
        "pointer-events-auto absolute top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-surface font-mono text-sm text-muted transition-colors hocus:border-signal hocus:text-signal-fg",
        side === "left" ? "left-2 md:left-6" : "right-2 md:right-6",
      )}
    >
      <span aria-hidden="true">{side === "left" ? "←" : "→"}</span>
    </button>
  );
}
