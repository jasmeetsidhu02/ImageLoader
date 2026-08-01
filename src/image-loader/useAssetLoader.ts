import { useEffect, useState } from "react";
import { assets, assetNames } from "./registry";

/**
 * Preloads every asset in the registry, then reports when they're ready.
 *
 * Progress is counted per image (1 of 3 → 2 of 3 → done) rather than per
 * byte. Byte-level progress would mean downloading each file with fetch()
 * just to measure it, which drags in CORS restrictions and a second copy
 * of every request. Counting completions needs neither.
 *
 * The real win isn't the bar though — it's the decode. See below.
 */
export function useAssetLoader() {
  const [loaded, setLoaded] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Flipped by cleanup. Every async callback checks it so we never call
    // setState on an unmounted component — a slow network easily outlives
    // the component, and StrictMode mounts twice in dev.
    let cancelled = false;

    const urls = assetNames.map((name) => assets[name]);

    Promise.all(
      urls.map((url) => {
        // A detached <img> — never added to the DOM, invisible, but it
        // downloads exactly like one that is.
        const img = new Image();

        // Assigning .src is what actually starts the download. It happens
        // here, inside map(), so all images are already in flight before
        // Promise.all is even called.
        img.src = url;

        // decode() resolves once the compressed bytes have been turned
        // into a finished bitmap. Doing that work now, behind the loading
        // screen, is why the image paints instantly later instead of
        // stuttering the frame it first appears in.
        return (
          img
            .decode()
            // decode() rejects on a broken image, and doesn't exist at all
            // on Safari < 15.4. Swallowing it converts a rejection into a
            // normal resolution, so one bad asset can't reject Promise.all
            // and strand the app on the loading screen forever.
            .catch(() => {})
            .then(() => {
              if (cancelled) return;
              // Functional update: React queues these, and several images
              // can finish in the same tick. `n => n + 1` reads the latest
              // queued value, where setLoaded(loaded + 1) would read a
              // stale one and lose increments.
              setLoaded((n) => n + 1);
            })
        );
      })
    ).then(() => {
      if (cancelled) return;
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const total = assetNames.length;
  const progress = total === 0 ? 100 : Math.round((loaded / total) * 100);

  return { ready, progress };
}
