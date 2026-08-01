import hero from "../assets/hero.png";
import react from "../assets/react.svg";
import central from "../assets/central.webp";

export const assets = {
  hero,
  react,
  central,
} as const;

export type AssetName = keyof typeof assets;

export const assetNames = Object.keys(assets) as AssetName[];

/**
 * Named constants for each asset, so you write <Image name={ASSET.hero} />
 * instead of a bare "hero" string — rename-safe and autocompletable.
 *
 * Derived from `assets` rather than hand-written, so adding an asset above
 * is still a one-line change. The assertion tells TypeScript each value is
 * its own literal type ({ hero: "hero" }), which Object.fromEntries alone
 * would widen to plain `string` and lose.
 */
export const ASSET = Object.fromEntries(assetNames.map((name) => [name, name])) as {
  [K in AssetName]: K;
};
