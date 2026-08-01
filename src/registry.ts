import { createAssetRegistry } from "use-preload-images";

import hero from "./assets/hero.png";
import react from "./assets/react.svg";
import central from "./assets/central.webp";

/**
 * Every image this app uses, registered by name.
 *
 * Add an import plus a line below and it's automatically preloaded by
 * useAssetLoader and available as <Image name={ASSET.yourName} />.
 *
 * The loading machinery lives in the `use-preload-images` package. These
 * imports stay here because only this app's bundler can resolve them.
 */
export const { ASSET, useAssetLoader, Image } = createAssetRegistry({
  hero,
  react,
  central,
});
