import Link from "next/link";

export default function ContactSales() {
  return (
    <div className="min-h-full bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="flex h-16 items-center justify-between px-6 md:px-10 bg-white/80 backdrop-blur-sm shadow-sm">
        <Link href="/" className="inline-flex items-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600">
            <span className="text-2xl font-bold text-white">V</span>
          </div>
          <span className="text-xl font-semibold text-gray-900">VideoMeet</span>
        </Link>
      </header>

      <main className="px-6 py-16">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="mb-6 text-4xl font-bold text-gray-900">Contact Us</h1>
          <p className="mb-8 text-xl text-gray-700">
            This is an open-source demo project for educational purposes.
          </p>
          <Link
            href="/"
            className="inline-block rounded-lg bg-blue-600 px-8 py-3 text-white hover:bg-blue-700"
          >
            Back to Home
          </Link>
        </div>
      </main>
    </div>
  );
}
