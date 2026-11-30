"use client";

import type { ComponentPropsWithoutRef } from "react";
import type { StageId } from "@/lib/stages";
import { useStageNavigation } from "./useStageNavigation";

type Props = Omit<ComponentPropsWithoutRef<"a">, "href"> & { stage: StageId };

/** An anchor to a homepage stage. Plain `#id` link without JS, smooth (or instant) scroll with it. */
export function StageLink({ stage, onClick, ...rest }: Props) {
  const navigate = useStageNavigation();
  return (
    <a
      href={`#${stage}`}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) navigate(event, stage);
      }}
      {...rest}
    />
  );
}
