import { Suspense } from "react";
import { connection } from "next/server";
import SurpriseExperience from "@/components/SurpriseExperience";
import { getSurpriseConfig } from "@/lib/surprise-config";

async function LiveSurprise() {
  await connection();
  const config = await getSurpriseConfig();

  return (
    <SurpriseExperience
      title={config.title}
      subtitle={config.subtitle}
      enablePrank={config.enablePrank}
      prankHeadline={config.prankHeadline}
      transferMessage={config.transferMessage}
      transferSeconds={config.transferSeconds}
      requireTapToStart={config.requireTapToStart}
      theme={config.theme}
      flowerDensity={config.flowerDensity}
      enableSound={config.enableSound}
      showReplayButton={config.showReplayButton}
    />
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="h-dvh w-screen bg-black" />}>
      <LiveSurprise />
    </Suspense>
  );
}
