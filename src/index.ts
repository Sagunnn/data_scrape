/**
 * This Ponder handler both indexes the data into the local database (required for Ponder)
 * and exports batched data to Parquet files for external analysis.
 */
import { ponder } from "ponder:registry";
import { transactionLog } from "ponder:schema";



ponder.on("ERC20:Transfer", async ({ event, context }) => {
  const blockNumber = event.block.number; // Keep as BigInt/BigNumber from event

  // --- 1. Required Ponder Database Insertion ---
  // You must insert data into the Ponder DB for the framework to function correctly.
  await context.db.insert(transactionLog).values({
    id: event.id,
    from_address: event.args.from,
    to_address: event.args.to,
    value: event.args.amount,
    
    // Block and transaction metadata (BigInts are fine here)
    block_number: blockNumber,
    event_timestamp: event.block.timestamp,
    transaction_hash: event.transaction.hash,
    log_index: event.log.logIndex,
    
    // Asset context
    token_address: event.log.address,
    type: "TRANSFER",
  });
})