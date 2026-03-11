import {
  Application,
  Assets,
  Container,
  Graphics,
  RenderTexture,
  Sprite,
  Texture,
} from "pixi.js";

import {
  BASE_DIMENSIONS,
  LAYER_Z,
  getEyesBlinkTextureUrl,
  getItemById,
  getMouthTextureUrls,
} from "../catalog";
import type { AvatarConfig } from "../types";
import { createLipSyncLoop, type LipSyncLoop } from "./audioLipSync";

export type AvatarStageOptions = {
  width: number;
  height: number;
  backgroundAlpha?: number;
  verticalAlign?: "center" | "bottom";
};

export class AvatarStage {
  private app: Application | null;
  private root: Container;
  private avatarContainer: Container;
  private hairSprite: Sprite;
  private faceSprite: Sprite;
  private bodySprite: Sprite;
  private noseSprite: Sprite;
  private eyelashSprite: Sprite;
  private eyesSprite: Sprite;
  private blinkSprite: Sprite;
  private eyesOpenTexture: Texture | null = null;
  private eyesBlinkTexture: Texture | null = null;
  private mouthSprite: Sprite;
  private accessoryContainer: Container;
  private bangsSprite: Sprite;
  private textureCache = new Map<string, Texture>();
  private lipSyncLoop: LipSyncLoop | null = null;
  private blinkTimeout: number | null = null;
  private canBlink = false;
  private eyesVisible = false;
  private mouthTextures: Texture[] = [];
  private mouthIndex = 0;
  private readyPromise: Promise<void>;
  private pendingResize: { width: number; height: number } | null = null;
  private destroyed = false;
  private blinkingActive = false;
  private applyConfigVersion = 0;
  private verticalAlign: "center" | "bottom";

  constructor({
    width,
    height,
    backgroundAlpha = 0,
    verticalAlign = "center",
  }: AvatarStageOptions) {
    let app = new Application() as Application & {
      init?: (options: {
        width: number;
        height: number;
        backgroundAlpha?: number;
        antialias?: boolean;
      }) => Promise<void>;
      view?: HTMLCanvasElement;
      canvas?: HTMLCanvasElement;
    };

    if (typeof app.init === "function") {
      this.readyPromise = app.init({
        width,
        height,
        backgroundAlpha,
        antialias: true,
      });
    } else {
      app = new Application({
        width,
        height,
        backgroundAlpha,
        antialias: true,
      }) as typeof app;
      this.readyPromise = Promise.resolve();
    }

    this.app = app;
    this.verticalAlign = verticalAlign;

    this.root = new Container();
    this.avatarContainer = new Container();
    this.avatarContainer.sortableChildren = true;

    this.hairSprite = new Sprite();
    this.faceSprite = new Sprite();
    this.bodySprite = new Sprite();
    this.noseSprite = new Sprite();
    this.eyelashSprite = new Sprite();
    this.eyesSprite = new Sprite();
    this.blinkSprite = new Sprite();
    this.mouthSprite = new Sprite();
    this.accessoryContainer = new Container();
    this.bangsSprite = new Sprite();

    // Required base order: hair -> face -> body -> nose -> eyes -> mouth -> accessories -> bangs.
    this.hairSprite.zIndex = LAYER_Z.hair;
    this.faceSprite.zIndex = LAYER_Z.face;
    this.bodySprite.zIndex = LAYER_Z.body;
    this.noseSprite.zIndex = LAYER_Z.nose;
    this.eyelashSprite.zIndex = LAYER_Z.eyes - 1;
    this.eyesSprite.zIndex = LAYER_Z.eyes;
    this.blinkSprite.zIndex = LAYER_Z.eyes + 1;
    this.mouthSprite.zIndex = LAYER_Z.lips;
    this.accessoryContainer.zIndex = LAYER_Z.accessory;
    this.bangsSprite.zIndex = LAYER_Z.bangs;

    this.avatarContainer.addChild(
      this.hairSprite,
      this.faceSprite,
      this.bodySprite,
      this.noseSprite,
      this.eyelashSprite,
      this.eyesSprite,
      this.blinkSprite,
      this.mouthSprite,
      this.accessoryContainer,
      this.bangsSprite
    );

    this.root.addChild(this.avatarContainer);
    this.app!.stage.addChild(this.root);
    this.pendingResize = { width, height };
    void this.readyPromise.then(() => this.flushPendingResize());

    this.blinkSprite.visible = false;
  }

