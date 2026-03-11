const toCssHex = (hex: string) =>
  (hex.startsWith("#") ? hex : `#${hex}`).toLowerCase();

const skinToneHex = [
  "edc4b3",
  "e6b8a2",
  "deab90",
  "cd9777",
  "b07d62",
  "8a5a44",
  "774936",
  "50362a",
] as const;

const eyeColorHex = [
  "291800",
  "58290e",
  "7a151b",
  "4fadf5",
  "3c9d6e",
] as const;

const hairColorHex = [
  "0e0906",
  "37201b",
  "6d3e37",
  "8c6554",
  "ba7141",
  "ffe699",
  "7b0000",
  "5ad1d1",
  "a952cb",
  "34d56c",
] as const;

const lipsColorHex = [
  "800f2f",
  "a4133c",
  "ff4d6d",
  "ff758f",
  "ff8fa3",
] as const;

export const skinTonePalette = skinToneHex.map(toCssHex);
export const eyeColorPalette = eyeColorHex.map(toCssHex);
export const hairColorPalette = hairColorHex.map(toCssHex);
export const clothesColorPalette = [...hairColorPalette];
export const lipsColorPalette = lipsColorHex.map(toCssHex);
