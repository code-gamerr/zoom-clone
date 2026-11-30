import SimpleProductPage from "./SimpleProductPage";

export default function WhiteboardProduct() {
  return (
    <SimpleProductPage
      title="Whiteboard"
      description="Collaborate visually with our digital whiteboard feature."
      features={[
        "Real-time collaboration",
        "Drawing and annotation tools",
        "Share ideas visually",
        "Integrated with meetings",
      ]}
    />
  );
}