  attachTo(host: HTMLDivElement) {
    void this.readyPromise.then(() => {
      if (this.destroyed || !this.app) return;
      const canvas =
        (this.app as any).canvas ?? (this.app as any).view ?? undefined;
      if (!canvas) return;
      canvas.style.width = "100%";
      canvas.style.height = "100%";
      host.appendChild(canvas);
    });
  }

  resize(width: number, height: number) {
    if (this.destroyed) return;
    const app = this.app;
    if (!app?.renderer) {
      this.pendingResize = { width, height };
      return;
    }
    app.renderer.resize(width, height);
    const scale = Math.min(
      width / BASE_DIMENSIONS.width,
      height / BASE_DIMENSIONS.height
    );
    this.avatarContainer.scale.set(scale);
    const scaledHeight = BASE_DIMENSIONS.height * scale;
    this.avatarContainer.position.set(
      (width - BASE_DIMENSIONS.width * scale) / 2,
      this.verticalAlign === "bottom"
        ? height - scaledHeight
        : (height - scaledHeight) / 2
    );
  }

  async applyConfig(config: AvatarConfig) {
    await this.readyPromise;
    if (this.destroyed) return;
    const configVersion = ++this.applyConfigVersion;

    const hair = getItemById(config.hairId);
    const face = getItemById(config.faceShapeId);
    const body = getItemById(config.bodyId);
    const nose = getItemById(config.noseId);
    const eyes = getItemById(config.eyesId);
    const lips = getItemById(config.lipsId);
    const bangs = getItemById(config.bangsId);

    if (hair) {
      const hairTexture = await this.loadTexture(hair.textureUrl);
      if (!this.isApplyConfigCurrent(configVersion)) return;
      this.hairSprite.texture = hairTexture;
      this.applySpriteSize(this.hairSprite, hairTexture, false);
      this.hairSprite.tint = this.hexToTint(config.hairColor);
      this.hairSprite.visible = true;
    } else {
      this.hairSprite.visible = false;
    }

    if (face) {
      this.faceSprite.texture = await this.loadTexture(face.textureUrl);
      if (!this.isApplyConfigCurrent(configVersion)) return;
      this.faceSprite.tint = this.hexToTint(config.skinTone);
      this.faceSprite.visible = true;
    } else {
      this.faceSprite.visible = false;
    }

    if (body) {
      const bodyTexture = await this.loadTexture(body.textureUrl);
      if (!this.isApplyConfigCurrent(configVersion)) return;
      this.bodySprite.texture = bodyTexture;
      this.applySpriteSize(this.bodySprite, bodyTexture, false);
      this.bodySprite.tint = body.tags?.includes("no-tint")
        ? 0xffffff
        : this.hexToTint(config.shirtPrimaryColor);
      this.bodySprite.visible = true;
    } else {
      this.bodySprite.visible = false;
    }

    if (nose) {
      this.noseSprite.texture = await this.loadTexture(nose.textureUrl);
      if (!this.isApplyConfigCurrent(configVersion)) return;
      this.noseSprite.visible = true;
    } else {
      this.noseSprite.visible = false;
    }

    if (eyes) {
      const eyesTexture = await this.loadTexture(eyes.textureUrl);
      if (!this.isApplyConfigCurrent(configVersion)) return;
      this.eyesOpenTexture = eyesTexture;
      this.eyesSprite.texture = eyesTexture;
      this.eyesSprite.tint = this.hexToTint(config.eyeColor);
      this.eyesSprite.visible = true;
      this.eyesVisible = true;

      const blinkTextureUrl = getEyesBlinkTextureUrl(eyes.id);
      if (blinkTextureUrl) {
        const blinkTexture = await this.loadTexture(blinkTextureUrl);
        if (!this.isApplyConfigCurrent(configVersion)) return;
        this.eyesBlinkTexture = blinkTexture;
        this.blinkSprite.tint = this.hexToTint(config.eyeColor);
        this.canBlink = true;
      } else {
        this.eyesBlinkTexture = null;
        this.canBlink = false;
      }
      this.blinkSprite.visible = false;
    } else {
      this.eyesSprite.visible = false;
      this.blinkSprite.visible = false;
      this.eyesVisible = false;
      this.canBlink = false;
      this.eyesOpenTexture = null;
      this.eyesBlinkTexture = null;
    }

    if (lips) {
      const mouthUrls = getMouthTextureUrls(lips.id);
      this.mouthTextures = await Promise.all(
        mouthUrls.map((url) => this.loadTexture(url))
      );
      if (!this.isApplyConfigCurrent(configVersion)) return;
      this.mouthSprite.tint = this.hexToTint(config.lipsColor);
      this.setMouthIndex(this.mouthIndex);
      this.mouthSprite.visible = true;
    } else {
      this.mouthSprite.visible = false;
      this.mouthTextures = [];
    }

    if (bangs) {
      const bangsTexture = await this.loadTexture(bangs.textureUrl);
      if (!this.isApplyConfigCurrent(configVersion)) return;
      this.bangsSprite.texture = bangsTexture;
      this.applySpriteSize(this.bangsSprite, bangsTexture, false);
      this.bangsSprite.tint = this.hexToTint(config.hairColor);
      this.bangsSprite.visible = true;
    } else {
      this.bangsSprite.visible = false;
    }

    await this.applyAccessories(config.accessoryIds, config.hairColor, configVersion);
    if (!this.isApplyConfigCurrent(configVersion)) return;

    if (this.blinkingActive) {
      this.startBlinking();
    }
  }

