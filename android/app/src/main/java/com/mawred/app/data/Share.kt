package com.mawred.app.data

import android.content.Context
import android.content.Intent
import android.net.Uri
import com.mawred.app.BrandConfig
import java.net.URLEncoder

/** مشاركة بيانات الدخول (نفس قواعد web/src/lib/share.ts): الكلمة المؤقتة فقط، والدائمة تُبلَّغ شفهياً. */
object Share {
    fun loginLink(username: String, origin: String = BrandConfig.WEB_URL) = "$origin/?login=${URLEncoder.encode(username, "UTF-8").replace("+", "%20")}"

    fun waNumber(phone: String?): String? {
        if (phone.isNullOrBlank()) return null
        val d = phone.map { c -> when (c) { in '٠'..'٩' -> '0' + (c - '٠'); in '۰'..'۹' -> '0' + (c - '۰'); else -> c } }.filter { it.isDigit() }.joinToString("")
        Regex("^(?:00)?(970|972)(5\\d{8})$").find(d)?.let { return it.groupValues[1] + it.groupValues[2] }
        Regex("^0?(5\\d{8})$").find(d)?.let { return "970" + it.groupValues[1] }
        return null
    }

    fun message(name: String?, username: String, tempPassword: String?, origin: String = BrandConfig.WEB_URL) = listOf(
        if (!name.isNullOrBlank()) "أهلاً $name، هذا حسابك على مورد." else "هذا حسابك على مورد.",
        "اسم الدخول: $username",
        if (tempPassword != null) "كلمة المرور المؤقتة: $tempPassword\nسيطلب منك التطبيق تغييرها عند أول دخول." else "كلمة المرور سأبلغك بها شفهياً.",
        "ادخل من هنا: ${loginLink(username, origin)}",
    ).joinToString("\n")

    fun whatsappUrl(text: String, phone: String?) = "https://wa.me/${waNumber(phone).orEmpty()}?text=${URLEncoder.encode(text, "UTF-8").replace("+", "%20")}"

    /** واتساب مباشرة إلى رقمه، وإن لم يكن واتساب مثبتاً فقائمة المشاركة العادية. */
    fun sendWhatsapp(ctx: Context, text: String, phone: String?) {
        val wa = Intent(Intent.ACTION_VIEW, Uri.parse(whatsappUrl(text, phone))).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        runCatching { ctx.startActivity(wa) }.onFailure { shareText(ctx, text) }
    }

    fun shareText(ctx: Context, text: String) {
        val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text)
        ctx.startActivity(Intent.createChooser(send, "إرسال بيانات الدخول").addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
    }
}
