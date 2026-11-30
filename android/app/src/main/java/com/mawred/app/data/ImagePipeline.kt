package com.mawred.app.data

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Color
import android.graphics.ImageDecoder
import android.graphics.Matrix
import android.graphics.Paint
import android.graphics.Rect
import android.media.ExifInterface
import android.net.Uri
import android.os.Build
import java.io.ByteArrayOutputStream

/**
 * سلسلة صور المنتجات على الجهاز (نفس قواعد web/src/lib/imagePipeline.ts):
 * تصحيح الاتجاه ← مربع حول المنتج ← تصغير ← تفريغ اختياري ← WebP ← مصغّرة 400.
 */
object ImagePipeline {
    const val MAIN = 1600
    const val THUMB = 400

    class Variant(val main: ByteArray, val thumb: ByteArray, val cutout: Boolean, val preview: Bitmap) { val bytes get() = main.size + thumb.size }

    /** يفك الصورة مع اتجاه الكاميرا، مصغّرة مبكراً لتوفير الذاكرة على الأجهزة المتوسطة. */
    fun decode(ctx: Context, uri: Uri, max: Int = 2000): Bitmap {
        if (Build.VERSION.SDK_INT >= 28) {
            return ImageDecoder.decodeBitmap(ImageDecoder.createSource(ctx.contentResolver, uri)) { dec, info, _ ->
                dec.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
                dec.isMutableRequired = true
                val s = info.size
                val k = minOf(1f, max.toFloat() / maxOf(s.width, s.height))
                if (k < 1f) dec.setTargetSize((s.width * k).toInt().coerceAtLeast(1), (s.height * k).toInt().coerceAtLeast(1))
            }
        }
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        ctx.contentResolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it, null, bounds) }
        var sample = 1
        while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= max) sample *= 2
        val bmp = ctx.contentResolver.openInputStream(uri)!!.use { BitmapFactory.decodeStream(it, null, BitmapFactory.Options().apply { inSampleSize = sample; inMutable = true }) }!!
        val rot = ctx.contentResolver.openInputStream(uri)!!.use {
            when (ExifInterface(it).getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
                ExifInterface.ORIENTATION_ROTATE_90 -> 90f; ExifInterface.ORIENTATION_ROTATE_180 -> 180f; ExifInterface.ORIENTATION_ROTATE_270 -> 270f; else -> 0f
            }
        }
        return if (rot == 0f) bmp else Bitmap.createBitmap(bmp, 0, 0, bmp.width, bmp.height, Matrix().apply { postRotate(rot) }, true)
    }

    /** مربع من الوسط على خلفية بيضاء. */
    fun centerSquare(b: Bitmap): Bitmap {
        val side = minOf(b.width, b.height)
        val out = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888)
        Canvas(out).apply { drawColor(Color.WHITE); drawBitmap(b, Rect((b.width - side) / 2, (b.height - side) / 2, (b.width + side) / 2, (b.height + side) / 2), Rect(0, 0, side, side), Paint(Paint.FILTER_BITMAP_FLAG)) }
        return out
    }

    /** صندوق المحتوى غير الشفاف. */
    fun alphaBox(b: Bitmap, min: Int = 16): Rect? {
        val w = b.width; val h = b.height
        val px = IntArray(w * h).also { b.getPixels(it, 0, w, 0, 0, w, h) }
        var x0 = w; var y0 = h; var x1 = -1; var y1 = -1
        for (y in 0 until h) for (x in 0 until w) if ((px[y * w + x] ushr 24) > min) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y }
        return if (x1 < 0) null else Rect(x0, y0, x1 + 1, y1 + 1)
    }

    /** مربع شفاف يحتوي المنتج المفرّغ بهامش 6%. */
    fun squareAround(fg: Bitmap, box: Rect, pad: Float = 0.06f): Bitmap {
        val side = minOf(maxOf(fg.width, fg.height), (maxOf(box.width(), box.height()) * (1 + pad * 2)).toInt())
        val out = Bitmap.createBitmap(side, side, Bitmap.Config.ARGB_8888)
        val left = (side - box.width()) / 2f; val top = (side - box.height()) / 2f
        Canvas(out).drawBitmap(fg, box, android.graphics.RectF(left, top, left + box.width(), top + box.height()), Paint(Paint.FILTER_BITMAP_FLAG))
        return out
    }

    @Suppress("DEPRECATION")
    fun encode(b: Bitmap, alpha: Boolean, quality: Int = 82): ByteArray = ByteArrayOutputStream().use { out ->
        val fmt = if (Build.VERSION.SDK_INT >= 30) Bitmap.CompressFormat.WEBP_LOSSY else Bitmap.CompressFormat.WEBP
        b.compress(fmt, quality, out)
        out.toByteArray()
    }

    private fun finish(square: Bitmap, alpha: Boolean): Variant {
        val main = if (square.width > MAIN) Bitmap.createScaledBitmap(square, MAIN, MAIN, true) else square
        val stamped = Watermark.stamp(main.copy(Bitmap.Config.ARGB_8888, true))
        val thumb = Bitmap.createScaledBitmap(stamped, THUMB, THUMB, true)
        return Variant(encode(stamped, alpha), encode(thumb, alpha), alpha, thumb)
    }

    /** الأصلية دائماً، والمفرّغة إن نجح التفريغ على الجهاز (null حين لا تتوفر خدمات جوجل أو لا منتج واضح). */
    suspend fun prepare(src: Bitmap, segment: suspend (Bitmap) -> Bitmap?): Pair<Variant, Variant?> {
        val original = finish(centerSquare(src), false)
        val fg = runCatching { segment(src) }.getOrNull()
        val box = fg?.let { alphaBox(it) }
        val cut = if (fg != null && box != null && box.width() * box.height() > src.width * src.height / 50) finish(squareAround(fg, box), true) else null
        return original to cut
    }
}
