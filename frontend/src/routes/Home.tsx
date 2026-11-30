import Link from "next/link";

export default function Home() {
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
          <Link href="/join" className="text-gray-700 hover:text-blue-600">
            Join Meeting
          </Link>
          <Link href="/host" className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
            Host Meeting
          </Link>
        </nav>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <h1 className="mb-6 max-w-4xl text-5xl font-bold leading-tight text-gray-900 md:text-6xl">
          Connect, Collaborate, Communicate
        </h1>
        <p className="mb-12 max-w-2xl text-xl text-gray-700">
          Secure, reliable video conferencing for teams of all sizes.
        </p>

        <div className="flex flex-col gap-4 sm:flex-row">
          <Link
            href="/host"
            className="rounded-xl bg-blue-600 px-8 py-4 text-lg font-semibold text-white hover:bg-blue-700"
          >
            Start a Meeting
          </Link>
          <Link
            href="/join"
            className="rounded-xl border-2 border-blue-600 bg-white px-8 py-4 text-lg font-semibold text-blue-600 hover:bg-blue-50"
          >
            Join a Meeting
          </Link>
        </div>
      </main>
    </div>
  );
}
