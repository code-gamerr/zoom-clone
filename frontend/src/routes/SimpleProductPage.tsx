import Link from "next/link";

interface SimpleProductPageProps {
  title: string;
  description: string;
  features?: string[];
}

export default function SimpleProductPage({ title, description, features = [] }: SimpleProductPageProps) {
  return (
    <div className="min-h-full bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="flex h-16 items-center justify-between px-6 md:px-10 bg-white/80 backdrop-blur-sm shadow-sm">
        <Link href="/" className="inline-flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600">
            <span className="text-2xl font-bold text-white">V</span>
          </div>
          <span className="text-xl font-semibold text-gray-900">VideoMeet</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/products" className="text-gray-700 hover:text-blue-600">
            Products
          </Link>
          <Link href="/host" className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
            Start Meeting
          </Link>
        </nav>
      </header>

      <main className="px-6 py-16">
        <div className="mx-auto max-w-4xl">
          <h1 className="mb-6 text-5xl font-bold text-gray-900">{title}</h1>
          <p className="mb-12 text-xl text-gray-700">{description}</p>

          {features.length > 0 && (
            <div className="mb-12">
              <h2 className="mb-6 text-2xl font-semibold text-gray-900">Key Features</h2>
              <ul className="space-y-3">
                {features.map((feature, i) => (
                  <li key={i} className="flex items-start gap-3">
                    <svg className="mt-1 h-5 w-5 flex-shrink-0 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    </svg>
                    <span className="text-gray-700">{feature}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="rounded-xl bg-white p-8 shadow-lg">
            <h2 className="mb-4 text-2xl font-semibold text-gray-900">Ready to get started?</h2>
            <p className="mb-6 text-gray-700">
              Start a meeting now or explore our other products.
            </p>
            <div className="flex gap-4">
              <Link
                href="/host"
                className="rounded-lg bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-700"
              >
                Start Meeting
              </Link>
              <Link
                href="/products"
                className="rounded-lg border-2 border-blue-600 px-6 py-3 font-semibold text-blue-600 hover:bg-blue-50"
              >
                View All Products
              </Link>
            </div>
          </div>
        </div>
      </main>

      <footer className="mt-16 border-t border-gray-200 bg-white/80 px-6 py-8 text-center text-sm text-gray-600">
        <p>© {new Date().getFullYear()} VideoMeet. Open source video conferencing.</p>
      </footer>
    </div>
  );
}
