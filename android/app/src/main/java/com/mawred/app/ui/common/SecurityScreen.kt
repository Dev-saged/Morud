package com.mawred.app.ui.common

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.text.selection.SelectionContainer
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.mawred.app.data.api.Api
import com.mawred.app.data.api.ApiException
import com.mawred.app.ui.theme.Mawred
import com.mawred.app.ui.theme.Tabular
import kotlinx.coroutines.launch
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.jsonPrimitive
import kotlinx.serialization.json.put

/** يوفّر عميل الخادم لشاشة الأمان. */
@dagger.hilt.android.lifecycle.HiltViewModel
class SecurityViewModel @javax.inject.Inject constructor(val api: Api, val auth: com.mawred.app.data.auth.AuthRepository) : androidx.lifecycle.ViewModel()

/** أمان الحساب كاملاً: كلمة المرور، الخروج من كل الأجهزة، والتحقق بخطوتين فقط إن شُغّل من إعدادات النظام. */
@Composable
fun AccountSecurity(vm: SecurityViewModel) {
    var available by remember { mutableStateOf(false) }
    androidx.compose.runtime.LaunchedEffect(Unit) {
        available = runCatching { (vm.api.get("/auth/me")["user"] as kotlinx.serialization.json.JsonObject)["mfaAvailable"]?.jsonPrimitive?.content == "true" }.getOrDefault(false)
    }
    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
        ProfilePanel(vm)
        PasswordPanel(vm)
        if (available) SecurityPanel(vm.api)
    }
}

/** بياناتي: الاسم بحرية، والهاتف بكلمة المرور الحالية. */
@Composable
private fun ProfilePanel(vm: SecurityViewModel) {
    val scope = rememberCoroutineScope()
    var loaded by remember { mutableStateOf<kotlinx.serialization.json.JsonObject?>(null) }
    var name by remember { mutableStateOf("") }
    var phone by remember { mutableStateOf("") }
    var cur by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var msg by remember { mutableStateOf<String?>(null) }
    var err by remember { mutableStateOf<String?>(null) }
    androidx.compose.runtime.LaunchedEffect(Unit) {
        runCatching { vm.api.get("/me/profile") }.getOrNull()?.let { loaded = it; name = it.str("displayName"); phone = it.str("phone") }
    }
    val p = loaded ?: return
    val phoneChanged = phone.trim() != p.str("phone")
    val dirty = phoneChanged || name.trim() != p.str("displayName")
    Panel("بياناتي", null) {
        OutlinedTextField(p.str("username"), {}, Modifier.fillMaxWidth(), label = { Text("اسم الدخول") }, singleLine = true, readOnly = true, supportingText = { Text("تغيّره الإدارة عند الحاجة") })
        OutlinedTextField(name, { name = it }, Modifier.fillMaxWidth(), label = { Text("الاسم") }, singleLine = true)
        OutlinedTextField(phone, { phone = it }, Modifier.fillMaxWidth(), label = { Text("الهاتف (اختياري)") }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Phone))
        if (phoneChanged) OutlinedTextField(cur, { cur = it }, Modifier.fillMaxWidth(), label = { Text("كلمة المرور الحالية لتأكيد تغيير الهاتف") }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password), visualTransformation = androidx.compose.ui.text.input.PasswordVisualTransformation())
        PrimaryButton(if (busy) "جارٍ الحفظ…" else "حفظ بياناتي", {
            scope.launch {
                busy = true; err = null; msg = null
                try {
                    val r = vm.api.request("PATCH", "/me/profile", buildJsonObject {
                        put("displayName", name.trim())
                        if (phoneChanged) { if (phone.isBlank()) put("phone", kotlinx.serialization.json.JsonNull) else put("phone", phone.trim()); put("currentPassword", cur) }
                    })
                    loaded = r; name = r.str("displayName"); phone = r.str("phone"); cur = ""
                    msg = if (r.str("phone").isNotBlank() && r["phoneLogin"]?.jsonPrimitive?.content == "false") "حُفظت بياناتك. الهاتف للتواصل فقط ولن يُستخدم للدخول." else "حُفظت بياناتك"
                } catch (e: ApiException) { err = e.message } finally { busy = false }
            }
        }, Modifier.fillMaxWidth(), enabled = !busy && dirty && name.isNotBlank() && (!phoneChanged || cur.isNotEmpty()))
        msg?.let { Text(it, color = Mawred.colors.ok) }
        ErrorText(err)
    }
}

private fun kotlinx.serialization.json.JsonObject.str(k: String) = (this[k] as? kotlinx.serialization.json.JsonPrimitive)?.takeIf { it.isString }?.content.orEmpty()

