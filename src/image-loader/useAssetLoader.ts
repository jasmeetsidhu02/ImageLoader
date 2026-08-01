import { useEffect, useState } from "react";
import { assets, assetNames } from "./registry";

/**
 * Download one asset, reporting real progress, then decode it.
 *
 * Two distinct phases matter here:
 *  - DOWNLOAD: bytes over the network. Reading the response as a stream
 *    (instead of awaiting res.blob()) is what lets us count bytes as they
 *    land and report a REAL percentage rather than a fake animated bar.
 *  - DECODE: compressed bytes (PNG/JPEG) are not pixels. Turning them into
 *    a bitmap is CPU work the browser normally does lazily, right before
 *    paint — which is why images can stutter the moment they appear.
 *    Doing it up front on a detached image means the later <img> paints instantly.
 */
async function loadAsset(url: string, onProgress: (fraction: number) => void) {
  try {
    const res = await fetch(url);
    const total = Number(res.headers.get("content-length")) || 0;
    // No Content-Length (chunked responses) means no denominator, so we
    // can't report partial progress — skip straight to the decode step.
    if (res.ok && res.body && total) {
      const reader = res.body.getReader();
      let received = 0;
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        received += value.length;
        onProgress(Math.min(received / total, 1));
      }
    }
  } catch {
    // fetch() enforces CORS, so a remote host that doesn't send
    // Access-Control-Allow-Origin lands here. Not fatal: the <img> load
    // below has no such restriction, we just lose the smooth progress bar.
  }

  // Bytes are already in the HTTP cache from the fetch above, so this is
  // cheap — it exists to force the decode, not to re-download.
  const img = new Image();
  img.src = url;
  try {
    await img.decode();
  } catch {
    // decode() is missing on older Safari, and rejects on a broken image.
    // Either way, never let one bad asset block the whole app.
  }
  onProgress(1);
}

/**
 * Preloads every asset in the registry. Use it to gate a splash screen:
 * show a loader while `ready` is false, driving the bar off `progress`.
 */
export function useAssetLoader() {
  const [progress, setProgress] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Guards against setting state after unmount (React 18 StrictMode
    // mounts twice in dev, and a slow network can outlive the component).
    let cancelled = false;

    // Each asset's own 0..1 fraction; the bar shows their average, so one
    // big image can't make the bar jump backwards when a small one finishes.
    const fractions = new Array(assetNames.length).fill(0);

    const urls = assetNames.map((name) => assets[name]);

    Promise.all(
      urls.map((url, i) =>
        loadAsset(url, (fraction) => {
          fractions[i] = fraction;
          if (cancelled) return;
          const sum = fractions.reduce((a, b) => a + b, 0);
          setProgress(Math.round((sum / fractions.length) * 100));
        })
      )
    ).then(() => {
      if (cancelled) return;
      setProgress(100);
      setReady(true);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  return { ready, progress };
}
