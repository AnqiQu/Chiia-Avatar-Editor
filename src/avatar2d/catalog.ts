import {
  AVATAR_CONFIG_VERSION,
  AvatarConfig,
  AvatarItem,
  AvatarItemType,
} from "./types";
import {
  clothesColorPalette,
  eyeColorPalette,
  hairColorPalette,
  lipsColorPalette,
  skinTonePalette,
} from "./palettes";

const layerAsset = (fileName: string) => `/avatar2d/layers/${fileName}`;

export const BASE_DIMENSIONS = {
  width: 1953,
  height: 1952,
};

export const LAYER_Z = {
  hair: 10,
  face: 20,
  body: 30,
  nose: 40,
  eyes: 50,
  lips: 60,
  accessory: 70,
  bangs: 80,
};

const faceItems: AvatarItem[] = [
  {
    id: "face-base",
    type: "face",
    label: "Face",
    textureUrl: layerAsset("face.svg"),
    zIndex: LAYER_Z.face,
  },
];

const bodyItems: AvatarItem[] = [
  {
    id: "body-base",
    type: "body",
    label: "Body",
    textureUrl: layerAsset("body.svg"),
    zIndex: LAYER_Z.body,
  },
];

const hairItems: AvatarItem[] = [
  {
    id: "hair-afro",
    type: "hair",
    label: "Afro",
    textureUrl: layerAsset("hair-afro.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-long",
    type: "hair",
    label: "Long straight",
    textureUrl: layerAsset("hair-long.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-long-bob",
    type: "hair",
    label: "Bob",
    textureUrl: layerAsset("hair-long-bob.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-long-bun",
    type: "hair",
    label: "Bun",
    textureUrl: layerAsset("hair-long-bun.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-long-doublebuns",
    type: "hair",
    label: "Double Buns",
    textureUrl: layerAsset("hair-long-doublebuns.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-long-pigtails",
    type: "hair",
    label: "Pigtails",
    textureUrl: layerAsset("hair-long-pigtails.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-long-ponytail",
    type: "hair",
    label: "Ponytail",
    textureUrl: layerAsset("hair-long-ponytail.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-long-puffy",
    type: "hair",
    label: "Long voluminous",
    textureUrl: layerAsset("hair-long-puffy.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-long-spacebuns",
    type: "hair",
    label: "Space Buns",
    textureUrl: layerAsset("hair-long-spacebuns.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-short-aboveears",
    type: "hair",
    label: "Short Above Ears",
    textureUrl: layerAsset("hair-short-aboveears.svg"),
    zIndex: LAYER_Z.hair,
  },
  {
    id: "hair-short-belowears",
    type: "hair",
    label: "Short Below Ears",
    textureUrl: layerAsset("hair-short-belowears.svg"),
    zIndex: LAYER_Z.hair,
  },
];

const bangsItems: AvatarItem[] = [
  {
    id: "bangs-leftonly",
    type: "bangs",
    label: "Half part",
    textureUrl: layerAsset("bangs-leftonly.svg"),
    zIndex: LAYER_Z.bangs,
  },
  {
    id: "bangs-middle",
    type: "bangs",
    label: "Middle part",
    textureUrl: layerAsset("bangs-middle.svg"),
    zIndex: LAYER_Z.bangs,
  },
  {
    id: "bangs-side",
    type: "bangs",
    label: "Side part",
    textureUrl: layerAsset("bangs-side.svg"),
    zIndex: LAYER_Z.bangs,
  },
  {
    id: "bangs-straight",
    type: "bangs",
    label: "Straight",
    textureUrl: layerAsset("bangs-straight.svg"),
    zIndex: LAYER_Z.bangs,
  },
];

const eyesItems: AvatarItem[] = [
  {
    id: "eyes-open",
    type: "eyes",
    label: "Eyes",
    textureUrl: layerAsset("eyes-open.svg"),
    zIndex: LAYER_Z.eyes,
  },
];

const noseItems: AvatarItem[] = [
  {
    id: "nose-base",
    type: "nose",
    label: "Nose",
    textureUrl: layerAsset("nose.svg"),
    zIndex: LAYER_Z.nose,
  },
];

const lipsItems: AvatarItem[] = [
  {
    id: "mouth-default",
    type: "lips",
    label: "mouth",
    textureUrl: layerAsset("mouth-closed.svg"),
    zIndex: LAYER_Z.lips,
  },
];

const accessoryItems: AvatarItem[] = [
  {
    id: "accessory-beard",
    type: "accessory",
    label: "Beard",
    textureUrl: layerAsset("accessory-beard.svg"),
    zIndex: LAYER_Z.accessory,
    tags: ["hair-color"],
  },
  {
    id: "accessory-eyepatch",
    type: "accessory",
    label: "Eyepatch",
    textureUrl: layerAsset("accessory-eyepatch.svg"),
    zIndex: LAYER_Z.accessory,
  },
  {
    id: "accessory-lashes",
    type: "accessory",
    label: "Long Eyelashes",
    textureUrl: layerAsset("accessory-lashes.svg"),
    zIndex: LAYER_Z.eyes - 1,
  },
  {
    id: "accessory-glasses",
    type: "accessory",
    label: "Glasses (black)",
    textureUrl: layerAsset("accessory-glasses.svg"),
    zIndex: LAYER_Z.accessory,
  },
  {
    id: "accessory-glasses2",
    type: "accessory",
    label: "Glasses (white)",
    textureUrl: layerAsset("accessory-glasses2.svg"),
    zIndex: LAYER_Z.accessory,
  },
  {
    id: "accessory-glasses3",
    type: "accessory",
    label: "Glasses (round)",
    textureUrl: layerAsset("accessory-glasses3.svg"),
    zIndex: LAYER_Z.accessory,
  },
  {
    id: "accessory-goatee",
    type: "accessory",
    label: "Goatee",
    textureUrl: layerAsset("accessory-goatee.svg"),
    zIndex: LAYER_Z.accessory,
    tags: ["hair-color"],
  },
  {
    id: "accessory-moustache",
    type: "accessory",
    label: "Moustache",
    textureUrl: layerAsset("accessory-moustache.svg"),
    zIndex: LAYER_Z.accessory,
    tags: ["hair-color"],
  },
];

export const avatarCatalog: Record<AvatarItemType, AvatarItem[]> = {
  face: faceItems,
  body: bodyItems,
  hair: hairItems,
  bangs: bangsItems,
  eyes: eyesItems,
  nose: noseItems,
  lips: lipsItems,
  accessory: accessoryItems,
};

export const skinTones = skinTonePalette;
export const eyeColors = eyeColorPalette;
export const hairColors = hairColorPalette;
export const clothesColors = clothesColorPalette;
export const lipsColors = lipsColorPalette;

export const accessoryGroups = {
  eyes: [
    "accessory-glasses",
    "accessory-glasses2",
    "accessory-glasses3",
    "accessory-eyepatch",
    "accessory-lashes",
  ],
  facialHair: [
    "accessory-moustache",
    "accessory-beard",
    "accessory-goatee",
  ],
} as const;

export const mouthTextureSets: Record<string, string[]> = {
  "mouth-default": [layerAsset("mouth-closed.svg"), layerAsset("mouth-open.svg")],
};

export const eyesBlinkTextureMap: Record<string, string | null> = {
  "eyes-open": layerAsset("eyes-closed.svg"),
};

export function getItemsByType(type: AvatarItemType) {
  return avatarCatalog[type];
}

export function getItemById(id: string | undefined | null) {
  if (!id) return null;
  const types = Object.keys(avatarCatalog) as AvatarItemType[];
  for (const type of types) {
    const found = avatarCatalog[type].find((item) => item.id === id);
    if (found) return found;
  }
  return null;
}

export function getMouthTextureUrls(lipsId: string) {
  return mouthTextureSets[lipsId] ?? mouthTextureSets["mouth-default"];
}

export function getEyesBlinkTextureUrl(eyesId: string) {
  return eyesBlinkTextureMap[eyesId] ?? null;
}

export function createDefaultConfig(): AvatarConfig {
  return {
    version: AVATAR_CONFIG_VERSION,
    faceShapeId: faceItems[0].id,
    bodyId: bodyItems[0].id,
    hairId: hairItems[0].id,
    bangsId: undefined,
    eyesId: eyesItems[0].id,
    noseId: noseItems[0].id,
    lipsId: lipsItems[0].id,
    accessoryIds: [],
    skinTone: skinTones[0],
    eyeColor: eyeColors[0],
    hairColor: hairColors[0],
    lipsColor: lipsColors[0],
    shirtPattern: "solid",
    shirtPrimaryColor: clothesColors[0],
    shirtSecondaryColor: clothesColors[0],
    bodyColor: clothesColors[0],
    backgroundColor: "#ffffff",
    updatedAt: new Date().toISOString(),
  };
}
