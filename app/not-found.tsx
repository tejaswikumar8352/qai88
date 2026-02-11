import Link from "next/link";

export default function NotFoundPage() {
  return (
    <div className="space-y-3 rounded-xl border border-slate-300 bg-white/90 p-6">
      <h1 className="text-2xl font-semibold">Page not found</h1>
      <p className="text-sm text-slate-700">The route does not exist or the referenced model/hardware slug is missing.</p>
      <Link href="/" className="text-sm font-medium text-teal-800 hover:underline">
        Back to homepage
      </Link>
    </div>
  );
}
