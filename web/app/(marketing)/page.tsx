import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { HeroSection } from "./HeroSection";
import { WhoWeAreSection } from "./WhoWeAreSection";
import { VisionMissionSection } from "./VisionMissionSection";
import { WhatWeDoSection } from "./WhatWeDoSection";
import { ProblemSection } from "./ProblemSection";
import { LetsTalkSection } from "./LetsTalkSection";

export const dynamic = "force-dynamic";

export default async function LandingPage() {
  const user = await getCurrentUser();
  if (user) redirect("/roles");

  return (
    <>
      <HeroSection />
      <WhoWeAreSection />
      <VisionMissionSection />
      <WhatWeDoSection />
      <ProblemSection />
      <LetsTalkSection />
    </>
  );
}
