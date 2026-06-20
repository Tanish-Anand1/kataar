import {
  AbsoluteFill,
  Audio,
  Img,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";

const scenes = [
  {
    end: 120,
    image: "images/real/exterior.jpg",
    kicker: "Kataar",
    title: "Indian bureaucracy as a live world",
  },
  {
    end: 230,
    image: "images/real/queue.jpg",
    kicker: "The queue",
    title: "Waiting is part of the system",
  },
  {
    end: 350,
    image: "images/real/clerk-neutral.jpg",
    kicker: "Wrong answer",
    title: "I only have Aadhaar",
  },
  {
    end: 470,
    image: "images/real/clerk-rejected.jpg",
    kicker: "Rejected",
    result: "✗ Bring your Ration Card",
    tone: "red",
    title: "The file comes back",
  },
  {
    end: 590,
    image: "images/real/clerk-neutral.jpg",
    kicker: "Correct documents",
    title: "I have Aadhaar and Ration Card",
  },
  {
    end: 750,
    image: "images/real/clerk-approved.jpg",
    kicker: "Approved",
    result: "✓ Application Approved!",
    tone: "green",
    title: "The clerk stamps the paper",
  },
] as const;

export const KataarDemo = () => {
  const frame = useCurrentFrame();
  const scene =
    scenes.find((item, index) => {
      const start = index === 0 ? 0 : scenes[index - 1].end;
      return frame >= start && frame < item.end;
    }) ?? scenes[scenes.length - 1];
  const sceneIndex = scenes.indexOf(scene);
  const sceneStart = sceneIndex === 0 ? 0 : scenes[sceneIndex - 1].end;
  const localFrame = frame - sceneStart;
  const imageScale = interpolate(localFrame, [0, scene.end - sceneStart], [1.04, 1.1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const contentOpacity = interpolate(localFrame, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const contentY = interpolate(localFrame, [0, 18], [24, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#050403", fontFamily: "Arial, sans-serif" }}>
      <Audio src={staticFile("audio/kataar-voiceover.mp3")} />
      <AbsoluteFill>
        <Img
          src={staticFile(scene.image)}
          style={{
            filter: "contrast(1.05) saturate(0.9)",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${imageScale})`,
            width: "100%",
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            "linear-gradient(90deg, rgba(0,0,0,0.78) 0%, rgba(0,0,0,0.36) 48%, rgba(0,0,0,0.12) 100%)",
        }}
      />
      <div
        style={{
          bottom: 76,
          color: "white",
          left: 64,
          opacity: contentOpacity,
          position: "absolute",
          transform: `translateY(${contentY}px)`,
          width: 650,
        }}
      >
        <div
          style={{
            fontSize: 24,
            fontWeight: 700,
            letterSpacing: 5,
            marginBottom: 18,
            opacity: 0.82,
            textTransform: "uppercase",
          }}
        >
          {scene.kicker}
        </div>
        <div
          style={{
            fontSize: 66,
            fontWeight: 800,
            letterSpacing: 0,
            lineHeight: 1,
            textShadow: "0 8px 36px rgba(0,0,0,0.55)",
          }}
        >
          {scene.title}
        </div>
      </div>
      {"result" in scene && scene.result ? (
        <div
          style={{
            background: "rgba(0,0,0,0.82)",
            borderRadius: 999,
            bottom: 88,
            color: scene.tone === "green" ? "#38c172" : "#ff3b30",
            fontSize: 38,
            fontWeight: 800,
            left: "50%",
            padding: "16px 42px",
            position: "absolute",
            transform: "translateX(-50%)",
            whiteSpace: "nowrap",
          }}
        >
          {scene.result}
        </div>
      ) : null}
      <div
        style={{
          color: "rgba(255,255,255,0.82)",
          fontSize: 24,
          fontWeight: 700,
          left: 64,
          position: "absolute",
          top: 48,
        }}
      >
        Kataar
      </div>
    </AbsoluteFill>
  );
};
