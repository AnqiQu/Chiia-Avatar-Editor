export type AvatarItemType =
  | "face"
  | "body"
  | "hair"
  | "bangs"
  | "eyes"
  | "nose"
  | "lips"
  | "accessory";

export type ShirtPattern = "solid";

export type AvatarItem = {
  id: string;
  type: AvatarItemType;
  label: string;
  textureUrl: string;
  zIndex: number;
  tags?: string[];
  hidden?: boolean;
};

export type AvatarConfig = {
  version: number;
  faceShapeId: string;
  bodyId: string;
  hairId: string;
  bangsId?: string;
  eyesId: string;
  noseId: string;
  lipsId: string;
  accessoryIds: string[];
  skinTone: string;
  eyeColor: string;
  hairColor: string;
  lipsColor: string;
  shirtPattern: ShirtPattern;
  shirtPrimaryColor: string;
  shirtSecondaryColor: string;
  bodyColor: string;
  backgroundColor: string;
  updatedAt: string;
};

export type AvatarPreset = {
  id: string;
  name: string;
  thumbnailUrl: string;
  config: AvatarConfig;
  createdAt: string;
};

export const AVATAR_CONFIG_VERSION = 2;

export function serializeAvatarConfig(config: AvatarConfig) {
  return JSON.stringify(config);
}

export function deserializeAvatarConfig(
  raw: string,
  fallback: AvatarConfig
): AvatarConfig {
  try {
    const parsed = JSON.parse(raw) as Partial<AvatarConfig> | null;
    if (!parsed || typeof parsed !== "object") return fallback;

    return {
      ...fallback,
      ...parsed,
      version: AVATAR_CONFIG_VERSION,
      accessoryIds: Array.isArray(parsed.accessoryIds)
        ? parsed.accessoryIds
        : fallback.accessoryIds,
      updatedAt:
        typeof parsed.updatedAt === "string"
          ? parsed.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return fallback;
  }
}
