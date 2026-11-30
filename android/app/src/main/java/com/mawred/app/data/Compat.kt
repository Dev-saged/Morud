package com.mawred.app.data

/** فحص التوافق على الجوال (نفس فكرة web/src/lib/compat.ts): حالة واضحة لكل بند وإصلاح بضغطة حين يمكن. */
object Compat {
    enum class Level { OK, WARN, BAD }
    enum class Fix { RETRY, NOTIFICATIONS, BATTERY, UPLOAD }
    data class Check(val id: String, val label: String, val level: Level, val detail: String, val fix: Fix? = null)

    fun server(ok: Boolean?, ms: Long) = when {
        ok == null -> Check("server", "الاتصال بالخادم", Level.BAD, "لا اتصال الآن. طلباتك تُحفظ وتُرسل وحدها لما يرجع النت", Fix.RETRY)
        !ok -> Check("server", "الاتصال بالخادم", Level.BAD, "الخادم ردّ بخطأ، جرّب بعد قليل", Fix.RETRY)
        ms > 3000 -> Check("server", "الاتصال بالخادم", Level.WARN, "يعمل لكن الشبكة بطيئة (${"%.1f".format(ms / 1000.0)} ث)")
        else -> Check("server", "الاتصال بالخادم", Level.OK, "يعمل")
    }

    fun notifications(allowed: Boolean) =
        if (allowed) Check("push", "الإشعارات", Level.OK, "مفعّلة")
        else Check("push", "الإشعارات", Level.WARN, "غير مفعّلة: لن يصلك تنبيه عند تغيّر حالة الطلب", Fix.NOTIFICATIONS)

    fun battery(ignoring: Boolean) =
        if (ignoring) Check("battery", "العمل بالخلفية", Level.OK, "الإرسال والرفع يكملان والتطبيق مغلق")
        else Check("battery", "العمل بالخلفية", Level.WARN, "توفير البطارية قد يؤخر إرسال الطلبات والصور حتى تفتح التطبيق", Fix.BATTERY)

    fun camera(has: Boolean) =
        if (has) Check("camera", "الكاميرا", Level.OK, "متاحة لتصوير المنتجات")
        else Check("camera", "الكاميرا", Level.WARN, "لا كاميرا: الصور تُختار من المعرض")

    fun storage(freeBytes: Long): Check {
        val mb = freeBytes / 1_048_576
        return when {
            mb < 100 -> Check("storage", "مساحة التخزين", Level.BAD, "المتبقي $mb م.ب فقط: احذف ملفات ليعمل الحفظ بلا نت وتنزيل التحديثات")
            mb < 500 -> Check("storage", "مساحة التخزين", Level.WARN, "$mb م.ب متاحة: قد لا تكفي لتنزيل تحديث")
            else -> Check("storage", "مساحة التخزين", Level.OK, if (mb >= 1024) "${"%.1f".format(mb / 1024.0)} غ.ب متاحة" else "$mb م.ب متاحة")
        }
    }

    fun uploads(pending: Int) =
        if (pending == 0) Check("uploads", "صور بانتظار الرفع", Level.OK, "لا شيء معلّق")
        else Check("uploads", "صور بانتظار الرفع", Level.WARN, "$pending بانتظار الشبكة", Fix.UPLOAD)

    fun version(name: String) = Check("version", "الإصدار", Level.OK, name)
}
