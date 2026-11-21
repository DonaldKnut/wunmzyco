import Image from "next/image";
import Link from "next/link";
import { requirePermission } from "@/lib/admin/auth";
import { formatProductStatus } from "@/lib/admin/labels";
import { prisma } from "@/lib/db";
import { formatNgn } from "@/lib/currency";
import { hasPermission } from "@/lib/permissions";
import { FeaturedToggleButton } from "@/components/admin/featured-toggle-button";
import {
  AdminCard,
  AdminCardBody,
  AdminCardHeader,
  Badge,
  ButtonLink,
  EmptyState,
  PageHeader,
} from "@/components/admin/ui";

export default async function AdminFeaturedPage() {
  const user = await requirePermission("products:read");
  const canWrite = hasPermission(user.role, "products:write");

  const products = await prisma.product.findMany({
    where: { status: { in: ["PUBLISHED", "DRAFT"] } },
    orderBy: [{ isFeatured: "desc" }, { updatedAt: "desc" }],
    take: 200,
    include: {
      images: {
        orderBy: [{ isCover: "desc" }, { sortOrder: "asc" }],
        take: 1,
      },
    },
  });

  const featured = products.filter((p) => p.isFeatured);
  const others = products.filter((p) => !p.isFeatured);

  return (
    <>
      <PageHeader
        icon="featured"
        title="Featured products"
        description="Choose which published pieces appear in the premium Featured edit on the homepage."
        actions={
          <ButtonLink href="/admin/homepage" variant="secondary">
            Homepage content
          </ButtonLink>
        }
      />

      <AdminCard className="mb-6">
        <AdminCardHeader
          title={`On homepage (${featured.length})`}
          description="These products show in the Featured edit section. Aim for 3–5 strong looks."
        />
        <AdminCardBody className="p-0">
          {featured.length === 0 ? (
            <div className="p-6 text-sm text-[#5c5a54]">
              Nothing featured yet. Feature a published product below to build the homepage edit.
            </div>
          ) : (
            <ul className="divide-y divide-[#eee9e0]">
              {featured.map((p) => {
                const cover = p.images[0];
                return (
                  <li
                    key={p.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="relative h-20 w-16 shrink-0 overflow-hidden rounded-md border border-[#e8e4dc] bg-[#eee9e0]">
                      {cover ? (
                        <Image
                          src={cover.url}
                          alt={cover.alt || p.name}
                          fill
                          className="object-cover"
                          unoptimized={cover.url.startsWith("/")}
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-medium text-[#1a1a18]">{p.name}</p>
                        <Badge tone={p.status === "PUBLISHED" ? "success" : "neutral"}>
                          {formatProductStatus(p.status)}
                        </Badge>
                        <Badge tone="warning">Featured</Badge>
                      </div>
                      <p className="mt-1 text-sm tabular-nums text-[#5c5a54]">
                        {formatNgn(p.salePriceKobo ?? p.priceKobo)} · SKU {p.sku}
                      </p>
                      {p.status !== "PUBLISHED" ? (
                        <p className="mt-1 text-xs text-[#943a3a]">
                          Draft items stay hidden on the storefront until published.
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-1">
                      {canWrite ? (
                        <FeaturedToggleButton productId={p.id} isFeatured />
                      ) : null}
                      <Link
                        href={`/admin/products`}
                        className="inline-flex h-7 items-center rounded-md px-2 text-xs font-medium text-[#3d3b36] hover:bg-[#f0ebe3]"
                      >
                        Manage in Products
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCardBody>
      </AdminCard>

      <AdminCard>
        <AdminCardHeader
          title="Catalogue"
          description="Feature or unfeature any product. Published featured items appear on the homepage."
        />
        <AdminCardBody className="p-0">
          {others.length === 0 && featured.length === 0 ? (
            <EmptyState
              icon="packages"
              title="No products yet"
              description="Create and publish products first, then feature your strongest pieces here."
            />
          ) : others.length === 0 ? (
            <div className="p-6 text-sm text-[#5c5a54]">
              Every product in this list is already featured.
            </div>
          ) : (
            <ul className="divide-y divide-[#eee9e0]">
              {others.map((p) => {
                const cover = p.images[0];
                return (
                  <li
                    key={p.id}
                    className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="relative h-16 w-12 shrink-0 overflow-hidden rounded-md border border-[#e8e4dc] bg-[#eee9e0]">
                      {cover ? (
                        <Image
                          src={cover.url}
                          alt={cover.alt || p.name}
                          fill
                          className="object-cover"
                          unoptimized={cover.url.startsWith("/")}
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-medium text-[#1a1a18]">{p.name}</p>
                        <Badge tone={p.status === "PUBLISHED" ? "success" : "neutral"}>
                          {formatProductStatus(p.status)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-sm tabular-nums text-[#5c5a54]">
                        {formatNgn(p.salePriceKobo ?? p.priceKobo)} · SKU {p.sku}
                      </p>
                    </div>
                    {canWrite ? (
                      <FeaturedToggleButton productId={p.id} isFeatured={false} />
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </AdminCardBody>
      </AdminCard>
    </>
  );
}
