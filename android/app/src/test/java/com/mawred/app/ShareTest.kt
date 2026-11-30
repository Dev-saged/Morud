package com.mawred.app

import com.mawred.app.data.Compat
import com.mawred.app.data.Share
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class ShareTest {
    @Test fun waNumberAcceptsLocalFormats() {
        listOf("0597857250", "597857250", "+970597857250", "00970 59 785 7250", "٠٥٩٧٨٥٧٢٥٠").forEach { assertEquals(it, "970597857250", Share.waNumber(it)) }
        assertEquals("972597857250", Share.waNumber("+972597857250"))
        assertNull(Share.waNumber("123")); assertNull(Share.waNumber(null))
    }

    @Test fun messageCarriesTempOnlyAndPrefillLink() {
        val t = Share.message("أبو أحمد", "abod@Morud.ps", "Xy7-kq", "https://m.ps")
        assertTrue(t.contains("Xy7-kq")); assertTrue(t.contains("https://m.ps/?login=abod%40Morud.ps"))
        val p = Share.message(null, "abod", null, "https://m.ps")
        assertTrue(p.contains("شفهياً")); assertFalse(p.contains("المؤقتة"))
        assertTrue(Share.whatsappUrl(p, "0597857250").startsWith("https://wa.me/970597857250?text="))
        assertFalse(Share.loginLink("أبو صالح", "https://m.ps").contains("+"))
    }

    @Test fun compatLevelsAndFixes() {
        assertEquals(Compat.Fix.RETRY, Compat.server(null, 0).fix)
        assertEquals(Compat.Level.WARN, Compat.server(true, 4000).level)
        assertEquals(Compat.Level.OK, Compat.server(true, 200).level)
        assertEquals(Compat.Fix.NOTIFICATIONS, Compat.notifications(false).fix)
        assertEquals(Compat.Fix.BATTERY, Compat.battery(false).fix)
        assertEquals(Compat.Level.BAD, Compat.storage(50L * 1_048_576).level)
        assertTrue(Compat.storage(3L * 1024 * 1_048_576).detail.contains("غ.ب"))
        assertEquals(Compat.Fix.UPLOAD, Compat.uploads(2).fix)
    }
}