  bindLipSync(analyser: AnalyserNode) {
    if (this.destroyed || !this.mouthTextures.length) return;
    this.lipSyncLoop?.stop();
    this.lipSyncLoop = createLipSyncLoop(
      analyser,
      (index) => this.setMouthIndex(index),
      { mouthCount: this.mouthTextures.length }
    );
    this.lipSyncLoop.start();
  }

  stopLipSync() {
    this.lipSyncLoop?.stop();
    this.lipSyncLoop = null;
    this.setMouthIndex(0);
  }

  startBlinking() {
    this.stopBlinking();
    this.blinkingActive = true;
    const blinkOnce = () => {
      if (!this.canBlink || this.destroyed) {
        scheduleNext();
        return;
      }
      if (this.eyesBlinkTexture) {
        this.eyesSprite.texture = this.eyesBlinkTexture;
        this.eyesSprite.visible = true;
        this.blinkSprite.visible = false;
      } else {
        this.eyesSprite.visible = false;
        this.blinkSprite.tint = this.eyesSprite.tint;
        this.blinkSprite.visible = true;
      }
      const closeDuration = 100 + Math.random() * 300;
      window.setTimeout(() => {
        if (this.eyesOpenTexture) {
          this.eyesSprite.texture = this.eyesOpenTexture;
        }
        this.blinkSprite.visible = false;
        if (this.eyesVisible) {
          this.eyesSprite.visible = true;
        }
        scheduleNext();
      }, closeDuration);
    };
    const scheduleNext = () => {
      const delay = this.exponentialDelay(4000);
      this.blinkTimeout = window.setTimeout(() => blinkOnce(), delay);
    };
    scheduleNext();
  }

  stopBlinking() {
    if (this.blinkTimeout) window.clearTimeout(this.blinkTimeout);
    this.blinkTimeout = null;
    this.blinkSprite.visible = false;
    this.blinkingActive = false;
    if (this.eyesOpenTexture) {
      this.eyesSprite.texture = this.eyesOpenTexture;
    }
    if (this.eyesVisible) {
      this.eyesSprite.visible = true;
    }
  }

  async renderThumbnail() {
    await this.readyPromise;
    const app = this.app;
    if (this.destroyed || !app?.renderer) return "";
    const canvas = app.renderer.extract.canvas(this.root);
    if (!canvas || typeof canvas.toDataURL !== "function") return "";
    return canvas.toDataURL("image/png");
  }

