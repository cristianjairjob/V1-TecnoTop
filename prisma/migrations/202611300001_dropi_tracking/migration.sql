CREATE TABLE `dropi_tracking` (
 `id` INTEGER NOT NULL AUTO_INCREMENT, `dropi_order_id` VARCHAR(100) NOT NULL,
 `customer_name` VARCHAR(255) NOT NULL, `customer_phone` VARCHAR(80) NOT NULL,
 `city` VARCHAR(255) NOT NULL, `state` VARCHAR(255) NOT NULL,
 `shipping_company` VARCHAR(255) NOT NULL, `tracking_guide` VARCHAR(255) NOT NULL,
 `current_status` VARCHAR(255) NOT NULL, `last_novelty` TEXT NOT NULL, `last_movement` TEXT NOT NULL,
 `products` JSON NOT NULL, `destination_warehouse_count` INTEGER NOT NULL DEFAULT 0,
 `last_event_hash` VARCHAR(255) NOT NULL, `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `updated_at` DATETIME(3) NOT NULL,
 PRIMARY KEY (`id`), UNIQUE INDEX `dropi_tracking_dropi_order_id_key` (`dropi_order_id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE `dropi_tracking_history` (
 `id` VARCHAR(191) NOT NULL, `trackingId` INTEGER NOT NULL, `eventHash` VARCHAR(64) NOT NULL,
 `snapshot` JSON NOT NULL, `telegramText` TEXT NOT NULL, `deliveryStatus` VARCHAR(191) NOT NULL DEFAULT 'PENDING',
 `attempts` INTEGER NOT NULL DEFAULT 0, `nextAttemptAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
 `startedAt` DATETIME(3) NULL, `sentAt` DATETIME(3) NULL, `messageId` VARCHAR(191) NULL, `lastError` VARCHAR(191) NULL,
 `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), PRIMARY KEY (`id`),
 INDEX `dropi_tracking_history_deliveryStatus_nextAttemptAt_idx` (`deliveryStatus`,`nextAttemptAt`),
 INDEX `dropi_tracking_history_trackingId_createdAt_idx` (`trackingId`,`createdAt`),
 CONSTRAINT `dropi_tracking_history_trackingId_fkey` FOREIGN KEY (`trackingId`) REFERENCES `dropi_tracking` (`id`) ON DELETE CASCADE ON UPDATE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE TABLE `dropi_sync_control` (
 `id` VARCHAR(191) NOT NULL, `leaseId` VARCHAR(191) NULL, `leaseUntil` DATETIME(3) NULL,
 `nextRunAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3), `lastRunAt` DATETIME(3) NULL, `lastSuccessAt` DATETIME(3) NULL,
 `lastError` VARCHAR(191) NULL, `cursor` INTEGER NOT NULL DEFAULT 0, `windowFrom` VARCHAR(191) NULL, `windowUntil` VARCHAR(191) NULL,
 `tokenCipher` TEXT NULL, `tokenExpiresAt` DATETIME(3) NULL, PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
