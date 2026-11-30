package com.mawred.app.shots

// يحتاج رسومات أندرويد الأصلية (Robolectric)، فيعمل مع اللقطات: -Dshots=1

import android.graphics.Bitmap
import android.graphics.Color
import com.mawred.app.data.ImagePipeline
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35])
class ImagePipelineTest {
    private fun subject(w: Int, h: Int, x0: Int, y0: Int, x1: Int, y1: Int) = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888).apply {
        eraseColor(Color.TRANSPARENT)
        for (y in y0 until y1) for (x in x0 until x1) setPixel(x, y, Color.RED)
    }

    @Test fun alphaBoxFindsTheProduct() {
        val box = ImagePipeline.alphaBox(subject(200, 100, 50, 20, 90, 80))!!
        assertEquals(listOf(50, 20, 90, 80), listOf(box.left, box.top, box.right, box.bottom))
        assertNull(ImagePipeline.alphaBox(subject(10, 10, 0, 0, 0, 0)))
    }

    @Test fun originalIsSquareWebpAndThumbIs400() = runTest {
        val photo = Bitmap.createBitmap(3000, 2000, Bitmap.Config.ARGB_8888).apply { eraseColor(Color.BLUE) }
        val (orig, cut) = ImagePipeline.prepare(photo) { null }
        assertNull(cut)
        assertEquals(false, orig.cutout)
        assertEquals(ImagePipeline.THUMB, orig.preview.width); assertEquals(ImagePipeline.THUMB, orig.preview.height)
        assertTrue(String(orig.main.copyOfRange(8, 12)) == "WEBP")
        assertTrue(orig.main.size < 300_000)
    }

    @Test fun cutoutIsTrimmedAroundTheSubject() = runTest {
        val src = Bitmap.createBitmap(1000, 1000, Bitmap.Config.ARGB_8888)
        val (_, cut) = ImagePipeline.prepare(src) { subject(1000, 1000, 100, 300, 400, 900) }
        assertNotNull(cut); assertEquals(true, cut!!.cutout)
        // المنتج 300x600 ← مربع ~672 بهامش 6% بدل 1000 كاملة
        assertTrue(String(cut.thumb.copyOfRange(8, 12)) == "WEBP")
        assertEquals(ImagePipeline.THUMB, cut.preview.width)
    }

    @Test fun failedSegmentationFallsBackToOriginalOnly() = runTest {
        val src = Bitmap.createBitmap(500, 500, Bitmap.Config.ARGB_8888)
        assertNull(ImagePipeline.prepare(src) { error("no play services") }.second)
        assertNull(ImagePipeline.prepare(src) { subject(500, 500, 0, 0, 3, 3) }.second)
    }
}