  destroy() {
    if (this.destroyed) return;
    this.destroyed = true;
    this.stopBlinking();
    this.stopLipSync();
    this.textureCache.forEach((texture) => texture.destroy(true));
    this.textureCache.clear();
    try {
      this.app?.destroy?.(true, { children: true });
    } catch {}
    this.app = null;
  }

  private flushPendingResize() {
    if (this.destroyed || !this.pendingResize || !this.app?.renderer) return;
    const { width, height } = this.pendingResize;
    this.pendingResize = null;
    this.resize(width, height);
  }

  private async applyAccessories(
    accessoryIds: string[],
    hairColor: string,
    configVersion: number
  ) {
    await this.readyPromise;
    if (!this.isApplyConfigCurrent(configVersion)) return;
    this.eyelashSprite.visible = false;
    this.accessoryContainer.removeChildren().forEach((child) => child.destroy());

    const validIds = accessoryIds.filter(Boolean);
    for (const accessoryId of validIds) {
      if (accessoryId === "accessory-lashes") {
        const accessory = getItemById(accessoryId);
        if (!accessory) continue;
        this.eyelashSprite.texture = await this.loadTexture(accessory.textureUrl);
        if (!this.isApplyConfigCurrent(configVersion)) return;
        this.eyelashSprite.visible = true;
        continue;
      }
      const accessory = getItemById(accessoryId);
      if (!accessory) continue;
      const sprite = new Sprite(await this.loadTexture(accessory.textureUrl));
      if (!this.isApplyConfigCurrent(configVersion)) return;
      sprite.zIndex = accessory.zIndex;
      if (
        accessory.tags?.includes("hair-color") &&
        !accessory.tags?.includes("no-tint")
      ) {
        sprite.tint = this.hexToTint(hairColor);
      }
      this.accessoryContainer.addChild(sprite);
    }
  }

  private setMouthIndex(index: number) {
    if (!this.mouthTextures.length) return;
    const clamped = Math.max(0, Math.min(index, this.mouthTextures.length - 1));
    this.mouthIndex = clamped;
    this.mouthSprite.texture = this.mouthTextures[clamped];
  }

  private async loadTexture(url: string) {
    const cached = this.textureCache.get(url);
    if (cached) return cached;

    let texture: Texture;
    if (url.startsWith("placeholder:")) {
      texture = this.createPlaceholderTexture();
    } else {
      try {
        texture = await Assets.load(url);
      } catch (error) {
        console.error(`Failed to load avatar layer texture: ${url}`, error);
        texture = this.createPlaceholderTexture();
      }
    }
    this.textureCache.set(url, texture);
    return texture;
  }

  private createPlaceholderTexture() {
    const app = this.app;
    if (this.destroyed || !app?.renderer) {
      return Texture.EMPTY;
    }

    const container = new Container();
    const graphics = new Graphics();
    graphics.beginFill(0xffffff, 1);
    graphics.drawRoundedRect(120, 100, 272, 320, 40);
    graphics.endFill();
    container.addChild(graphics);

    const renderTexture = RenderTexture.create({
      width: BASE_DIMENSIONS.width,
      height: BASE_DIMENSIONS.height,
    });
    app.renderer.render(container, {
      renderTexture,
    });
    container.destroy({ children: true });
    return renderTexture;
  }

  private isApplyConfigCurrent(configVersion: number) {
    return !this.destroyed && configVersion === this.applyConfigVersion;
  }

  private hexToTint(hex: string) {
    const cleaned = hex.replace("#", "");
    const parsed = Number.parseInt(cleaned, 16);
    return Number.isNaN(parsed) ? 0xffffff : parsed;
  }

  private exponentialDelay(meanMs: number) {
    const u = Math.random();
    return -Math.log(1 - u) * meanMs;
  }

  private applySpriteSize(sprite: Sprite, texture: Texture, fullSize: boolean) {
    if (fullSize) {
      sprite.width = BASE_DIMENSIONS.width;
      sprite.height = BASE_DIMENSIONS.height;
      return;
    }
    sprite.width = texture.width;
    sprite.height = texture.height;
  }
}
