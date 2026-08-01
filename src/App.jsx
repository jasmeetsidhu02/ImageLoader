import { Image, ASSET, useAssetLoader } from "./image-loader";

function Loader({ progress }) {
  return (
    <div
      style={{
        padding: 40,
        maxWidth: 400,
        margin: "80px auto",
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <p>Loading… {progress}%</p>
      <div
        style={{
          height: 6,
          background: "#eee",
          borderRadius: 3,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            width: `${progress}%`,
            height: "100%",
            background: "#3b82f6",
            transition: "width 150ms ease",
          }}
        />
      </div>
    </div>
  );
}

export default function App() {
  const { ready, progress } = useAssetLoader();

  if (!ready) return <Loader progress={progress} />;

  return (
    <div
      style={{
        maxWidth: 700,
        margin: "0 auto",
        padding: 24,
        fontFamily: "system-ui, sans-serif",
      }}
    >
      <h1>image demo</h1>
      {/* <Image name={ASSET.hero} alt="Hero" width={343} height={361} priority /> */}
      <Image name={ASSET.central} alt="Central" width={1519} height={1637} />
      {/* <Image name={ASSET.react} alt="React logo" width={200} height={200} /> */}
    </div>
  );
}
