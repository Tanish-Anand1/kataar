import { Composition } from "remotion";
import { KataarDemo } from "./KataarDemo";

export const RemotionRoot = () => {
  return (
    <Composition
      component={KataarDemo}
      durationInFrames={750}
      fps={30}
      height={720}
      id="KataarDemo"
      width={1280}
    />
  );
};
