import type { CSSProperties } from "react";
import { assets, type AssetName } from "./registry";

export interface ImageProps {
  /** Key from the assets registry. */
  name: AssetName;
  /** Required for accessibility. */
  alt: string;
  /** Intrinsic size. Both are required — they reserve layout space so the
   *  page doesn't jump when the image arrives (Cumulative Layout Shift). */
  width: number;
  height: number;
  /** true for above-the-fold images: load eagerly at high network priority. */
  priority?: boolean;
  className?: string;
  style?: CSSProperties;
}

export default function Image({ name, alt, width, height, priority = false, className, style }: ImageProps) {
  return (
    <img
      src={assets[name]}
      alt={alt} 
      // width/height + aspect-ratio give the browser the shape of the image
      // before a single byte arrives, so the surrounding layout is final
      // from the first paint and nothing shifts once it loads.
      width={width}
      height={height}
      // Below-the-fold images shouldn't compete for bandwidth with what's
      // already on screen; above-the-fold ones should be requested ASAP.
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : undefined}
      // Keeps decoding off the critical path for anything not preloaded.
      decoding="async"
      className={className}
      style={{ width: "100%", height: "auto", aspectRatio: `${width} / ${height}`, ...style }}
    />
  );
}
