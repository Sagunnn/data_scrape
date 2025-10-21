/**
 * Ponder Parquet Exporter Script
 *
 * This script connects to the Ponder database (SQLite) and exports
 * all data from the 'transaction_log' table to a Parquet file.
 *
 * Prerequisites:
 * - npm install sqlite3 sqlite parquetjs
 */

import sqlite3 from "sqlite3";
import { open } from "sqlite";
import pkg from "parquetjs";
const { ParquetWriter, ParquetSchema } = pkg;

// Configuration
const DATABASE_PATH = "../.ponder/db/sqlite.db";
const OUTPUT_FILE = "transaction_log.parquet";
const TABLE_NAME = "transaction_log";

async function exportToParquet() {
  let db;
  let writer;

  try {
    // 1. Open SQLite Database
    db = await open({
      filename: DATABASE_PATH,
      driver: sqlite3.Database,
    });
    console.log(`✅ Connected to database: ${DATABASE_PATH}`);

    // 2. Query Data
    console.log(`Fetching data from '${TABLE_NAME}'...`);
    const rows = await db.all(`SELECT * FROM "${TABLE_NAME}";`);
    console.log(`Found ${rows.length} records.`);

    if (rows.length === 0) {
      console.log("No data to export. Exiting.");
      return;
    }

    // 3. Define Parquet Schema
    const schema = new ParquetSchema({
      id: { type: "UTF8" },
      fromAddress: { type: "UTF8" },
      toAddress: { type: "UTF8" },
      value: { type: "INT64" },
      blockNumber: { type: "INT64" },
      eventTimestamp: { type: "INT64" },
      transactionHash: { type: "UTF8" },
      logIndex: { type: "INT32" },
      tokenAddress: { type: "UTF8" },
      type: { type: "UTF8" },
    });

    // 4. Create Parquet Writer
    writer = await ParquetWriter.openFile(schema, OUTPUT_FILE);
    console.log(`📁 Writing to Parquet: ${OUTPUT_FILE}`);

    // 5. Write Records
    for (const row of rows) {
      await writer.appendRow({
        id: row.id,
        fromAddress: row.fromAddress,
        toAddress: row.toAddress,
        value: BigInt(row.value || 0),
        blockNumber: BigInt(row.blockNumber || 0),
        eventTimestamp: BigInt(row.eventTimestamp || 0),
        transactionHash: row.transactionHash,
        logIndex: row.logIndex,
        tokenAddress: row.tokenAddress,
        type: row.type,
      });
    }

    console.log("✅ Export completed successfully.");

  } catch (error) {
    console.error("❌ Error during export:", error);
  } finally {
    // 6. Close Resources
    if (writer) {
      await writer.close();
      console.log("🟢 Parquet writer closed.");
    }
    if (db) {
      await db.close();
      console.log("🟢 Database connection closed.");
    }
  }
}

// Run the export
exportToParquet();
