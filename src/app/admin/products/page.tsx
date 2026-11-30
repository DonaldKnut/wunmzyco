import Link from "next/link";
import type { Prisma, ProductStatus } from "@prisma/client";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { requirePermission } from "@/lib/admin/auth";
import { formatProductStatus } from "@/lib/admin/labels";
import { prisma } from "@/lib/db";
import { formatNgn, nairaToKobo } from "@/lib/currency";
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

type AdminProductSort =
  | "updated"
  | "name"
  | "price-asc"
  | "price-desc"
  | "stock-asc"
  | "stock-desc";

function firstParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

function parseNaira(raw: string): number | undefined {
  if (!raw) return undefined;
  const n = Number(raw.replace(/[₦,\s]/g, ""));
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function orderByForSort(sort: AdminProductSort): Prisma.ProductOrderByWithRelationInput[] {
  switch (sort) {
    case "name":
      return [{ name: "asc" }];
    case "price-asc":
      return [{ priceKobo: "asc" }];
    case "price-desc":
      return [{ priceKobo: "desc" }];
    case "stock-asc":
      return [{ stock: "asc" }, { name: "asc" }];
    case "stock-desc":
      return [{ stock: "desc" }, { name: "asc" }];
    default:
      return [{ updatedAt: "desc" }];
  }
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
  const categoryId = firstParam(sp.category) || undefined;
  const featured = firstParam(sp.featured); // "yes" | "no" | ""
  const stockFilter = firstParam(sp.stock); // "in" | "low" | "out" | ""
  const minPriceRaw = firstParam(sp.minPrice);
  const maxPriceRaw = firstParam(sp.maxPrice);
  const minPrice = parseNaira(minPriceRaw);
  const maxPrice = parseNaira(maxPriceRaw);
  const sortRaw = firstParam(sp.sort) as AdminProductSort;
  const sort: AdminProductSort = (
    ["updated", "name", "price-asc", "price-desc", "stock-asc", "stock-desc"] as const
  ).includes(sortRaw)
    ? sortRaw
    : "updated";
  const editId = firstParam(sp.edit) || undefined;

  const andClauses: Prisma.ProductWhereInput[] = [];

  if (status) andClauses.push({ status });
  if (categoryId) {
    andClauses.push({ categories: { some: { categoryId } } });
  }
  if (featured === "yes") andClauses.push({ isFeatured: true });
  if (featured === "no") andClauses.push({ isFeatured: false });

  if (stockFilter === "in") andClauses.push({ stock: { gt: 0 } });
  if (stockFilter === "low") andClauses.push({ stock: { gt: 0, lte: 2 } });
  if (stockFilter === "out") andClauses.push({ stock: { lte: 0 } });

  if (minPrice != null) {
    const kobo = nairaToKobo(minPrice);
    andClauses.push({
      OR: [
        { salePriceKobo: { gte: kobo } },
        { salePriceKobo: null, priceKobo: { gte: kobo } },
      ],
    });
  }
  if (maxPrice != null) {
    const kobo = nairaToKobo(maxPrice);
    andClauses.push({
      OR: [
        { salePriceKobo: { lte: kobo } },
        { salePriceKobo: null, priceKobo: { lte: kobo } },
      ],
    });
  }

  // Multi-word smart search across name, SKU, description, material, category, size & colour
  const words = q
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean)
    .slice(0, 6);

  for (const word of words) {
    andClauses.push({
      OR: [
        { name: { contains: word, mode: "insensitive" } },
        { sku: { contains: word, mode: "insensitive" } },
        { description: { contains: word, mode: "insensitive" } },
        { material: { contains: word, mode: "insensitive" } },
        { sizes: { has: word } },
        { colours: { has: word } },
        {
          categories: {
            some: { category: { name: { contains: word, mode: "insensitive" } } },
          },
        },
      ],
    });
  }

  const where: Prisma.ProductWhereInput = andClauses.length ? { AND: andClauses } : {};

  const [products, totalMatching, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: orderByForSort(sort),
      take: 200,
      include: {
        categories: { select: { categoryId: true } },
        images: { orderBy: { sortOrder: "asc" } },
      },
    }),
    prisma.product.count({ where }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    }),
  ]);

  const advancedCount = [
    categoryId,
    featured === "yes" || featured === "no" ? featured : "",
    stockFilter,
    minPrice != null ? "min" : "",
    maxPrice != null ? "max" : "",
    sort !== "updated" ? sort : "",
  ].filter(Boolean).length;

  const hasFilters = Boolean(q || status || advancedCount > 0);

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
        className="mb-5 space-y-3 rounded-xl border border-[#e8e2d7] bg-white p-3 shadow-xs"
      >
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[220px] flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#7a776f]"
              aria-hidden
            />
            <Input
              name="q"
              defaultValue={q}
              placeholder="Search name, SKU, category, material, size, or colour…"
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
        </div>

        <details open={advancedCount > 0} className="group border-t border-[#eee9e0] pt-2.5">
          <summary className="flex cursor-pointer list-none items-center justify-between text-xs font-medium text-[#5c5a54] hover:text-[#1a1a18]">
            <span className="inline-flex items-center gap-1.5">
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden />
              Advanced filters
              {advancedCount > 0 ? (
                <span className="rounded-full bg-[#1a1a18] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {advancedCount}
                </span>
              ) : null}
            </span>
            <span className="text-[11px] text-[#7a776f]">
              {totalMatching} {totalMatching === 1 ? "item" : "items"}
              {totalMatching > products.length ? ` (showing ${products.length})` : ""}
            </span>
          </summary>

          <div className="mt-3 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-6">
            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5c5a54]">Category</span>
              <Select name="category" defaultValue={categoryId ?? ""}>
                <option value="">All categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5c5a54]">Stock</span>
              <Select name="stock" defaultValue={stockFilter}>
                <option value="">Any stock</option>
                <option value="in">In stock (&gt; 0)</option>
                <option value="low">Low stock (1–2)</option>
                <option value="out">Out of stock (0)</option>
              </Select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5c5a54]">Featured</span>
              <Select name="featured" defaultValue={featured}>
                <option value="">All</option>
                <option value="yes">Featured only</option>
                <option value="no">Not featured</option>
              </Select>
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5c5a54]">Min price (₦)</span>
              <Input
                name="minPrice"
                type="number"
                min="0"
                step="100"
                defaultValue={minPriceRaw}
                placeholder="0"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5c5a54]">Max price (₦)</span>
              <Input
                name="maxPrice"
                type="number"
                min="0"
                step="100"
                defaultValue={maxPriceRaw}
                placeholder="50000"
              />
            </label>

            <label className="space-y-1">
              <span className="text-[11px] font-medium text-[#5c5a54]">Sort by</span>
              <Select name="sort" defaultValue={sort}>
                <option value="updated">Recently updated</option>
                <option value="name">Name (A–Z)</option>
                <option value="price-asc">Price: low to high</option>
                <option value="price-desc">Price: high to low</option>
                <option value="stock-asc">Stock: low to high</option>
                <option value="stock-desc">Stock: high to low</option>
              </Select>
            </label>
          </div>
        </details>
      </form>

      {products.length === 0 ? (
        <EmptyState
          icon="packages"
          title={hasFilters ? "No matching products" : "No products yet"}
          description={
            hasFilters
              ? "Nothing matched those filters. Try broadening your search or clearing filters."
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
