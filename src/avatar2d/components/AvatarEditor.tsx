"use client";

/**
 * AvatarEditor setup notes:
 * - Add or remove avatar options in `apps/web/src/avatar2d/catalog.ts`.
 * - Update color options in `apps/web/src/avatar2d/palettes.ts`.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  accessoryGroups,
  avatarCatalog,
  clothesColors,
  createDefaultConfig,
  eyeColors,
  getItemsByType,
  hairColors,
  lipsColors,
  skinTones,
} from "../catalog";
import type { AvatarConfig, AvatarItem, AvatarPreset } from "../types";
import { AvatarStage } from "../engine/AvatarStage";

const STORAGE_KEY = "chiia.avatar2d.presets.v1";

type EditorTab = "hair" | "face" | "accessories" | "shirt";

type AvatarEditorProps = {
  onSavePreset?: (preset: AvatarPreset) => Promise<void> | void;
  onLoadPresets?: () => Promise<AvatarPreset[]> | AvatarPreset[];
  variant?: "page" | "embedded";
  showPresets?: boolean;
  showHeader?: boolean;
  badgeLabel?: string;
  title?: string;
  showSaveButton?: boolean;
  saveDisabled?: boolean;
  onSaveReady?: (save: () => Promise<void>) => void;
  presetMode?: "collection" | "single";
  fitViewport?: boolean;
};

const tabs: { id: EditorTab; label: string }[] = [
  { id: "face", label: "Face" },
  { id: "hair", label: "Hair" },
  { id: "accessories", label: "Accessories" },
  { id: "shirt", label: "Shirt" },
];

const eyeAccessoryIdSet = new Set<string>(accessoryGroups.eyes);
const facialHairIdSet = new Set<string>(accessoryGroups.facialHair);

const eyeAccessoryItems = avatarCatalog.accessory.filter((item) =>
  eyeAccessoryIdSet.has(item.id)
);

const facialHairItems = avatarCatalog.accessory.filter((item) =>
  facialHairIdSet.has(item.id)
);

const getTabIcon = (id: EditorTab, isActive: boolean) => {
  const className = `material-symbols-rounded text-[32px] ${
    isActive ? "text-chiia-ink" : "text-white"
  } transition`;
  switch (id) {
    case "hair":
      return (
        <span className={className} aria-hidden="true">
          face_3
        </span>
      );
    case "face":
      return (
        <span className={className} aria-hidden="true">
          sentiment_excited
        </span>
      );
    case "accessories":
      return (
        <span className={className} aria-hidden="true">
          eyeglasses_2
        </span>
      );
    case "shirt":
      return (
        <span className={className} aria-hidden="true">
          apparel
        </span>
      );
    default:
      return null;
  }
};

const randomFrom = <T,>(items: T[]) =>
  items[Math.floor(Math.random() * items.length)];

const createRandomConfig = (fallback: AvatarConfig): AvatarConfig => {
  const hairId = randomFrom(["", ...avatarCatalog.hair.map((item) => item.id)]);
  const bangsId = hairId
    ? randomFrom([undefined, ...avatarCatalog.bangs.map((item) => item.id)])
    : undefined;
  const eyesAccessory = randomFrom([undefined, ...eyeAccessoryItems.map((item) => item.id)]);
  const facialHairAccessory = undefined;
  const accessoryIds = [eyesAccessory, facialHairAccessory].filter(
    (id): id is string => Boolean(id)
  );
  const shirtPrimaryColor = randomFrom(clothesColors);
  const backgroundColor = fallback.backgroundColor;

  return {
    ...fallback,
    faceShapeId: avatarCatalog.face[0].id,
    bodyId: avatarCatalog.body[0].id,
    hairId,
    bangsId,
    eyesId: avatarCatalog.eyes[0].id,
    noseId: avatarCatalog.nose[0].id,
    lipsId: avatarCatalog.lips[0].id,
    accessoryIds,
    skinTone: randomFrom(skinTones),
    eyeColor: randomFrom(eyeColors),
    hairColor: randomFrom(hairColors),
    lipsColor: randomFrom(lipsColors),
    shirtPattern: "solid",
    shirtPrimaryColor,
    shirtSecondaryColor: shirtPrimaryColor,
    bodyColor: randomFrom(clothesColors),
    backgroundColor,
    updatedAt: new Date().toISOString(),
  };
};

const createPresetId = () => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `preset-${Date.now()}-${Math.random().toString(16).slice(2)}`;
};

const loadPresetsFromStorage = (fallback: AvatarConfig) => {
  if (typeof window === "undefined") return [] as AvatarPreset[];
  const raw = window.localStorage.getItem(STORAGE_KEY);
  if (!raw) return [] as AvatarPreset[];
  try {
    const parsed = JSON.parse(raw) as AvatarPreset[];
    return parsed.map((preset) => ({
      ...preset,
      config: {
        ...fallback,
        ...preset.config,
      },
    }));
  } catch {
    return [] as AvatarPreset[];
  }
};

const isInPalette = (value: string, palette: string[]) => palette.includes(value);

const normalizeHexColor = (value: string) => {
  const cleaned = value.trim();
  if (!/^#?[0-9a-fA-F]{6}$/.test(cleaned)) return null;
  return cleaned.startsWith("#")
    ? cleaned.toLowerCase()
    : `#${cleaned.toLowerCase()}`;
};

const sanitizeConfig = (
  incoming: Partial<AvatarConfig> | { bodyColor?: string } | null | undefined,
  fallback: AvatarConfig
): AvatarConfig => {
  const next = (incoming ?? {}) as Partial<AvatarConfig> & { bodyColor?: string };
  const validAccessoryIds = new Set(avatarCatalog.accessory.map((item) => item.id));
  const incomingAccessories = Array.isArray(next.accessoryIds) ? next.accessoryIds : [];
  const normalizedAccessories = incomingAccessories.filter(
    (id): id is string => validAccessoryIds.has(id)
  );
  const selectedEyeAccessory = normalizedAccessories.find((id) => eyeAccessoryIdSet.has(id));
  const selectedFacialHair = normalizedAccessories.find((id) => facialHairIdSet.has(id));
  const otherAccessories = normalizedAccessories.filter(
    (id) => !eyeAccessoryIdSet.has(id) && !facialHairIdSet.has(id)
  );
  const accessoryIds = [selectedEyeAccessory, selectedFacialHair, ...otherAccessories].filter(
    (id): id is string => Boolean(id)
  );

  const validHairIds = new Set(avatarCatalog.hair.map((item) => item.id));
  const hairId =
    next.hairId === ""
      ? ""
      : typeof next.hairId === "string" && validHairIds.has(next.hairId)
        ? next.hairId
        : fallback.hairId;

  const validBangsIds = new Set(avatarCatalog.bangs.map((item) => item.id));
  const bangsId =
    typeof next.bangsId === "string" && validBangsIds.has(next.bangsId)
      ? next.bangsId
      : undefined;

  const primaryFromLegacy =
    typeof next.shirtPrimaryColor === "string"
      ? next.shirtPrimaryColor
      : typeof next.bodyColor === "string"
        ? next.bodyColor
        : fallback.shirtPrimaryColor;
  const normalizedPrimary = normalizeHexColor(primaryFromLegacy) ?? fallback.shirtPrimaryColor;
  const normalizedBackground =
    normalizeHexColor(next.backgroundColor ?? "") ?? fallback.backgroundColor;
  return {
    ...fallback,
    ...next,
    faceShapeId: avatarCatalog.face.some((item) => item.id === next.faceShapeId)
      ? (next.faceShapeId as string)
      : fallback.faceShapeId,
    bodyId: avatarCatalog.body.some((item) => item.id === next.bodyId)
      ? (next.bodyId as string)
      : fallback.bodyId,
    hairId,
    bangsId: hairId ? bangsId : undefined,
    eyesId: avatarCatalog.eyes.some((item) => item.id === next.eyesId)
      ? (next.eyesId as string)
      : fallback.eyesId,
    noseId: avatarCatalog.nose.some((item) => item.id === next.noseId)
      ? (next.noseId as string)
      : fallback.noseId,
    lipsId: avatarCatalog.lips.some((item) => item.id === next.lipsId)
      ? (next.lipsId as string)
      : fallback.lipsId,
    accessoryIds,
    skinTone:
      typeof next.skinTone === "string" && isInPalette(next.skinTone, skinTones)
        ? next.skinTone
        : fallback.skinTone,
    eyeColor:
      typeof next.eyeColor === "string" && isInPalette(next.eyeColor, eyeColors)
        ? next.eyeColor
        : fallback.eyeColor,
    hairColor:
      typeof next.hairColor === "string" && isInPalette(next.hairColor, hairColors)
        ? next.hairColor
        : fallback.hairColor,
    lipsColor:
      typeof next.lipsColor === "string" && isInPalette(next.lipsColor, lipsColors)
        ? next.lipsColor
        : fallback.lipsColor,
    shirtPattern: "solid",
    shirtPrimaryColor: normalizedPrimary,
    shirtSecondaryColor: normalizedPrimary,
    bodyColor:
      typeof next.bodyColor === "string" && isInPalette(next.bodyColor, clothesColors)
        ? next.bodyColor
        : fallback.bodyColor,
    backgroundColor: normalizedBackground,
    updatedAt: new Date().toISOString(),
  };
};

const savePresetsToStorage = (presets: AvatarPreset[]) => {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(presets));
};

const formatPresetName = (index: number) => `Preset ${index}`;

const actionButtonClass =
  "rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-800 transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-100";

const itemCardClass =
  "group relative flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-3 text-left text-slate-700 transition hover:-translate-y-0.5 hover:border-slate-300 hover:bg-slate-50";

const getTileUrl = (textureUrl: string) => {
  if (textureUrl.endsWith(".svg")) {
    return textureUrl.replace(/\.svg$/i, "-tile.png");
  }
  if (textureUrl.endsWith(".png")) {
    return textureUrl.replace(/\.png$/i, "-tile.png");
  }
  return textureUrl;
};

export default function AvatarEditor({
  onSavePreset,
  onLoadPresets,
  variant = "page",
  showPresets = true,
  showHeader = true,
  badgeLabel = "Chiia Avatar Lab",
  title = "",
  showSaveButton = true,
  saveDisabled = false,
  onSaveReady,
  presetMode = "collection",
  fitViewport = false,
}: AvatarEditorProps) {
  const stageHostRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<AvatarStage | null>(null);

  const defaultConfig = useMemo(() => createDefaultConfig(), []);
  const [config, setConfig] = useState<AvatarConfig>(defaultConfig);
  const [isConfigReady, setIsConfigReady] = useState(false);
  const [activeTab, setActiveTab] = useState<EditorTab>("face");
  const [presets, setPresets] = useState<AvatarPreset[]>([]);
  const isSinglePreset = presetMode === "single";
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const host = stageHostRef.current;
    if (!host) return;

    const stage = new AvatarStage({
      width: 420,
      height: 520,
      backgroundAlpha: 0,
    });
    stageRef.current = stage;
    stage.attachTo(host);
    stage.startBlinking();

    const resizeStage = () => {
      const rect = host.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        stage.resize(rect.width, rect.height);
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
  }, [defaultConfig]);

  useEffect(() => {
    if (!stageRef.current) return;
    if (!isConfigReady) return;
    void stageRef.current.applyConfig(config);
  }, [config, isConfigReady]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      const basePresets = loadPresetsFromStorage(defaultConfig).map((preset) => ({
        ...preset,
        config: sanitizeConfig(preset.config, defaultConfig),
      }));
      let nextPresets = basePresets;

      if (onLoadPresets) {
        try {
          const apiPresets = (await onLoadPresets()) ?? [];
          nextPresets = apiPresets.map((preset) => ({
            ...preset,
            config: sanitizeConfig(preset.config, defaultConfig),
          }));
        } catch {
          nextPresets = basePresets;
        }
      }

      if (!mounted) return;

      if (isSinglePreset) {
        const latestPreset = nextPresets[0];
        setPresets(latestPreset ? [latestPreset] : []);
        setConfig(
          latestPreset
            ? sanitizeConfig(latestPreset.config, defaultConfig)
            : createRandomConfig(defaultConfig)
        );
        setIsConfigReady(true);
        return;
      }

      setPresets(nextPresets);
      setConfig(
        nextPresets.length > 0
          ? sanitizeConfig(nextPresets[0].config, defaultConfig)
          : createRandomConfig(defaultConfig)
      );
      setIsConfigReady(true);
    };
    void load();
    return () => {
      mounted = false;
    };
  }, [defaultConfig, isSinglePreset, onLoadPresets]);

  const updateConfig = (patch: Partial<AvatarConfig>) => {
    setConfig((prev) => ({
      ...prev,
      ...patch,
      shirtPattern: "solid",
      shirtSecondaryColor:
        typeof patch.shirtPrimaryColor === "string"
          ? patch.shirtPrimaryColor
          : prev.shirtPrimaryColor,
      updatedAt: new Date().toISOString(),
    }));
  };

  const handleRandomize = () => {
    const hair = randomFrom(["", ...avatarCatalog.hair.map((item) => item.id)]);
    const bangs = hair
      ? randomFrom([undefined, ...avatarCatalog.bangs.map((item) => item.id)])
      : undefined;
    const eyesAccessory = randomFrom([undefined, ...eyeAccessoryItems.map((item) => item.id)]);
    const facialHairAccessory = undefined;
    const accessories = [eyesAccessory, facialHairAccessory].filter(
      (id): id is string => Boolean(id)
    );
    const shirtColor = randomFrom(clothesColors);

    updateConfig({
      faceShapeId: avatarCatalog.face[0].id,
      bodyId: avatarCatalog.body[0].id,
      hairId: hair,
      bangsId: bangs,
      eyesId: avatarCatalog.eyes[0].id,
      noseId: avatarCatalog.nose[0].id,
      lipsId: avatarCatalog.lips[0].id,
      accessoryIds: accessories,
      skinTone: randomFrom(skinTones),
      eyeColor: randomFrom(eyeColors),
      hairColor: randomFrom(hairColors),
      lipsColor: randomFrom(lipsColors),
      shirtPattern: "solid",
      shirtPrimaryColor: shirtColor,
      shirtSecondaryColor: shirtColor,
      bodyColor: randomFrom(clothesColors),
    });
  };

  const handleReset = () => {
    setConfig({
      ...defaultConfig,
      updatedAt: new Date().toISOString(),
    });
  };

  const handleSave = useCallback(async () => {
    if (isSaving) return;
    setIsSaving(true);
    try {
      if (!stageRef.current) return;
      const thumbnailUrl = await stageRef.current.renderThumbnail();
      const preset: AvatarPreset = {
        id: createPresetId(),
        name: formatPresetName(presets.length + 1),
        thumbnailUrl,
        config,
        createdAt: new Date().toISOString(),
      };
      const nextPresets = isSinglePreset
        ? [preset]
        : [preset, ...presets].slice(0, 12);
      setPresets(nextPresets);
      savePresetsToStorage(nextPresets);
      if (onSavePreset) {
        await onSavePreset(preset);
      }
    } finally {
      setIsSaving(false);
    }
  }, [config, isSaving, isSinglePreset, onSavePreset, presets]);

  useEffect(() => {
    if (!onSaveReady) return;
    onSaveReady(handleSave);
  }, [handleSave, onSaveReady]);

  const handleLoadPreset = (preset: AvatarPreset) => {
    setConfig(sanitizeConfig(preset.config, defaultConfig));
  };

  const selectAccessoryInGroup = (
    groupIds: readonly string[],
    selectedId: string | undefined
  ) => {
    setConfig((prev) => {
      const withoutGroup = prev.accessoryIds.filter((id) => !groupIds.includes(id));
      const accessoryIds = selectedId ? [...withoutGroup, selectedId] : withoutGroup;
      return {
        ...prev,
        accessoryIds,
        updatedAt: new Date().toISOString(),
      };
    });
  };

  const selectedEyeAccessoryId = config.accessoryIds.find((id) =>
    eyeAccessoryIdSet.has(id)
  );
  const selectedFacialHairId = config.accessoryIds.find((id) =>
    facialHairIdSet.has(id)
  );

  const renderItemGrid = (
    items: AvatarItem[],
    selected: string | string[] | undefined,
    onSelect: (id: string) => void,
    allowNone = false,
    noneLabel = "None"
  ) => {
    const visibleItems = items.filter((item) => !item.hidden);
    const selectedIds = Array.isArray(selected) ? selected : [selected].filter(Boolean);
    return (
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {allowNone && (
          <button
            className={`${itemCardClass} ${
              !selected
                ? "border-[var(--chiia-lilac)]/60 shadow-[0_0_12px_rgba(159,143,204,0.22)]"
                : ""
            }`}
            onClick={() => onSelect("")}
            type="button"
          >
            <div className="h-10 rounded-lg bg-gradient-to-br from-slate-100 to-white" />
            <span className="text-xs font-medium text-slate-500">{noneLabel}</span>
            {!selected && (
              <span
                className="material-symbols-rounded absolute right-2 top-2 rounded-full bg-[var(--chiia-blue)] p-0.5 text-[16px] leading-none text-white"
                aria-hidden="true"
              >
                check
              </span>
            )}
          </button>
        )}
        {visibleItems.map((item) => {
          const isSelected = selectedIds.includes(item.id);
          const tileUrl = getTileUrl(item.textureUrl);
          return (
            <button
              key={item.id}
              className={`${itemCardClass} ${
                isSelected
                  ? "border-[var(--chiia-lilac)]/70 shadow-[0_0_18px_rgba(159,143,204,0.45)]"
                  : ""
              }`}
              onClick={() => onSelect(item.id)}
              type="button"
            >
              <div className="relative h-12 overflow-hidden rounded-lg border border-slate-200 bg-white">
                <img
                  src={tileUrl}
                  alt={item.label}
                  className="h-full w-full object-contain"
                  loading="lazy"
                  data-fallback-applied="false"
                  onError={(event) => {
                    const target = event.currentTarget;
                    if (target.dataset.fallbackApplied === "true") return;
                    target.dataset.fallbackApplied = "true";
                    target.src = item.textureUrl;
                  }}
                />
              </div>
              <span className="text-xs font-medium text-slate-700">{item.label}</span>
              {isSelected && (
                <span
                  className="material-symbols-rounded absolute right-2 top-2 rounded-full bg-[var(--chiia-blue)] p-0.5 text-[16px] leading-none text-white"
                  aria-hidden="true"
                >
                  check
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  };

  const renderColorGrid = (
    colors: string[],
    selected: string,
    onSelect: (value: string) => void
  ) => (
    <div className="grid grid-cols-5 gap-3 sm:grid-cols-6">
      {colors.map((color) => {
        const isSelected = selected === color;
        return (
          <button
            key={color}
            className={`relative h-10 rounded-full border transition ${
              isSelected
                ? "border-[var(--chiia-blue)]/80 shadow-[0_0_18px_rgba(0,86,184,0.6)]"
                : "border-slate-200"
            }`}
            onClick={() => onSelect(color)}
            style={{ backgroundColor: color }}
            type="button"
          >
            {isSelected && (
              <span
                className="material-symbols-rounded absolute inset-0 flex items-center justify-center text-[18px] leading-none text-white [text-shadow:0_1px_4px_rgba(159,143,204,0.45)]"
                aria-hidden="true"
              >
                check
              </span>
            )}
          </button>
        );
      })}
    </div>
  );

  const contentPaddingClass =
    variant === "embedded" ? "p-6" : fitViewport ? "px-4 py-4" : "px-4 py-6";
  const contentGapClass = fitViewport ? "gap-6" : "gap-8";
  const contentHeightClass = fitViewport ? "h-full min-h-0" : "";
  const sectionHeightClass = fitViewport ? "flex-1 min-h-0" : "";
  const panelHeightClass = fitViewport ? "min-h-0" : "";
  const isSaveButtonDisabled = isSaving || saveDisabled;
  const previewClass = fitViewport
    ? "relative flex-1 min-h-0 overflow-hidden rounded-2xl border border-chiia-surfaceAlt"
    : "relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-chiia-surfaceAlt";

  const coreContent = (
    <div
      className={`relative z-10 mx-auto flex max-w-6xl flex-col ${contentGapClass} ${contentPaddingClass} ${contentHeightClass}`}
    >
      {showHeader && (
        <header className="flex flex-col gap-3">
          <div className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-1 text-xs uppercase tracking-[0.2em] text-sky-200">
            {badgeLabel}
          </div>
          {title && (
            <h1 className="text-3xl font-semibold font-heading md:text-4xl">
              {title}
            </h1>
          )}
        </header>
      )}

      <section className={`grid gap-6 lg:grid-cols-[1.2fr_1fr] ${sectionHeightClass}`}>
        <div
          className={`flex flex-col gap-4 rounded-2xl border border-chiia-surfaceAlt bg-chiia-surfaceAlt p-4 text-chiia-ink shadow-[0_0_40px_rgba(14,165,233,0.18)] ${panelHeightClass}`}
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Avatar Preview</p>
            </div>
            <div className="flex items-center gap-2">
              <button className={actionButtonClass} onClick={handleRandomize} type="button">
                Randomize
              </button>
              <button className={actionButtonClass} onClick={handleReset} type="button">
                Reset
              </button>
            </div>
          </div>

          <div className={previewClass} style={{ backgroundColor: config.backgroundColor }}>
            <div
              ref={stageHostRef}
              className={`h-full w-full transition-opacity duration-300 ${
                isConfigReady ? "opacity-100" : "opacity-0 pointer-events-none"
              }`}
            />
          </div>
        </div>

        <div
          className={`flex flex-col gap-0 rounded-2xl border border-chiia-surfaceAlt bg-chiia-surfaceAlt p-4 text-chiia-ink shadow-[0_0_40px_rgba(236,72,153,0.16)] ${panelHeightClass}`}
        >
          <div className="overflow-x-auto">
            <div className="grid w-full min-w-[280px] grid-cols-4 gap-2 border-b border-chiia-surfaceAlt">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  className={`relative flex h-12 w-full items-center justify-center rounded-lg transition md:h-14 ${
                    activeTab === tab.id
                      ? "-mb-px rounded-b-none border-0 bg-chiia-surfaceAlt text-chiia-ink"
                      : "border border-chiia-softBlue2 bg-chiia-softBlue text-white hover:bg-chiia-softBlue2"
                  }`}
                  onClick={() => setActiveTab(tab.id)}
                  type="button"
                  aria-label={tab.label}
                >
                  {getTabIcon(tab.id, activeTab === tab.id)}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 min-h-0 overflow-y-auto pt-4">
            {activeTab === "hair" && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Hair color
                  </h3>
                  {renderColorGrid(hairColors, config.hairColor, (value) =>
                    updateConfig({ hairColor: value })
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Hairstyles
                  </h3>
                  {renderItemGrid(
                    getItemsByType("hair"),
                    config.hairId,
                    (id) => updateConfig({ hairId: id || "", bangsId: id ? config.bangsId : undefined }),
                    true,
                    "No hair"
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Bangs
                  </h3>
                  {renderItemGrid(
                    getItemsByType("bangs"),
                    config.bangsId,
                    (id) => updateConfig({ bangsId: id || undefined }),
                    true,
                    "No bangs"
                  )}
                </div>
              </div>
            )}

            {activeTab === "face" && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Skin tone
                  </h3>
                  {renderColorGrid(skinTones, config.skinTone, (value) =>
                    updateConfig({ skinTone: value })
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Eye color
                  </h3>
                  {renderColorGrid(eyeColors, config.eyeColor, (value) =>
                    updateConfig({ eyeColor: value })
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Lips color
                  </h3>
                  {renderColorGrid(lipsColors, config.lipsColor, (value) =>
                    updateConfig({ lipsColor: value })
                  )}
                </div>
              </div>
            )}

            {activeTab === "accessories" && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Eyes
                  </h3>
                  {renderItemGrid(
                    eyeAccessoryItems,
                    selectedEyeAccessoryId,
                    (id) =>
                      selectAccessoryInGroup(accessoryGroups.eyes, id || undefined),
                    true,
                    "None"
                  )}
                </div>

                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Facial hair
                  </h3>
                  {renderItemGrid(
                    facialHairItems,
                    selectedFacialHairId,
                    (id) =>
                      selectAccessoryInGroup(accessoryGroups.facialHair, id || undefined),
                    true,
                    "None"
                  )}
                </div>
              </div>
            )}

            {activeTab === "shirt" && (
              <div className="flex flex-col gap-6">
                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Color
                  </h3>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-3">
                      <span className="relative h-10 w-16">
                        <span
                          className="absolute inset-0 rounded-full border border-slate-200"
                          style={{ backgroundColor: config.shirtPrimaryColor }}
                        />
                        <input
                          type="color"
                          value={config.shirtPrimaryColor}
                          onChange={(event) => {
                            const nextColor = normalizeHexColor(event.target.value);
                            if (!nextColor) return;
                            updateConfig({
                              shirtPattern: "solid",
                              shirtPrimaryColor: nextColor,
                              shirtSecondaryColor: nextColor,
                            });
                          }}
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          aria-label="Shirt primary color"
                        />
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        Primary
                      </span>
                    </label>
                  </div>
                </div>

                <div className="flex flex-col gap-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-600">
                    Background
                  </h3>
                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-3">
                      <span className="relative h-10 w-16">
                        <span
                          className="absolute inset-0 rounded-full border border-slate-200"
                          style={{ backgroundColor: config.backgroundColor }}
                        />
                        <input
                          type="color"
                          value={config.backgroundColor}
                          onChange={(event) => {
                            const nextColor = normalizeHexColor(event.target.value);
                            if (!nextColor) return;
                            updateConfig({ backgroundColor: nextColor });
                          }}
                          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
                          aria-label="Avatar background color"
                        />
                      </span>
                      <span className="text-xs font-medium text-slate-600">
                        Color
                      </span>
                    </label>
                  </div>
                </div>
              </div>
            )}
          </div>

          {showSaveButton && (
            <div className="flex flex-col gap-3 border-t border-slate-200 pt-4">
              <button
                className={`rounded-xl bg-gradient-to-r from-[var(--chiia-blue)] to-[var(--chiia-lilac)] px-4 py-3 text-sm font-semibold text-white shadow-[0_0_24px_rgba(103,138,203,0.45)] transition ${
                  isSaveButtonDisabled
                    ? "cursor-not-allowed opacity-70"
                    : "hover:-translate-y-0.5"
                }`}
                onClick={handleSave}
                type="button"
                disabled={isSaveButtonDisabled}
              >
                {isSaving ? "Saving..." : "Save"}
              </button>
            </div>
          )}
        </div>
      </section>

      {showPresets && (
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Saved presets</h2>
            <span className="text-xs text-white/50">{presets.length} saved</span>
          </div>
          {presets.length === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/5 p-6 text-sm text-white/60">
              No presets saved yet. Tap Save avatar preset to create your first
              entry.
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {presets.map((preset) => (
                <button
                  key={preset.id}
                  className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-left transition hover:-translate-y-0.5 hover:border-white/30"
                  onClick={() => handleLoadPreset(preset)}
                  type="button"
                >
                  <div className="aspect-[4/5] overflow-hidden rounded-xl border border-white/10 bg-black/40">
                    <img
                      src={preset.thumbnailUrl}
                      alt={preset.name}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-semibold">{preset.name}</p>
                      <p className="text-xs text-white/50">
                        {new Date(preset.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-white/70">
                      Load
                    </span>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );

  if (variant === "embedded") {
    return <div className="text-white">{coreContent}</div>;
  }

  const mainClass = fitViewport ? "h-screen overflow-hidden" : "min-h-screen";
  const shellClass = fitViewport ? "relative h-full overflow-hidden" : "relative overflow-hidden";
  return (
    <main className={`${mainClass} bg-[#0b0f19] text-white`}>
      <div className={shellClass}>
        <div
          className="pointer-events-none absolute inset-0 opacity-80"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(59,130,246,0.25), transparent 45%), radial-gradient(circle at 80% 10%, rgba(236,72,153,0.22), transparent 40%), radial-gradient(circle at 50% 85%, rgba(14,165,233,0.2), transparent 45%), conic-gradient(from 120deg at 50% 30%, rgba(124,58,237,0.08), rgba(236,72,153,0.08), rgba(59,130,246,0.08), rgba(124,58,237,0.08))",
            backgroundBlendMode: "screen",
          }}
        />
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          style={{
            backgroundImage:
              "repeating-linear-gradient(0deg, rgba(255,255,255,0.06) 0px, rgba(255,255,255,0.06) 1px, transparent 1px, transparent 8px), repeating-linear-gradient(90deg, rgba(255,255,255,0.04) 0px, rgba(255,255,255,0.04) 1px, transparent 1px, transparent 10px)",
            mixBlendMode: "screen",
          }}
        />
        {coreContent}
      </div>
    </main>
  );
}
