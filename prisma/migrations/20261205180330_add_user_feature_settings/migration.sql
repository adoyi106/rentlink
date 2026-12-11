-- CreateTable
CREATE TABLE "user_feature_settings" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "category_name" TEXT NOT NULL,
    "category_enabled" BOOLEAN NOT NULL DEFAULT true,
    "feature_name" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT false,
    "changed_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "user_feature_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "user_feature_settings_user_id_category_name_idx" ON "user_feature_settings"("user_id", "category_name");

-- CreateIndex
CREATE UNIQUE INDEX "user_feature_settings_user_id_feature_name_key" ON "user_feature_settings"("user_id", "feature_name");

-- AddForeignKey
ALTER TABLE "user_feature_settings" ADD CONSTRAINT "user_feature_settings_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_feature_settings" ADD CONSTRAINT "user_feature_settings_changed_by_fkey" FOREIGN KEY ("changed_by") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
