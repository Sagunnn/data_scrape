import { index, onchainTable } from "ponder";

// --- TRANSACTION LOG Table: A single, comprehensive table for all on-chain event data ---
export const transactionLog = onchainTable(
  "transaction_log",
  (t) => ({
    // 1. Primary Key
    id: t.text().primaryKey(), 

    // 2. Addresses and Value (Event Data)
    from_address: t.hex().notNull(), 
    to_address: t.hex().notNull(), 
    value: t.bigint().notNull(), 
    
    // 3. Block and Transaction Metadata (from the Log)
    block_number: t.bigint().notNull(), 
    event_timestamp: t.bigint().notNull(), 
    transaction_hash: t.hex().notNull(), 
    log_index: t.integer().notNull(), 

    // 4. Asset Context
    token_address: t.hex().notNull(), 
    type: t.text(), // FIX: Changed t.string() to t.text()
  }),
  (table) => ({
    // Indexes to speed up lookups by address or token
    fromIdx: index("from_address_index").on(table.from_address),
    toIdx: index("to_address_index").on(table.to_address),
    tokenAddressIdx: index("token_address_index").on(table.token_address),
  }),
);