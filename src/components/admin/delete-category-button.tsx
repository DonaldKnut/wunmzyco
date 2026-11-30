"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { deleteCategory } from "@/server/actions/catalog";

export function DeleteCategoryButton({
  categoryId,
  categoryName,
  redirectTo,
  className,
}: {
  categoryId: string;
  categoryName: string;
  redirectTo?: string;
  className?: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  return (
    <button
      type="button"
      disabled={pending}
      title="Delete category"
      className={
        className ??
        "inline-flex h-7 items-center gap-1 rounded-md px-2 text-xs font-medium text-[#6f2424] hover:bg-[#f3e0e0] disabled:opacity-50"
      }
      onClick={() => {
        const ok = window.confirm(
          `Delete category “${categoryName}”? Products in this category will NOT be deleted.`,
        );
        if (!ok) return;
        startTransition(async () => {
          const result = await deleteCategory(categoryId);
          if (result.ok) {
            toast.success("Category deleted");
            if (redirectTo) router.push(redirectTo);
            else router.refresh();
          } else {
            toast.error(result.error);
          }
        });
      }}
    >
      <Trash2 className="h-3 w-3" aria-hidden />
      {pending ? "Deleting…" : "Delete"}
    </button>
  );
}
