import { categoryMeta } from "@/lib/presets";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Monogram({
  name,
  category,
  size = "md",
}: {
  name: string;
  category: Category;
  size?: "md" | "lg";
}) {
  const letter = name.trim().charAt(0).toUpperCase() || "?";
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-2xl font-extrabold text-white",
        size === "lg" ? "size-14 text-xl" : "size-11 text-lg",
      )}
      style={{ backgroundColor: categoryMeta(category).swatch }}
    >
      {letter}
    </span>
  );
}
