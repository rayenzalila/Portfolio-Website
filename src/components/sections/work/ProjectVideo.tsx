"use client";

import { getImageProps } from "next/image";
import { useEffect, useRef } from "react";
import { useMotionEnabled } from "@/components/motion/MotionProvider";

/**
 * A project's demo video. Nothing plays on its own: it starts muted, only when the visitor
 * presses play, and turning motion off pauses it. `preload="none"` means the file is only
 * downloaded on play; until then the poster (run through next/image's optimizer) is shown.
 * `object-cover` trims only the poster's outer margin: the video itself is 16:9, like the box.
 */
export function ProjectVideo({
  src,
  poster,
  label,
}: {
  src: string;
  poster: string;
  label: string;
}) {
  const enabled = useMotionEnabled();
  const ref = useRef<HTMLVideoElement>(null);
  const { props } = getImageProps({ src: poster, alt: "", width: 890, height: 465 });

  useEffect(() => {
    if (!enabled) ref.current?.pause();
  }, [enabled]);

  return (
    <video
      ref={ref}
      src={src}
      poster={props.src}
      controls
      muted
      playsInline
      preload="none"
      aria-label={label}
      className="block aspect-video w-full rounded-lg bg-visual-base object-cover outline-offset-[3px]"
    />
  );
}