@Composable
private fun PasswordPanel(vm: SecurityViewModel) {
    val scope = rememberCoroutineScope()
    var cur by remember { mutableStateOf("") }
    var next by remember { mutableStateOf("") }
    var again by remember { mutableStateOf("") }
    var busy by remember { mutableStateOf(false) }
    var msg by remember { mutableStateOf<String?>(null) }
    var err by remember { mutableStateOf<String?>(null) }
    val weak = next.isNotEmpty() && (next.length < 8 || next.none(Char::isDigit) || next.none(Char::isLetter))
    val pw = KeyboardOptions(keyboardType = KeyboardType.Password)
    val hide = androidx.compose.ui.text.input.PasswordVisualTransformation()
    Panel("كلمة المرور", null) {
        OutlinedTextField(cur, { cur = it }, Modifier.fillMaxWidth(), label = { Text("كلمة المرور الحالية") }, singleLine = true, keyboardOptions = pw, visualTransformation = hide)
        OutlinedTextField(next, { next = it }, Modifier.fillMaxWidth(), label = { Text("كلمة المرور الجديدة") }, singleLine = true, keyboardOptions = pw, visualTransformation = hide, isError = weak, supportingText = { if (weak) Text("8 أحرف على الأقل وفيها حرف ورقم") })
        OutlinedTextField(again, { again = it }, Modifier.fillMaxWidth(), label = { Text("تأكيد الجديدة") }, singleLine = true, keyboardOptions = pw, visualTransformation = hide, isError = again.isNotEmpty() && again != next)
        PrimaryButton(if (busy) "جارٍ الحفظ…" else "تغيير كلمة المرور", {
            scope.launch {
                busy = true; err = null; msg = null
                try { vm.auth.changePassword(next, cur); cur = ""; next = ""; again = ""; msg = "تغيّرت كلمة المرور، وخرجت أجهزتك الأخرى" } catch (e: ApiException) { err = e.message } finally { busy = false }
            }
        }, Modifier.fillMaxWidth(), enabled = !busy && cur.isNotEmpty() && next.isNotEmpty() && !weak && again == next)
        msg?.let { Text(it, color = Mawred.colors.ok) }
        ErrorText(err)
        OutlinedButton({ scope.launch { try { vm.auth.logoutAll() } catch (e: ApiException) { err = e.message } } }, Modifier.fillMaxWidth(), enabled = !busy) { Text("الخروج من كل الأجهزة") }
    }
}

/** أمان الحساب: تفعيل التحقق بخطوتين (فتح تطبيق المصادقة مباشرة أو إدخال المفتاح يدوياً) وإيقافه برمز. */
@Composable
fun SecurityPanel(api: Api) {
    val ctx = LocalContext.current
    val scope = rememberCoroutineScope()
    var enabled by remember { mutableStateOf<Boolean?>(null) }
    var setup by remember { mutableStateOf<Pair<String, String>?>(null) }
    var code by remember { mutableStateOf("") }
    var msg by remember { mutableStateOf<String?>(null) }
    var err by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }
    androidx.compose.runtime.LaunchedEffect(Unit) {
        enabled = runCatching { api.get("/auth/me")["user"]!!.let { (it as kotlinx.serialization.json.JsonObject)["mfaEnabled"]?.jsonPrimitive?.content == "true" } }.getOrNull()
    }
    fun act(path: String, ok: String, after: () -> Unit) = scope.launch {
        busy = true; err = null; msg = null
        try { api.post(path, buildJsonObject { put("code", code) }); msg = ok; code = ""; setup = null; after() } catch (e: ApiException) { err = e.message } finally { busy = false }
    }
    Panel("التحقق بخطوتين", when (enabled) { true -> "مفعّل"; false -> "غير مفعّل"; null -> null }) {
        Text("بعد كلمة المرور يُطلب رمز من تطبيق المصادقة (Google Authenticator أو Microsoft Authenticator)، فلا يدخل أحد حتى لو عرف كلمة المرور.", style = MaterialTheme.typography.bodySmall, color = Mawred.colors.mute)
        val codeField: @Composable () -> Unit = {
            OutlinedTextField(code, { v -> code = v.filter(Char::isDigit).take(6) }, Modifier.fillMaxWidth(), label = { Text("رمز التحقق") }, singleLine = true, keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.NumberPassword))
        }
        when {
            enabled == false && setup == null -> PrimaryButton("تفعيل", {
                scope.launch {
                    try { val r = api.post("/auth/mfa/setup", buildJsonObject { }); setup = r["secret"]!!.jsonPrimitive.content to r["uri"]!!.jsonPrimitive.content } catch (e: ApiException) { err = e.message }
                }
            }, Modifier.fillMaxWidth())
            setup != null -> Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text("1. افتح تطبيق المصادقة بالزر، أو أضف حساباً بالمفتاح:", style = MaterialTheme.typography.bodyMedium)
                OutlinedButton({ runCatching { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(setup!!.second))) }.onFailure { err = "ثبّت Google Authenticator أولاً، أو أدخل المفتاح يدوياً" } }, Modifier.fillMaxWidth()) { Text("افتح في تطبيق المصادقة") }
                SelectionContainer { Text(setup!!.first, style = MaterialTheme.typography.titleMedium.merge(Tabular), color = Mawred.colors.ink) }
                Text("2. اكتب الرمز الظاهر في التطبيق:", style = MaterialTheme.typography.bodyMedium)
                codeField()
                PrimaryButton(if (busy) "جارٍ التحقق…" else "تأكيد", { act("/auth/mfa/enable", "فُعّل التحقق بخطوتين") { enabled = true } }, Modifier.fillMaxWidth(), enabled = !busy && code.length == 6)
            }
            enabled == true -> Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Column(Modifier.weight(1f)) { codeField() }
                OutlinedButton({ act("/auth/mfa/disable", "أُوقف التحقق بخطوتين") { enabled = false } }, Modifier.padding(top = 8.dp), enabled = !busy && code.length == 6) { Text("إيقاف") }
            }
        }
        msg?.let { Text(it, color = Mawred.colors.ok) }
        ErrorText(err)
    }
}
