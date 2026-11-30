import SimpleProductPage from "./SimpleProductPage";

export default function MeetingsProduct() {
  return (
    <SimpleProductPage
      title="Video Meetings"
      description="Connect with your team through high-quality video and audio meetings."
      features={[
        "HD video and audio quality",
        "Screen sharing and annotations",
        "Up to 6 participants (mesh WebRTC)",
        "No app download required",
        "Secure peer-to-peer connections",
      ]}
    />
  );
}
