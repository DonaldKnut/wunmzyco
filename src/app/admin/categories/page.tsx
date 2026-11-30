import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { Search, X } from "lucide-react";
import { requirePermission } from "@/lib/admin/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import { repairCategorySlugs } from "@/server/actions/catalog";
import { CategoryActiveToggle } from "@/components/admin/category-active-toggle";
import { CategoryFormModal } from "@/components/admin/category-form-modal";
import { DeleteCategoryButton } from "@/components/admin/delete-category-button";
import {
  Button,
  DataTable,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Td,
  Th,
} from "@/components/admin/ui";

function firstParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, sp] = await Promise.all([
    requirePermission("products:read"),
    searchParams,
  ]);
  const canWrite = hasPermission(user.role, "products:write");

  // Repair empty slugs that blocked further category creates (unique "" collision).
  if (canWrite) {
    await repairCategorySlugs();
  }

  const q = firstParam(sp.q).slice(0, 120);
  const visibility = firstParam(sp.visibility);
  const editId = firstParam(sp.edit) || undefined;

  const where: Prisma.CategoryWhereInput = {};
  if (visibility === "active") where.isActive = true;
  if (visibility === "hidden") where.isActive = false;
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { slug: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const [categories, products] = await Promise.all([
    prisma.category.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      include: {
        _count: { select: { products: true } },
        products: { select: { productId: true } },
      },
    }),
    prisma.product.findMany({
      orderBy: { name: "asc" },
      take: 500,
      select: { id: true, name: true, sku: true, status: true, stock: true },
    }),
  ]);

  const hasFilters = Boolean(q || visibility === "active" || visibility === "hidden");

  return (
    <>
      <PageHeader
        icon="tags"
        title="Categories"
        description="Create categories, keep them visible on the shop, and assign products from here."
        actions={
          canWrite ? <CategoryFormModal products={products} mode="create" /> : undefined
        }
      />

      <form
        method="GET"
        action="/admin/categories"
        className="mb-5 flex flex-wrap items-center gap-2 rounded-xl border border-[#e8e2d7] bg-white p-3 shadow-xs"
      >
        <div className="relative min-w-[200px] flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a776f]"
            aria-hidden
          />
          <Input
            name="q"
            defaultValue={q}
            placeholder="Search categories by name, slug, or description…"
            className="pl-9"
          />
        </div>
        <Select
          name="visibility"
          defaultValue={visibility}
          className="w-full sm:w-40"
          aria-label="Filter by visibility"
        >
          <option value="">All visibility</option>
          <option value="active">Active</option>
          <option value="hidden">Hidden</option>
        </Select>
        <Button type="submit">Search</Button>
        {hasFilters ? (
          <Link
            href="/admin/categories"
            className="inline-flex h-9 items-center gap-1 rounded-md px-3 text-xs font-medium text-[#6f2424] hover:bg-[#fdf6f6]"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Clear
          </Link>
        ) : null}
      </form>

      {categories.length === 0 ? (
        <EmptyState
          title={hasFilters ? "No matching categories" : "No categories yet"}
          description={
            hasFilters
              ? `Nothing matched “${q || visibility}”. Try another term or clear the search.`
              : "Add your first category, then assign products to it."
          }
          icon="tags"
        />
      ) : (
        <DataTable>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>Slug</Th>
              <Th>Products</Th>
              <Th>Order</Th>
              <Th>Status</Th>
              {canWrite ? <Th>Actions</Th> : null}
            </tr>
          </thead>
          <tbody>
            {categories.map((c) => (
              <tr key={c.id}>
                <Td className="font-medium">
                  <div className="flex flex-col gap-0.5">
                    <span>{c.name}</span>
                    {c.description ? (
                      <span className="line-clamp-1 text-[11px] font-normal text-[#7a776f]">
                        {c.description}
                      </span>
                    ) : null}
                  </div>
                </Td>
                <Td className="text-[#5c5a54]">
                  {c.slug ? (
                    <Link
                      href={`/categories/${c.slug}`}
                      className="underline-offset-2 hover:underline"
                      target="_blank"
                    >
                      /{c.slug}
                    </Link>
                  ) : (
                    <span className="text-[#b38e5d]">needs slug</span>
                  )}
                </Td>
                <Td>
                  <span className="inline-flex min-w-[2rem] justify-center rounded-full bg-[#eee9e0] px-2.5 py-0.5 text-xs font-semibold text-[#3d3b36]">
                    {c._count.products}
                  </span>
                </Td>
                <Td>{c.sortOrder}</Td>
                <Td>
                  {canWrite ? (
                    <CategoryActiveToggle categoryId={c.id} isActive={c.isActive} />
                  ) : (
                    <span className="text-xs text-[#5c5a54]">
                      {c.isActive ? "Active" : "Hidden"}
                    </span>
                  )}
                </Td>
                {canWrite ? (
                  <Td>
                    <div className="flex flex-wrap items-center gap-1">
                      <CategoryFormModal
                        mode="edit"
                        category={c}
                        products={products}
                        selectedProductIds={c.products.map((p) => p.productId)}
                        defaultOpen={editId === c.id}
                      />
                      <DeleteCategoryButton categoryId={c.id} categoryName={c.name} />
                    </div>
                  </Td>
                ) : null}
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </>
  );
}
