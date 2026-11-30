import Link from "next/link";

export default function ProductsPage() {
  const products = [
    { title: "Video Meetings", href: "/products/meetings", description: "Connect with HD video and audio" },
    { title: "Team Chat", href: "/products/team-chat", description: "Real-time messaging for your team" },
    { title: "Whiteboard", href: "/products/whiteboard", description: "Collaborative digital whiteboard" },
    { title: "Scheduler", href: "/products/scheduler", description: "Schedule meetings easily" },
  ];

  return (
    <div className="min-h-full bg-gray-50 px-6 py-16">
      <div className="mx-auto max-w-6xl">
        <h1 className="mb-4 text-4xl font-bold text-gray-900">Our Products</h1>
        <p className="mb-12 text-xl text-gray-600">
          Everything you need for effective remote collaboration
        </p>

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {products.map((product) => (
            <Link
              key={product.href}
              href={product.href}
              className="group rounded-lg border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-500 hover:shadow-md"
            >
              <h2 className="mb-2 text-xl font-semibold text-gray-900 group-hover:text-blue-600">
                {product.title}
              </h2>
              <p className="text-gray-600">{product.description}</p>
            </Link>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            href="/host"
            className="inline-block rounded-lg bg-blue-600 px-8 py-3 text-white hover:bg-blue-700"
          >
            Start a Meeting
          </Link>
        </div>
      </div>
    </div>
  );
}
