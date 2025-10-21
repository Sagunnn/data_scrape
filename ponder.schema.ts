import { index, onchainTable } from "ponder";

// --- TRANSACTION LOG Table: A single, comprehensive table for all on-chain event data ---
export const transactionLog = onchainTable(
  "transaction_log",
  (t) => ({
    // 1. Primary Key
    id: t.text().primaryKey(), 

    // 2. Addresses and Value (Event Data)
    fromAddress: t.hex().notNull(), 
    toAddress: t.hex().notNull(), 
    value: t.bigint().notNull(), 
    
    // 3. Block and Transaction Metadata (from the Log)
    blockNumber: t.bigint().notNull(), 
    eventTimestamp: t.bigint().notNull(), 
    transactionHash: t.hex().notNull(), 
    logIndex: t.integer().notNull(), 

    // 4. Asset Context
    tokenAddress: t.hex().notNull(), 
    type: t.text(), // FIX: Changed t.string() to t.text()
  }),
  (table) => ({
    // Indexes to speed up lookups by address or token
    fromIdx: index("from_address_index").on(table.fromAddress),
    toIdx: index("to_address_index").on(table.toAddress),
    tokenAddressIdx: index("token_address_index").on(table.tokenAddress),
  }),
);