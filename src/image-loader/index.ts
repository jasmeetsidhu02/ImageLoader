// Single entry point, so app code imports from "./image-loader" and never
// needs to know which file each piece lives in.

// registry — the list of images, by name
export { assets, assetNames, ASSET, type AssetName } from "./registry";

// hook — preloads the registry, reports progress for a splash/loading screen
export { useAssetLoader } from "./useAssetLoader";

// component — renders a registered image without layout shift
export { default as Image, type ImageProps } from "./Image";
