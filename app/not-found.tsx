import Link from "next/link";

export default function NotFound() {
  return (
    <div className="px-4 pt-10">
      <h1 className="text-2xl font-extrabold tracking-tight">That page is not here</h1>
      <p className="mt-2 text-base text-muted-foreground">Head back to your list.</p>
      <Link href="/" className="btn-brand mt-6 inline-flex h-12 items-center rounded-2xl px-5 text-base">
        Go home
      </Link>
    </div>
  );
}
