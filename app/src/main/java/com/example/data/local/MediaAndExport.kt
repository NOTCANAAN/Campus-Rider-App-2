package com.example.data.local

import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.core.content.FileProvider
import java.io.File
import java.io.FileOutputStream
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import java.util.UUID

/**
 * Safely copies Photo Picker URIs into app-private storage (zero broad storage permissions)
 * and enforces canonical path confinement inside filesDir/uploads.
 */
object MediaStorageHelper {
    private const val UPLOAD_DIR = "uploads"

    fun savePickedImage(context: Context, uri: Uri, prefix: String): Result<String> = runCatching {
        val safePrefix = prefix.replace(Regex("[^a-zA-Z0-9_-]"), "").ifEmpty { "img" }
        val baseDir = File(context.filesDir, UPLOAD_DIR).apply { mkdirs() }
        val destFile = File(baseDir, "${safePrefix}_${UUID.randomUUID()}.jpg").canonicalFile
        val canonicalBase = baseDir.canonicalFile
        require(destFile.path.startsWith(canonicalBase.path + File.separator)) {
            "Invalid destination path"
        }

        val input = context.contentResolver.openInputStream(uri)
            ?: error("Unable to read selected image")
        input.use { src ->
            FileOutputStream(destFile).use { out ->
                val buffer = ByteArray(8192)
                var read: Int
                var total = 0L
                val maxBytes = 12L * 1024L * 1024L // 12 MB safety cap
                while (src.read(buffer).also { read = it } != -1) {
                    total += read
                    require(total <= maxBytes) { "Image exceeds 12 MB limit" }
                    out.write(buffer, 0, read)
                }
            }
        }
        destFile.absolutePath
    }
}

/**
 * Safe CSV exporter with formula-injection neutralization and FileProvider sharing.
 */
object CsvExporter {
    fun exportTransactionsCsv(
        context: Context,
        transactions: List<TransactionEntity>
    ): Result<Intent> = runCatching {
        val dir = File(context.cacheDir, "exports").apply { mkdirs() }
        val stamp = SimpleDateFormat("yyyyMMdd_HHmmss", Locale.US).format(Date())
        val file = File(dir, "campus_rider_transactions_$stamp.csv")
        val dateFmt = SimpleDateFormat("yyyy-MM-dd HH:mm:ss", Locale.US)

        file.bufferedWriter().use { w ->
            w.appendLine("Reference,TripID,RiderID,DriverID,AmountNGN,CommissionNGN,DriverPayoutNGN,Status,Method,Timestamp")
            transactions.forEach { tx ->
                w.appendLine(
                    listOf(
                        escapeCsv(tx.referenceCode),
                        tx.tripId.toString(),
                        tx.riderId.toString(),
                        tx.driverId?.toString().orEmpty(),
                        "%.2f".format(Locale.US, tx.amountNgn),
                        "%.2f".format(Locale.US, tx.commissionNgn),
                        "%.2f".format(Locale.US, tx.driverPayoutNgn),
                        escapeCsv(tx.status),
                        escapeCsv(tx.paymentMethod),
                        escapeCsv(dateFmt.format(Date(tx.createdAt)))
                    ).joinToString(",")
                )
            }
        }

        val uri = FileProvider.getUriForFile(
            context,
            "${context.packageName}.fileprovider",
            file
        )
        Intent(Intent.ACTION_SEND).apply {
            type = "text/csv"
            putExtra(Intent.EXTRA_STREAM, uri)
            putExtra(Intent.EXTRA_SUBJECT, "Campus Rider Financial Report ($stamp)")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
        }
    }

    private fun escapeCsv(raw: String): String {
        // Neutralize spreadsheet formula prefixes
        val neutralized = if (raw.isNotEmpty() && raw[0] in listOf('=', '+', '-', '@', '\t', '\r')) {
            "'$raw"
        } else {
            raw
        }
        return "\"${neutralized.replace("\"", "\"\"")}\""
    }
}
