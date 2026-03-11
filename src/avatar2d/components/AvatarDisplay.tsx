"use client";

import { useEffect, useMemo, useState } from "react";
import { createDefaultConfig } from "../catalog";
import type { AvatarConfig } from "../types";
import AvatarRenderer from "./AvatarRenderer";

type AvatarDisplayProps = {
  className?: string;
  backgroundColor?: string;
  backgroundAlpha?: number;
  blink?: boolean;
  fallbackConfig?: AvatarConfig;
  verticalAlign?: "center" | "bottom";
};

export default function AvatarDisplay({
  className,
  backgroundColor,
  backgroundAlpha = 0,
  blink = true,
  fallbackConfig,
  verticalAlign = "bottom",
}: AvatarDisplayProps) {
  const defaultConfig = useMemo(() => createDefaultConfig(), []);
  const [config, setConfig] = useState<AvatarConfig>(
    fallbackConfig ?? defaultConfig
  );

  useEffect(() => {
    setConfig(fallbackConfig ?? defaultConfig);
  }, [defaultConfig, fallbackConfig]);

  const resolvedBackground = backgroundColor ?? config.backgroundColor;
  const wrapperStyle = resolvedBackground
    ? { backgroundColor: resolvedBackground }
    : undefined;

  return (
    <div className={className} style={wrapperStyle}>
      <AvatarRenderer
        config={config}
        className="h-full w-full"
        backgroundAlpha={backgroundAlpha}
        blink={blink}
        verticalAlign={verticalAlign}
      />
    </div>
  );
}
