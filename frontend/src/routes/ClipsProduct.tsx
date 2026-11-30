import SimpleProductPage from "./SimpleProductPage";

export default function ClipsProduct() {
  return (
    <SimpleProductPage
      title="Clips & Recording"
      description="Record and share your meetings easily."
      features={[
        "Meeting recording",
        "Easy sharing",
        "Cloud storage",
        "Playback controls",
      ]}
    />
  );
}
