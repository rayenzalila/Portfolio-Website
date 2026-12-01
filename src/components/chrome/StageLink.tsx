"use client";

import type { ComponentPropsWithoutRef } from "react";
import { Link } from "@/i18n/navigation";
import type { StageId } from "@/lib/stages";
import { useStageNavigation } from "./useStageNavigation";

type Props = Omit<ComponentPropsWithoutRef<"a">, "href"> & { stage: StageId };

/**
 * A link to a homepage stage: `/{locale}#stage`. On the home page it scrolls (smooth or
 * instant) without leaving it; from a project page it navigates home and lands on the stage.
 * A real anchor either way, so it works without JS.
 */
export function StageLink({ stage, onClick, ...rest }: Props) {
  const navigate = useStageNavigation();
  return (
    <Link
      href={{ pathname: "/", hash: stage }}
      onClick={(event) => {
        onClick?.(event);
        if (!event.defaultPrevented) navigate(event, stage);
      }}
      {...rest}
    />
  );
}
