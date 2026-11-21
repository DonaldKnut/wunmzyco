"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Sparkles, StarOff } from "lucide-react";
import { toast } from "sonner";
import { setProductFeatured } from "@/server/actions/products";

export function FeaturedToggleButton({
  productId,
  isFeatured,
}: {
  productId: string;
  isFeatured: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      title={isFeatured ? "Remove from featured" : "Feature on homepage"}
      className={
        isFeatured
          ? "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#6b4f1d] hover:bg-[#f5ead6] disabled:opacity-50"
          : "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#2d4a2d] hover:bg-[#dfe8df] disabled:opacity-50"
      }
      onClick={() => {
        startTransition(async () => {
          const result = await setProductFeatured(productId, !isFeatured);
          if (result.ok) {
            toast.success(
              isFeatured ? "Removed from featured edit" : "Added to featured edit",
            );
            router.refresh();
          } else {
            toast.error(result.error);
          }
        });
      }}
    >
      {isFeatured ? (
        <StarOff className="h-3 w-3" aria-hidden />
      ) : (
        <Sparkles className="h-3 w-3" aria-hidden />
      )}
      {pending ? "…" : isFeatured ? "Unfeature" : "Feature"}
    </button>
  );
}
