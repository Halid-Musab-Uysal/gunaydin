import SurpriseExperience from "@/components/SurpriseExperience";

const SURPRISE_TITLE = "Günaydın günümün güneşi ☀️";
const SURPRISE_SUBTITLE = "Korktun mu? Sadece kalbini çaldım :)";

export default function Home() {
  return (
    <SurpriseExperience
      title={SURPRISE_TITLE}
      subtitle={SURPRISE_SUBTITLE}
    />
  );
}
