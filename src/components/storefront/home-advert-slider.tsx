"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import type { HomepageAdvertSlideView } from "@/lib/store/homepage";
import { cn } from "@/lib/utils";

export function HomeAdvertSlider({ slides }: { slides: HomepageAdvertSlideView[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (slides.length < 2) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % slides.length), 5500);
    return () => clearInterval(id);
  }, [slides.length]);

  if (slides.length === 0) return null;

  const slide = slides[Math.min(index, slides.length - 1)]!;
  const prev = () => setIndex((i) => (i === 0 ? slides.length - 1 : i - 1));
  const next = () => setIndex((i) => (i + 1) % slides.length);

  return (
    <div className="relative overflow-hidden rounded-[1.75rem] border border-[#e8e2d7] bg-[#121110] shadow-[0_28px_80px_-48px_rgba(18,17,16,0.65)]">
      <div className="relative aspect-[16/10] w-full sm:aspect-[21/9]">
        <Image
          key={slide.id}
          src={slide.imageUrl}
          alt={slide.imageAlt || slide.title || "Featured look"}
          fill
          className="object-cover transition-opacity duration-700"
          sizes="(max-width: 1280px) 100vw, 1200px"
          unoptimized={slide.imageUrl.startsWith("/")}
          priority={index === 0}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 p-6 sm:flex-row sm:items-end sm:justify-between sm:p-8 lg:p-10">
          <div key={slide.id} className="animate-fade-up max-w-xl">
            {slide.title ? (
              <h3 className="font-display text-3xl font-medium tracking-tight text-white sm:text-4xl lg:text-5xl">
                {slide.title}
              </h3>
            ) : null}
            {slide.subtitle ? (
              <p className="mt-2 max-w-md text-sm leading-relaxed text-white/75 sm:text-base">
                {slide.subtitle}
              </p>
            ) : null}
            <Link
              href={slide.href || "/shop"}
              className="mt-5 inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#ead6a1] transition-colors hover:text-white"
            >
              View look
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {slides.length > 1 ? (
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1.5">
                {slides.map((item, itemIndex) => (
                  <button
                    key={item.id}
                    type="button"
                    aria-label={`Go to advert ${itemIndex + 1}`}
                    aria-current={itemIndex === index}
                    onClick={() => setIndex(itemIndex)}
                    className={cn(
                      "h-1 rounded-full transition-all duration-300",
                      itemIndex === index ? "w-7 bg-white" : "w-2.5 bg-white/35 hover:bg-white/60",
                    )}
                  />
                ))}
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Previous advert"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Next advert"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/30 text-white backdrop-blur-sm transition-colors hover:bg-black/50"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
