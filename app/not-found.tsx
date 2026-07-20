import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-[#0b0c0e] text-zinc-100 flex flex-col items-center justify-center p-6 text-center">
      <div className="skeuo-bevel-card max-w-md w-full p-8 space-y-4">
        <h1 className="text-4xl font-bold text-cyan-400 font-mono">404</h1>
        <h2 className="text-lg font-semibold text-white">Page Not Found</h2>
        <p className="text-xs text-zinc-400 font-mono">
          The requested page could not be located on VoyageAI.
        </p>
        <Link
          href="/"
          className="inline-block skeuo-active-pill px-4 py-2 text-xs font-semibold text-black hover:bg-zinc-200 transition"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}
