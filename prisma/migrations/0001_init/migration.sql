-- WAO WOMAN BETUL — Initial MySQL Schema Migration
-- Compatible with MySQL 8.0+ / Prisma Migrate

CREATE TABLE `User` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `fullName` VARCHAR(191) NOT NULL,
  `email` VARCHAR(191) NOT NULL,
  `phone` VARCHAR(40) NULL,
  `passwordHash` VARCHAR(255) NOT NULL,
  `role` ENUM('CUSTOMER', 'ADMIN') NOT NULL DEFAULT 'CUSTOMER',
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `User_email_key`(`email`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Session` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `tokenHash` VARCHAR(191) NOT NULL,
  `userId` INT NOT NULL,
  `expiresAt` DATETIME(3) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Session_tokenHash_key`(`tokenHash`),
  PRIMARY KEY (`id`),
  CONSTRAINT `Session_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Category` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` TEXT NULL,
  `imageUrl` VARCHAR(500) NOT NULL,
  `sortOrder` INT NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Category_slug_key`(`slug`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Product` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `sku` VARCHAR(80) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `slug` VARCHAR(200) NOT NULL,
  `description` TEXT NOT NULL,
  `fabric` VARCHAR(160) NULL,
  `careInstructions` VARCHAR(255) NULL,
  `categoryId` INT NOT NULL,
  `mrp` INT NOT NULL,
  `sellingPrice` INT NOT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  `sizesJson` TEXT NOT NULL,
  `colorsJson` TEXT NOT NULL,
  `isFeatured` BOOLEAN NOT NULL DEFAULT false,
  `isNewArrival` BOOLEAN NOT NULL DEFAULT false,
  `isBestSeller` BOOLEAN NOT NULL DEFAULT false,
  `isDemo` BOOLEAN NOT NULL DEFAULT true,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `viewCount` INT NOT NULL DEFAULT 0,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `Product_sku_key`(`sku`),
  UNIQUE INDEX `Product_slug_key`(`slug`),
  PRIMARY KEY (`id`),
  CONSTRAINT `Product_categoryId_fkey` FOREIGN KEY (`categoryId`) REFERENCES `Category`(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ProductImage` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `productId` INT NOT NULL,
  `url` VARCHAR(500) NOT NULL,
  `altText` VARCHAR(255) NULL,
  `sortOrder` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  CONSTRAINT `ProductImage_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `ProductVariant` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `productId` INT NOT NULL,
  `size` VARCHAR(20) NOT NULL,
  `color` VARCHAR(60) NOT NULL,
  `sku` VARCHAR(120) NOT NULL,
  `stock` INT NOT NULL DEFAULT 0,
  UNIQUE INDEX `ProductVariant_sku_key`(`sku`),
  PRIMARY KEY (`id`),
  CONSTRAINT `ProductVariant_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `CartItem` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `userId` INT NULL,
  `sessionKey` VARCHAR(120) NULL,
  `productId` INT NOT NULL,
  `size` VARCHAR(20) NOT NULL,
  `color` VARCHAR(60) NOT NULL,
  `quantity` INT NOT NULL DEFAULT 1,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `CartItem_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE,
  CONSTRAINT `CartItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `WishlistItem` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `userId` INT NOT NULL,
  `productId` INT NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `WishlistItem_userId_productId_key`(`userId`, `productId`),
  PRIMARY KEY (`id`),
  CONSTRAINT `WishlistItem_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE,
  CONSTRAINT `WishlistItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Address` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `userId` INT NOT NULL,
  `fullName` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(40) NOT NULL,
  `street` VARCHAR(255) NOT NULL,
  `city` VARCHAR(120) NOT NULL,
  `state` VARCHAR(120) NOT NULL,
  `pinCode` VARCHAR(12) NOT NULL,
  `isDefault` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  CONSTRAINT `Address_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE CASCADE
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Coupon` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(60) NOT NULL,
  `discountType` ENUM('PERCENT', 'FIXED') NOT NULL,
  `discountValue` INT NOT NULL,
  `minOrderValue` INT NOT NULL DEFAULT 0,
  `maxDiscount` INT NULL,
  `usageLimit` INT NULL,
  `usedCount` INT NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `expiresAt` DATETIME(3) NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `Coupon_code_key`(`code`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Order` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `orderNumber` VARCHAR(60) NOT NULL,
  `userId` INT NULL,
  `customerName` VARCHAR(160) NOT NULL,
  `customerPhone` VARCHAR(40) NOT NULL,
  `customerEmail` VARCHAR(191) NOT NULL,
  `street` VARCHAR(255) NOT NULL,
  `city` VARCHAR(120) NOT NULL,
  `state` VARCHAR(120) NOT NULL,
  `pinCode` VARCHAR(12) NOT NULL,
  `subtotal` INT NOT NULL,
  `discountAmount` INT NOT NULL DEFAULT 0,
  `shippingFee` INT NOT NULL DEFAULT 0,
  `totalAmount` INT NOT NULL,
  `couponCode` VARCHAR(60) NULL,
  `paymentMethod` ENUM('RAZORPAY', 'COD') NOT NULL,
  `paymentStatus` ENUM('PENDING', 'PAID', 'FAILED', 'REFUNDED') NOT NULL DEFAULT 'PENDING',
  `orderStatus` ENUM('PENDING', 'CONFIRMED', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'RETURNED') NOT NULL DEFAULT 'PENDING',
  `razorpayOrderId` VARCHAR(120) NULL,
  `razorpayPaymentId` VARCHAR(120) NULL,
  `notes` TEXT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updatedAt` DATETIME(3) NOT NULL,
  UNIQUE INDEX `Order_orderNumber_key`(`orderNumber`),
  PRIMARY KEY (`id`),
  CONSTRAINT `Order_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `OrderItem` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `orderId` INT NOT NULL,
  `productId` INT NOT NULL,
  `productTitle` VARCHAR(200) NOT NULL,
  `productImage` VARCHAR(500) NOT NULL,
  `size` VARCHAR(20) NOT NULL,
  `color` VARCHAR(60) NOT NULL,
  `unitPrice` INT NOT NULL,
  `quantity` INT NOT NULL,
  `lineTotal` INT NOT NULL,
  PRIMARY KEY (`id`),
  CONSTRAINT `OrderItem_orderId_fkey` FOREIGN KEY (`orderId`) REFERENCES `Order`(`id`) ON DELETE CASCADE,
  CONSTRAINT `OrderItem_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Review` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `productId` INT NULL,
  `userId` INT NULL,
  `author` VARCHAR(120) NOT NULL,
  `rating` INT NOT NULL,
  `comment` TEXT NOT NULL,
  `status` ENUM('PENDING', 'APPROVED', 'REJECTED') NOT NULL DEFAULT 'PENDING',
  `verified` BOOLEAN NOT NULL DEFAULT false,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  CONSTRAINT `Review_productId_fkey` FOREIGN KEY (`productId`) REFERENCES `Product`(`id`) ON DELETE SET NULL,
  CONSTRAINT `Review_userId_fkey` FOREIGN KEY (`userId`) REFERENCES `User`(`id`) ON DELETE SET NULL
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `Banner` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `headline` VARCHAR(200) NOT NULL,
  `subtext` VARCHAR(400) NOT NULL,
  `ctaLabel` VARCHAR(80) NOT NULL,
  `ctaLink` VARCHAR(255) NOT NULL,
  `imageUrl` VARCHAR(500) NOT NULL,
  `sortOrder` INT NOT NULL DEFAULT 0,
  `isActive` BOOLEAN NOT NULL DEFAULT true,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `NewsletterSubscriber` (
  `id` INT NOT NULL AUTO_INCREMENT,
  `email` VARCHAR(191) NOT NULL,
  `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE INDEX `NewsletterSubscriber_email_key`(`email`),
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

CREATE TABLE `StoreSettings` (
  `id` INT NOT NULL DEFAULT 1,
  `businessName` VARCHAR(160) NOT NULL,
  `businessType` VARCHAR(120) NOT NULL,
  `tagline` VARCHAR(255) NOT NULL,
  `contactPhone` VARCHAR(40) NOT NULL,
  `whatsappNumber` VARCHAR(40) NOT NULL,
  `address` VARCHAR(400) NOT NULL,
  `locationShort` VARCHAR(120) NOT NULL,
  `businessHours` VARCHAR(255) NOT NULL,
  `supportEmail` VARCHAR(191) NULL,
  `instagramUrl` VARCHAR(255) NULL,
  `googleRating` DOUBLE NOT NULL DEFAULT 5.0,
  `googleReviewCount` INT NOT NULL DEFAULT 4,
  `freeShippingAbove` INT NOT NULL DEFAULT 1999,
  `flatShippingFee` INT NOT NULL DEFAULT 99,
  `announcementsJson` TEXT NOT NULL,
  `updatedAt` DATETIME(3) NOT NULL,
  PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
