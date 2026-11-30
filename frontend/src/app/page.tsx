import Link from "next/link";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "VideoMeet - Secure Video Conferencing",
};

export default function Page() {
  return (
    <div className="flex min-h-full flex-col bg-gradient-to-br from-blue-50 to-indigo-100">
      <header className="flex h-16 items-center justify-between px-6 md:px-10 bg-white/80 backdrop-blur-sm shadow-sm">
        <Link href="/" className="inline-flex items-center gap-2" aria-label="VideoMeet home">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600">
            <span className="text-2xl font-bold text-white">V</span>
          </div>
          <span className="text-xl font-semibold text-gray-900">VideoMeet</span>
        </Link>
        <nav className="flex items-center gap-6 text-sm">
          <Link href="/products" className="text-gray-700 hover:text-blue-600 transition">
            Products
          </Link>
          <Link href="/join" className="text-gray-700 hover:text-blue-600 transition">
            Join Meeting
          </Link>
          <Link href="/host" className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700 transition">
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
          Join meetings instantly from your browser with no downloads required.
        </p>

        <div className="flex flex-col gap-4 sm:flex-row">
          <Link
            href="/host"
            className="rounded-xl bg-blue-600 px-8 py-4 text-lg font-semibold text-white hover:bg-blue-700 transition shadow-lg"
          >
            Start a Meeting
          </Link>
          <Link
            href="/join"
            className="rounded-xl border-2 border-blue-600 bg-white px-8 py-4 text-lg font-semibold text-blue-600 hover:bg-blue-50 transition"
          >
            Join a Meeting
          </Link>
        </div>

        <div className="mt-24 grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-3">
          <div className="rounded-xl bg-white p-6 shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">HD Video & Audio</h3>
            <p className="text-gray-600">Crystal clear video and audio quality for professional meetings.</p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">Secure & Private</h3>
            <p className="text-gray-600">End-to-end encrypted connections keep your conversations private.</p>
          </div>

          <div className="rounded-xl bg-white p-6 shadow-md">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100">
              <svg className="h-6 w-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <h3 className="mb-2 text-lg font-semibold text-gray-900">Works Everywhere</h3>
            <p className="text-gray-600">Join from any browser, no app download required.</p>
          </div>
        </div>
      </main>

      <footer className="border-t border-gray-200 bg-white/80 px-6 py-8 text-center text-sm text-gray-600">
        <p>© {new Date().getFullYear()} VideoMeet. Open source video conferencing.</p>
        <p className="mt-2">
          <Link href="/portal" className="hover:text-blue-600">Dashboard</Link>
          {" · "}
          <Link href="/me/booking-pages" className="hover:text-blue-600">Booking Pages</Link>
        </p>
      </footer>
    </div>
  );
}
