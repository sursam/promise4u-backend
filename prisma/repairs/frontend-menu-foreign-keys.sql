-- Recovery for a failure at statement 1 of frontend menu management.
-- Run only when frontend_menus does not exist. Existing pages are preserved.
-- Pause writes and take a database backup before the engine conversion.
ALTER TABLE `pages` ENGINE=InnoDB;

CREATE TABLE `frontend_menus` (
  `id` BIGINT NOT NULL AUTO_INCREMENT,
  `uuid` VARCHAR(191) NOT NULL,
  `title` VARCHAR(191) NOT NULL,
  `type` ENUM('page', 'custom_url') NOT NULL,
  `page_id` BIGINT NULL,
  `url` VARCHAR(2048) NULL,
  `parent_id` BIGINT NULL,
  `target` ENUM('self', 'blank') NOT NULL DEFAULT 'self',
  `sort_order` INTEGER NOT NULL DEFAULT 0,
  `status` ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL,

  UNIQUE INDEX `frontend_menus_uuid_key`(`uuid`),
  INDEX `frontend_menus_parent_id_sort_order_idx`(`parent_id`, `sort_order`),
  INDEX `frontend_menus_status_sort_order_idx`(`status`, `sort_order`),
  INDEX `frontend_menus_page_id_idx`(`page_id`),
  PRIMARY KEY (`id`),
  CONSTRAINT `frontend_menus_page_id_fkey` FOREIGN KEY (`page_id`) REFERENCES `pages`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE,
  CONSTRAINT `frontend_menus_parent_id_fkey` FOREIGN KEY (`parent_id`) REFERENCES `frontend_menus`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
