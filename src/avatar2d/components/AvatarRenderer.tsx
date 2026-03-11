"use client";

import { useEffect, useRef } from "react";
import { AvatarStage } from "../engine/AvatarStage";
import type { AvatarConfig } from "../types";

type AvatarRendererProps = {
  config: AvatarConfig;
  className?: string;
  backgroundAlpha?: number;
  blink?: boolean;
  verticalAlign?: "center" | "bottom";
};

export default function AvatarRenderer({
  config,
  className,
  backgroundAlpha = 0,
  blink = true,
  verticalAlign = "center",
}: AvatarRendererProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<AvatarStage | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const rect = host.getBoundingClientRect();
    const width = rect.width > 0 ? rect.width : 1;
    const height = rect.height > 0 ? rect.height : 1;
    const stage = new AvatarStage({
      width,
      height,
      backgroundAlpha,
      verticalAlign,
    });
    stageRef.current = stage;
    stage.attachTo(host);

    const resizeStage = () => {
      const nextRect = host.getBoundingClientRect();
      if (nextRect.width > 0 && nextRect.height > 0) {
        stage.resize(nextRect.width, nextRect.height);
      }
    };

    resizeStage();
    const observer = new ResizeObserver(() => resizeStage());
    observer.observe(host);

    return () => {
      observer.disconnect();
      stage.destroy();
      stageRef.current = null;
    };
  }, [backgroundAlpha, verticalAlign]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    void stage.applyConfig(config);
  }, [config]);

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    if (blink) {
      stage.startBlinking();
    } else {
      stage.stopBlinking();
    }
  }, [blink]);

  return <div ref={hostRef} className={className} />;
}
