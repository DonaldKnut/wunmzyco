import Link from "next/link";
import { ArrowRight, Layers, Pencil } from "lucide-react";
import { getActiveCategories } from "@/lib/store/products";
import { getSessionUser } from "@/lib/auth/session";
import { hasPermission } from "@/lib/permissions";
import { DeleteCategoryButton } from "@/components/admin/delete-category-button";
import { EmptyState } from "@/components/storefront/empty-state";

export const metadata = { title: "Categories Directory" };

export default async function CategoriesIndexPage() {
  const [categories, sessionUser] = await Promise.all([
    getActiveCategories(),
    getSessionUser(),
  ]);
  const canManage = Boolean(
    sessionUser && hasPermission(sessionUser.role, "products:write"),
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="mb-12 text-center">
        <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#d4af37]/40 bg-card px-4 py-1 text-xs font-semibold uppercase tracking-[0.2em] text-[#b38e5d] shadow-xs">
          <Layers className="h-3.5 w-3.5 text-[#d4af37]" /> The Directory
        </div>
        <h1 className="font-display text-5xl font-medium tracking-tight text-foreground sm:text-6xl">
          Browse by Category
        </h1>
        <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground leading-relaxed sm:text-base">
          Explore our tailored selections curated for your exact style vision across every occasion.
        </p>
        {canManage ? (
          <div className="mt-5 flex justify-center">
            <Link
              href="/admin/categories"
              className="inline-flex h-8 items-center gap-1.5 rounded-full border border-[#d8d3c8] bg-[#faf8f5] px-4 text-xs font-medium text-[#1a1a18] hover:bg-[#f0ebe3]"
            >
              <Pencil className="h-3 w-3" aria-hidden />
              Manage categories in dashboard
            </Link>
          </div>
        ) : null}
      </div>

      {categories.length === 0 ? (
        <EmptyState
          title="No categories published yet"
          description="Categories will appear here once created in the admin dashboard."
          actionHref="/shop"
          actionLabel="Explore all pieces"
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat, idx) => (
            <div
              key={cat.id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-border/80 bg-card p-8 shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-[#d4af37]/70 hover:shadow-xl"
            >
              <Link href={`/categories/${cat.slug}`} className="flex flex-1 flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span className="font-mono text-xs font-semibold text-[#b38e5d]">
                      {idx < 9 ? `0${idx + 1}` : idx + 1}
                    </span>
                    <span className="rounded-full bg-secondary px-3 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      {cat._count.products}{" "}
                      {cat._count.products === 1 ? "piece" : "pieces"}
                    </span>
                  </div>
                  <h3 className="mt-5 font-display text-3xl font-medium tracking-tight text-foreground transition-colors group-hover:text-accent">
                    {cat.name}
                  </h3>
                  {cat.description ? (
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground line-clamp-3">
                      {cat.description}
                    </p>
                  ) : (
                    <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                      Discover exclusive pieces handpicked for this curation.
                    </p>
                  )}
                </div>

                <div className="pt-8">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-foreground transition-colors group-hover:text-[#b38e5d]">
                    Explore Category
                    <ArrowRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                  </span>
                </div>
              </Link>

              {canManage ? (
                <div className="mt-5 flex items-center gap-1.5 border-t border-border/60 pt-4">
                  <Link
                    href={`/admin/categories?edit=${cat.id}`}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-md border border-[#d8d3c8] bg-[#faf8f5] px-2 text-[11px] font-medium text-[#1a1a18] hover:bg-[#f0ebe3]"
                  >
                    <Pencil className="h-3 w-3" aria-hidden />
                    Edit
                  </Link>
                  <DeleteCategoryButton
                    categoryId={cat.id}
                    categoryName={cat.name}
                    className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-md border border-[#e4c9c9] bg-[#fdf6f6] px-2 text-[11px] font-medium text-[#6f2424] hover:bg-[#f8eaea] disabled:opacity-50"
                  />
                </div>
              ) : null}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
