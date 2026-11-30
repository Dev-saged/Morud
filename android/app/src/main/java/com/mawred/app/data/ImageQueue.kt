package com.mawred.app.data

import android.content.Context
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.mawred.app.data.api.ApiException
import dagger.hilt.EntryPoint
import dagger.hilt.InstallIn
import dagger.hilt.android.EntryPointAccessors
import dagger.hilt.components.SingletonComponent
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import java.io.File
import java.util.UUID
import java.util.concurrent.TimeUnit

/**
 * طابور رفع صور المنتجات: الصورة تُحفظ على الجهاز فوراً وتُرفع وحدها عند توفر الشبكة (حتى بعد إغلاق التطبيق).
 * كل عنصر مجلد: main.webp + thumb.webp + meta (productId|cutout).
 */
object ImageQueue {
    data class Item(val id: String, val productId: String, val cutout: Boolean, val dir: File)

    private val _pending = MutableStateFlow<Set<String>>(emptySet())
    /** معرّفات المنتجات التي عندها صورة بانتظار الرفع (لشارة «بانتظار الرفع»). */
    val pending: StateFlow<Set<String>> = _pending

    private fun root(ctx: Context) = File(ctx.filesDir, "image-queue").apply { mkdirs() }

    fun enqueue(ctx: Context, productId: String, main: ByteArray, thumb: ByteArray, cutout: Boolean) {
        val dir = File(root(ctx), "${System.currentTimeMillis()}-${UUID.randomUUID().toString().take(8)}").apply { mkdirs() }
        File(dir, "main.webp").writeBytes(main)
        File(dir, "thumb.webp").writeBytes(thumb)
        File(dir, "meta").writeText("$productId|$cutout")
        refresh(ctx)
        ImageUploadWorker.schedule(ctx)
    }

    fun items(ctx: Context): List<Item> = root(ctx).listFiles().orEmpty().filter { File(it, "meta").exists() }.sortedBy { it.name }.mapNotNull { d ->
        val (pid, cut) = File(d, "meta").readText().split('|').let { it.getOrNull(0) to it.getOrNull(1) }
        pid?.let { Item(d.name, it, cut == "true", d) }
    }

    fun refresh(ctx: Context) { _pending.value = items(ctx).map { it.productId }.toSet() }

    /** يرفع ما في الطابور بالترتيب. يعيد true إن بقي شيء يستحق إعادة المحاولة (شبكة). خطأ دائم يحذف العنصر. */
    suspend fun flush(ctx: Context, admin: AdminRepository, onDone: (Item) -> Unit = {}, onRejected: (Item, String) -> Unit = { _, _ -> }): Boolean {
        var retry = false
        for (it in items(ctx)) {
            try {
                admin.addImage(it.productId, File(it.dir, "main.webp").readBytes(), File(it.dir, "thumb.webp").readBytes(), it.cutout)
                it.dir.deleteRecursively(); onDone(it)
            } catch (e: ApiException) {
                if (e.status == 0 || e.status >= 500 || e.status == 429) { retry = true; break }
                it.dir.deleteRecursively(); onRejected(it, e.message ?: "رُفضت الصورة")
            }
        }
        refresh(ctx)
        return retry
    }
}

@EntryPoint
@InstallIn(SingletonComponent::class)
interface ImageQueueEntry { fun admin(): AdminRepository }

class ImageUploadWorker(ctx: Context, params: WorkerParameters) : CoroutineWorker(ctx, params) {
    override suspend fun doWork(): Result {
        val admin = EntryPointAccessors.fromApplication(applicationContext, ImageQueueEntry::class.java).admin()
        val ctx = applicationContext
        return runCatching {
            val retry = ImageQueue.flush(ctx, admin,
                onDone = { Notifier.show(ctx, it.id.hashCode(), "رُفعت صورة المنتج", "الصورة صارت ظاهرة لكل المحلات.") },
                onRejected = { it, m -> Notifier.show(ctx, it.id.hashCode(), "لم تُرفع صورة", m) })
            if (retry) Result.retry() else Result.success()
        }.getOrElse { Result.retry() }
    }

    companion object {
        fun schedule(ctx: Context) {
            val req = OneTimeWorkRequestBuilder<ImageUploadWorker>()
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 30, TimeUnit.SECONDS).build()
            WorkManager.getInstance(ctx).enqueueUniqueWork("image-upload", ExistingWorkPolicy.APPEND_OR_REPLACE, req)
        }
    }
}
