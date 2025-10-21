/**
 * This Ponder handler both indexes the data into the local database (required for Ponder)
 * and exports batched data to Parquet files for external analysis.
 */
import { ponder } from "ponder:registry";
import { transactionLog } from "ponder:schema";
import { ParquetWriter, ParquetSchema } from 'parquetjs-lite';
import fs from 'fs';
import path from 'path';

// Define Parquet schema (Aligned with transactionLog table)
// NOTE: Using UTF8 for 'value' to handle large BigInts as strings.
const schema = new ParquetSchema({
  id: { type: 'UTF8' },
  fromAddress: { type: 'UTF8' },
  toAddress: { type: 'UTF8' },
  value: { type: 'UTF8' }, // Changed to UTF8 to safely store event.args.amount.toString()
  blockNumber: { type: 'INT64' },
  eventTimestamp: { type: 'INT64' },
  transactionHash: { type: 'UTF8' },
  logIndex: { type: 'INT32' },
  tokenAddress: { type: 'UTF8' },
  type: { type: 'UTF8' }
});

let blockBuffer: any[] = [];
// This is the starting block number for the current batch file.
let currentBatchStart = 0;
// We use a small batch size (100) to avoid excessive memory usage.
const BLOCKS_PER_FILE = 500;
const OUTPUT_DIR = './parquet_exports';

// Ensure the directory exists
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

ponder.on("ERC20:Transfer", async ({ event, context }) => {
  const blockNumber = event.block.number; // Keep as BigInt/BigNumber from event

  // --- 1. Required Ponder Database Insertion ---
  // You must insert data into the Ponder DB for the framework to function correctly.
  await context.db.insert(transactionLog).values({
    id: event.id,
    fromAddress: event.args.from,
    toAddress: event.args.to,
    value: event.args.amount,
    
    // Block and transaction metadata (BigInts are fine here)
    blockNumber: blockNumber,
    eventTimestamp: event.block.timestamp,
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    
    // Asset context
    tokenAddress: event.log.address,
    type: "TRANSFER",
  });
  // ---------------------------------------------

  // Initialize batch start if needed
  if (currentBatchStart === 0) {
    currentBatchStart = Number(blockNumber);
  }

  // Add the log to the in-memory buffer
  blockBuffer.push({
    id: event.id,
    fromAddress: event.args.from,
    toAddress: event.args.to,
    // Convert BigInt to string for Parquet (using the UTF8 type)
    value: event.args.amount.toString(), 
    blockNumber: Number(blockNumber),
    eventTimestamp: Number(event.block.timestamp),
    transactionHash: event.transaction.hash,
    logIndex: event.log.logIndex,
    tokenAddress: event.log.address,
    type: "TRANSFER",
  });

  // Check if we’ve reached the end of this 100-block batch
  if (Number(blockNumber) >= currentBatchStart + BLOCKS_PER_FILE - 1) {
    
    // Determine the *end* block number for the filename
    const batchEndBlock = Number(blockNumber); 

    const fileName = `transactions_block_${currentBatchStart}_${batchEndBlock}.parquet`;
    const filePath = path.join(OUTPUT_DIR, fileName);

    console.log(`\n📦 Writing ${blockBuffer.length} events to ${fileName}...`);

    try {
      const writer = await ParquetWriter.openFile(schema, filePath);
      for (const record of blockBuffer) {
        await writer.appendRow(record);
      }
      await writer.close();

      console.log(`✅ Saved Parquet: ${filePath}`);
    } catch (err) {
      console.error(`❌ Error writing Parquet file ${fileName}:`, err);
    }

    // Reset batch
    blockBuffer = [];
    currentBatchStart = Number(blockNumber) + 1;
  }
});