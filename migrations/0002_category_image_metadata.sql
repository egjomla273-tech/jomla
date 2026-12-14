-- Category images need alt text for accessibility and the R2 object key so
-- replaced/deleted images can be cleaned up without parsing public URLs.
ALTER TABLE `categories` ADD COLUMN `image_alt` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `categories` ADD COLUMN `image_storage_key` text;--> statement-breakpoint
CREATE INDEX `categories_image_storage_key_idx` ON `categories` (`image_storage_key`);
