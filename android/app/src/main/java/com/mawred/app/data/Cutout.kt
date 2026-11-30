package com.mawred.app.data

import android.graphics.Bitmap
import com.google.android.gms.tasks.Task
import com.google.mlkit.vision.common.InputImage
import com.google.mlkit.vision.segmentation.subject.SubjectSegmentation
import com.google.mlkit.vision.segmentation.subject.SubjectSegmenterOptions
import kotlinx.coroutines.suspendCancellableCoroutine
import kotlinx.coroutines.withTimeoutOrNull
import kotlin.coroutines.resume

/** تفريغ المنتج على الجهاز بـ ML Kit. يعيد null بدل الفشل: الجهاز بلا خدمات جوجل، أو النموذج لم يُنزَّل، أو لا منتج واضح. */
object Cutout {
    private val segmenter by lazy {
        SubjectSegmentation.getClient(SubjectSegmenterOptions.Builder().enableForegroundBitmap().build())
    }

    suspend fun foreground(source: Bitmap): Bitmap? = runCatching {
        val scaled = scale(source, ImagePipeline.MAIN)
        withTimeoutOrNull(20_000) { segmenter.process(InputImage.fromBitmap(scaled, 0)).awaitOrNull()?.foregroundBitmap }
    }.getOrNull()

    fun scale(b: Bitmap, max: Int): Bitmap {
        val k = minOf(1f, max.toFloat() / maxOf(b.width, b.height))
        return if (k >= 1f) b else Bitmap.createScaledBitmap(b, (b.width * k).toInt().coerceAtLeast(64), (b.height * k).toInt().coerceAtLeast(64), true)
    }

    private suspend fun <T> Task<T>.awaitOrNull(): T? = suspendCancellableCoroutine { c ->
        addOnSuccessListener { c.resume(it) }
        addOnFailureListener { c.resume(null) }
    }
}
