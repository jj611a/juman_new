import { pgTable, uuid, varchar, text, decimal, timestamp, integer, pgEnum, date, boolean, jsonb } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// Enums
export const productStatusEnum = pgEnum("product_status", ["active", "draft", "archived"]);
export const itemStatusEnum = pgEnum("item_status", ["available", "rented", "cleaning", "maintenance", "sold", "retired"]);
export const orderTypeEnum = pgEnum("order_type", ["sale", "rental", "hybrid"]);
export const orderStatusEnum = pgEnum("order_status", ["pending", "processing", "completed", "cancelled", "returned_partial", "returned_full"]);
export const bookingStatusEnum = pgEnum("booking_status", ["reserved", "picked_up", "returned", "late", "cancelled", "damaged"]);

// 1. Products Catalog Table
export const products = pgTable("products", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  brand: varchar("brand", { length: 100 }),
  category: varchar("category", { length: 100 }).notNull(),
  baseSalePrice: decimal("base_sale_price", { precision: 10, scale: 2 }), // NULL if rental-only
  baseRentalPrice: decimal("base_rental_price", { precision: 10, scale: 2 }), // NULL if sale-only
  securityDeposit: decimal("security_deposit", { precision: 10, scale: 2 }), // For rentals
  images: jsonb("images").$type<string[]>().notNull().default([]), // Flexible storage for image URLs
  status: productStatusEnum("status").default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// 2. Product Variants (Color, Size combinations)
export const productVariants = pgTable("product_variants", {
  id: uuid("id").primaryKey().defaultRandom(),
  productId: uuid("product_id").references(() => products.id, { onDelete: "cascade" }).notNull(),
  sku: varchar("sku", { length: 100 }).unique().notNull(),
  size: varchar("size", { length: 20 }).notNull(),
  color: varchar("color", { length: 50 }).notNull(),
  conditionRating: varchar("condition_rating", { length: 50 }).default("New"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// 3. Physical Inventory Items (Unique garment pieces with barcodes for rental tracking)
export const inventoryItems = pgTable("inventory_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  variantId: uuid("variant_id").references(() => productVariants.id, { onDelete: "cascade" }).notNull(),
  barcode: varchar("barcode", { length: 100 }).unique().notNull(),
  status: itemStatusEnum("status").default("available").notNull(),
  purchaseCost: decimal("purchase_cost", { precision: 10, scale: 2 }),
  notes: text("notes"),
  lastInspectedAt: timestamp("last_inspected_at", { withTimezone: true }).defaultNow(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// 4. Customers & Users
export const customers = pgTable("customers", {
  id: uuid("id").primaryKey().defaultRandom(),
  authId: uuid("auth_id").unique(), // Links to Supabase Auth user ID
  firstName: varchar("first_name", { length: 100 }).notNull(),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).unique().notNull(),
  phone: varchar("phone", { length: 50 }),
  verifiedId: boolean("verified_id").default(false), // True if ID/Passport checks are passed
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// 5. Orders (Sales & Rentals Checkout details)
export const orders = pgTable("orders", {
  id: uuid("id").primaryKey().defaultRandom(),
  customerId: uuid("customer_id").references(() => customers.id),
  type: orderTypeEnum("type").notNull(),
  status: orderStatusEnum("status").default("pending"),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  discount: decimal("discount", { precision: 10, scale: 2 }).default("0.00"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// 6. Order Items
export const orderItems = pgTable("order_items", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").references(() => orders.id, { onDelete: "cascade" }).notNull(),
  variantId: uuid("variant_id").references(() => productVariants.id), // Set for Sales
  inventoryItemId: uuid("inventory_item_id").references(() => inventoryItems.id), // Set for Rentals (specific item)
  quantity: integer("quantity").default(1).notNull(),
  priceCharged: decimal("price_charged", { precision: 10, scale: 2 }).notNull(),
  securityDepositCharged: decimal("security_deposit_charged", { precision: 10, scale: 2 }).default("0.00"),
});

// 7. Rental Bookings (Calendar schedules for physical items)
export const rentalBookings = pgTable("rental_bookings", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderItemId: uuid("order_item_id").references(() => orderItems.id, { onDelete: "cascade" }).notNull(),
  inventoryItemId: uuid("inventory_item_id").references(() => inventoryItems.id, { onDelete: "cascade" }).notNull(),
  startDate: date("start_date").notNull(),
  endDate: date("end_date").notNull(),
  actualReturnDate: date("actual_return_date"),
  status: bookingStatusEnum("status").default("reserved").notNull(),
  lateFeesAccumulated: decimal("late_fees_accumulated", { precision: 10, scale: 2 }).default("0.00"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// 9. Cleaning & Repair Log
export const maintenanceLogs = pgTable("maintenance_logs", {
  id: uuid("id").primaryKey().defaultRandom(),
  inventoryItemId: uuid("inventory_item_id").references(() => inventoryItems.id, { onDelete: "cascade" }).notNull(),
  actionType: varchar("action_type", { length: 100 }).notNull(), // 'dry_cleaning', 'stitch_repair', 'ironing'
  cost: decimal("cost", { precision: 10, scale: 2 }).default("0.00"),
  notes: text("notes"),
  startedAt: timestamp("started_at", { withTimezone: true }).defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});


// Relationships
export const productsRelations = relations(products, ({ many }) => ({
  variants: many(productVariants),
}));

export const productVariantsRelations = relations(productVariants, ({ one, many }) => ({
  product: one(products, {
    fields: [productVariants.productId],
    references: [products.id],
  }),
  items: many(inventoryItems),
}));

export const inventoryItemsRelations = relations(inventoryItems, ({ one, many }) => ({
  variant: one(productVariants, {
    fields: [inventoryItems.variantId],
    references: [productVariants.id],
  }),
  bookings: many(rentalBookings),
  logs: many(maintenanceLogs),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one, many }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  variant: one(productVariants, {
    fields: [orderItems.variantId],
    references: [productVariants.id],
  }),
  inventoryItem: one(inventoryItems, {
    fields: [orderItems.inventoryItemId],
    references: [inventoryItems.id],
  }),
  bookings: many(rentalBookings),
}));

export const rentalBookingsRelations = relations(rentalBookings, ({ one }) => ({
  orderItem: one(orderItems, {
    fields: [rentalBookings.orderItemId],
    references: [orderItems.id],
  }),
  inventoryItem: one(inventoryItems, {
    fields: [rentalBookings.inventoryItemId],
    references: [inventoryItems.id],
  }),
}));

export const maintenanceLogsRelations = relations(maintenanceLogs, ({ one }) => ({
  inventoryItem: one(inventoryItems, {
    fields: [maintenanceLogs.inventoryItemId],
    references: [inventoryItems.id],
  }),
}));

// ========================================================
// DOUBLE-ENTRY BOOKKEEPING SCHEMAS (Financial System)
// ========================================================

// 10. Accounts Chart Table (Asset, Liability, Equity, Revenue, Expense)
export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 255 }).notNull(),
  type: varchar("type", { length: 50 }).notNull(), // 'asset', 'liability', 'equity', 'revenue', 'expense'
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// 11. Financial Transactions Header
export const financialTransactions = pgTable("financial_transactions", {
  id: uuid("id").primaryKey().defaultRandom(),
  description: text("description").notNull(),
  referenceId: uuid("reference_id"), // Can point to orders.id, rentalBookings.id, etc.
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

// 12. Journal Entry Splits (Double Entry Ledger)
// Mathematically: For any transactionId, SUM(amount) must equal 0
export const journalEntries = pgTable("journal_entries", {
  id: uuid("id").primaryKey().defaultRandom(),
  transactionId: uuid("transaction_id").references(() => financialTransactions.id, { onDelete: "cascade" }).notNull(),
  accountId: uuid("account_id").references(() => accounts.id).notNull(),
  amount: decimal("amount", { precision: 19, scale: 4 }).notNull(), // Positive = Debit, Negative = Credit
});

// Relations
export const accountsRelations = relations(accounts, ({ many }) => ({
  journalEntries: many(journalEntries),
}));

export const financialTransactionsRelations = relations(financialTransactions, ({ many }) => ({
  splits: many(journalEntries),
}));

export const journalEntriesRelations = relations(journalEntries, ({ one }) => ({
  transaction: one(financialTransactions, {
    fields: [journalEntries.transactionId],
    references: [financialTransactions.id],
  }),
  account: one(accounts, {
    fields: [journalEntries.accountId],
    references: [accounts.id],
  }),
}));

