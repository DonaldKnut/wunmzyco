import Link from "next/link";
import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { formatNgn } from "@/lib/currency";
import { effectiveUnitPrice, type ProductListItem } from "@/lib/store/products";
import { cn } from "@/lib/utils";

export function HomeFeaturedProducts({ products }: { products: ProductListItem[] }) {
  if (products.length === 0) return null;

  const lead = products[0]!;
  const rest = products.slice(1, 5);

  return (
    <section className="relative overflow-hidden border-y border-[#e8e2d7] bg-[#f7f4ee]">
      <div className="pointer-events-none absolute -left-24 top-10 h-72 w-72 rounded-full bg-[#d4af37]/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-16 bottom-0 h-64 w-64 rounded-full bg-[#c4b8a5]/25 blur-3xl" />

      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-xl">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-[#816b4d]">
              Featured edit
            </p>
            <h2 className="mt-3 font-display text-4xl font-medium tracking-tight text-[#191714] sm:text-5xl lg:text-[3.5rem] lg:leading-[1.05]">
              Pieces chosen with intention
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-[#6b6459] sm:text-base">
              A curated shortlist from the current collection — quiet luxury, ready for every
              occasion.
            </p>
          </div>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 self-start text-[11px] font-semibold uppercase tracking-[0.18em] text-[#595248] underline decoration-[#c4b8a5] underline-offset-4 transition-colors hover:text-[#191714] sm:self-auto"
          >
            Shop all
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-12 grid gap-5 lg:grid-cols-12 lg:gap-6">
          <FeaturedLeadCard product={lead} className="lg:col-span-7" />
          <div className="grid gap-5 sm:grid-cols-2 lg:col-span-5 lg:grid-rows-2">
            {rest.map((product, index) => (
              <FeaturedTile
                key={product.id}
                product={product}
                className={cn(index === 0 && rest.length === 1 && "sm:col-span-2")}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturedLeadCard({
  product,
  className,
}: {
  product: ProductListItem;
  className?: string;
}) {
  const price = effectiveUnitPrice(product);
  const onSale =
    product.salePriceKobo != null && product.salePriceKobo < product.priceKobo;
  const image = product.coverImage ?? product.images[0] ?? null;

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn(
        "group relative flex min-h-[28rem] flex-col overflow-hidden rounded-[1.5rem] bg-[#121110] sm:min-h-[34rem]",
        className,
      )}
    >
      {image ? (
        <Image
          src={image.url}
          alt={image.alt || product.name}
          fill
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          sizes="(max-width: 1024px) 100vw, 58vw"
          unoptimized={image.url.startsWith("/")}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#3a342c] to-[#1a1814]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
      <div className="relative mt-auto space-y-3 p-6 sm:p-8">
        <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#ead6a1]">
          Spotlight
        </p>
        <h3 className="max-w-[16ch] font-display text-3xl font-medium tracking-tight text-white sm:text-4xl">
          {product.name}
        </h3>
        <div className="flex items-baseline gap-3">
          <span className="text-sm font-semibold text-white">{formatNgn(price)}</span>
          {onSale ? (
            <span className="text-xs text-white/50 line-through">
              {formatNgn(product.priceKobo)}
            </span>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

function FeaturedTile({
  product,
  className,
}: {
  product: ProductListItem;
  className?: string;
}) {
  const price = effectiveUnitPrice(product);
  const image = product.coverImage ?? product.images[0] ?? null;

  return (
    <Link
      href={`/products/${product.slug}`}
      className={cn(
        "group relative flex min-h-[14rem] flex-col overflow-hidden rounded-[1.25rem] border border-[#e8e2d7] bg-[#efe9df]",
        className,
      )}
    >
      {image ? (
        <Image
          src={image.url}
          alt={image.alt || product.name}
          fill
          className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          sizes="(max-width: 1024px) 50vw, 22vw"
          unoptimized={image.url.startsWith("/")}
        />
      ) : (
        <div className="absolute inset-0 bg-gradient-to-br from-[#d6c5a6] to-[#82715e]" />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent opacity-90 transition-opacity group-hover:opacity-100" />
      <div className="relative mt-auto space-y-1 p-4 sm:p-5">
        <h3 className="font-display text-lg font-medium tracking-tight text-white line-clamp-2">
          {product.name}
        </h3>
        <p className="text-xs font-medium text-white/80">{formatNgn(price)}</p>
      </div>
    </Link>
  );
}
