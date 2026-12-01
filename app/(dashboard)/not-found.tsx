import Link from "next/link";
import { buttonClass } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto mt-16 max-w-md text-center">
      <p className="font-display text-5xl text-gold">404</p>
      <p className="mt-2 text-muted">That page or record doesn&apos;t exist.</p>
      <Link href="/" className={buttonClass("outline", "md", "mt-4")}>
        Back to dashboard
      </Link>
    </div>
  );
}
