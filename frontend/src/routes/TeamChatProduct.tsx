import SimpleProductPage from "./SimpleProductPage";

export default function TeamChatProduct() {
  return (
    <SimpleProductPage
      title="Team Chat"
      description="Stay connected with real-time messaging during meetings."
      features={[
        "In-meeting chat",
        "Direct and group messages",
        "File sharing",
        "Chat history",
      ]}
    />
  );
}
