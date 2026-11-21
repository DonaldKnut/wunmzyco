-- CreateTable
CREATE TABLE "HomepageAdvertSlide" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL DEFAULT '',
    "subtitle" TEXT NOT NULL DEFAULT '',
    "href" TEXT NOT NULL DEFAULT '/shop',
    "imageUrl" TEXT NOT NULL,
    "imageAlt" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HomepageAdvertSlide_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "HomepageAdvertSlide_isActive_sortOrder_idx" ON "HomepageAdvertSlide"("isActive", "sortOrder");
