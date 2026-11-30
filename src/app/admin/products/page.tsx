import Link from "next/link";
import type { Prisma, ProductStatus } from "@prisma/client";
import { Search, X } from "lucide-react";
import { requirePermission } from "@/lib/admin/auth";
import { formatProductStatus } from "@/lib/admin/labels";
import { prisma } from "@/lib/db";
import { formatNgn } from "@/lib/currency";
import { hasPermission } from "@/lib/permissions";
import { DeleteProductButton } from "@/components/admin/delete-product-button";
import { ProductFormModal } from "@/components/admin/product-form-modal";
import { ProductStatusButton } from "@/components/admin/product-status-button";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  Input,
  PageHeader,
  Select,
  Td,
  Th,
} from "@/components/admin/ui";

const STATUSES = new Set<ProductStatus>(["PUBLISHED", "DRAFT", "ARCHIVED"]);

function firstParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [user, sp] = await Promise.all([
    requirePermission("products:read"),
    searchParams,
  ]);
  const canWrite = hasPermission(user.role, "products:write");

  const q = firstParam(sp.q).slice(0, 120);
  const statusRaw = firstParam(sp.status).toUpperCase();
  const status = STATUSES.has(statusRaw as ProductStatus)
    ? (statusRaw as ProductStatus)
    : undefined;
  const editId = firstParam(sp.edit) || undefined;

  const where: Prisma.ProductWhereInput = {};
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { sku: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
    ];
  }

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { updatedAt: "desc" },
      take: 200,
      include: {
        categories: { select: { categoryId: true } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  const hasFilters = Boolean(q || status);

  return (
    <>
      <PageHeader
        icon="packages"
        title="Products"
        description="Add, edit, publish, archive, or permanently remove catalogue items."
        actions={canWrite ? <ProductFormModal categories={categories} /> : undefined}
      />

      <form
        method="GET"
        action="/admin/products"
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
            placeholder="Search by cloth name, SKU, or description…"
            className="pl-9"
          />
        </div>
        <Select
          name="status"
          defaultValue={status ?? ""}
          className="w-full sm:w-40"
          aria-label="Filter by status"
        >
          <option value="">All statuses</option>
          <option value="PUBLISHED">Published</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </Select>
        <Button type="submit">Search</Button>
        {hasFilters ? (
          <Link
            href="/admin/products"
            className="inline-flex h-9 items-center gap-1 rounded-md px-3 text-xs font-medium text-[#6f2424] hover:bg-[#fdf6f6]"
          >
            <X className="h-3.5 w-3.5" aria-hidden />
            Clear
          </Link>
        ) : null}
      </form>

      {products.length === 0 ? (
        <EmptyState
          icon="packages"
          title={hasFilters ? "No matching products" : "No products yet"}
          description={
            hasFilters
              ? `Nothing matched “${q || status}”. Try another name or SKU, or clear the search.`
              : "Create your first product to start selling. Publish it (and optionally feature it) to show on the homepage."
          }
        />
      ) : (
        <DataTable>
          <thead>
            <tr>
              <Th>Name</Th>
              <Th>SKU</Th>
              <Th>Status</Th>
              <Th>Price</Th>
              <Th>Stock</Th>
              <Th>Actions</Th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <Td className="font-medium">
                  {p.name}
                  {p.isFeatured ? (
                    <span className="ml-2 text-[10px] font-medium uppercase tracking-wide text-[#6b4f1d]">
                      Featured
                    </span>
                  ) : null}
                </Td>
                <Td className="text-[#5c5a54]">{p.sku}</Td>
                <Td>
                  <Badge
                    tone={
                      p.status === "PUBLISHED"
                        ? "success"
                        : p.status === "ARCHIVED"
                          ? "warning"
                          : "neutral"
                    }
                  >
                    {formatProductStatus(p.status)}
                  </Badge>
                </Td>
                <Td className="tabular-nums">{formatNgn(p.salePriceKobo ?? p.priceKobo)}</Td>
                <Td className="tabular-nums">{p.stock}</Td>
                <Td>
                  <div className="flex flex-wrap items-center gap-1">
                    {canWrite ? (
                      <>
                        <ProductFormModal
                          mode="edit"
                          categories={categories}
                          product={p}
                          defaultOpen={editId === p.id}
                        />
                        {p.status !== "PUBLISHED" ? (
                          <ProductStatusButton productId={p.id} status="PUBLISHED" />
                        ) : null}
                        {p.status !== "ARCHIVED" ? (
                          <ProductStatusButton productId={p.id} status="ARCHIVED" />
                        ) : null}
                        <DeleteProductButton productId={p.id} productName={p.name} />
                      </>
                    ) : (
                      <Link
                        href={`/products/${p.slug}`}
                        className="text-xs text-[#5c5a54] underline-offset-2 hover:underline"
                      >
                        View
                      </Link>
                    )}
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </DataTable>
      )}
    </>
  );
}
