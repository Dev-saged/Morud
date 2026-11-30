package com.mawred.app.ui.common

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.isImeVisible
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListScope
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.mawred.app.ui.Icons
import com.mawred.app.ui.theme.Mawred
import java.security.SecureRandom

/**
 * هيكل كل نموذج: محتوى قابل للتمرير + شريط إجراء ثابت في الأسفل فوق الكيبورد وشريط التنقل دائماً.
 * الأخطاء تظهر بجانب الزر لا في أعلى الشاشة. bottomInset = ارتفاع شريط التنقل السفلي للتطبيق.
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun FormScaffold(
    bottomInset: Dp,
    error: String? = null,
    info: String? = null,
    state: LazyListState = rememberLazyListState(),
    actions: @Composable ColumnScope.() -> Unit,
    content: LazyListScope.() -> Unit,
) {
    val ime = WindowInsets.isImeVisible
    Column(Modifier.fillMaxSize().imePadding()) {
        LazyColumn(Modifier.weight(1f).fillMaxWidth(), state = state, contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 24.dp), verticalArrangement = Arrangement.spacedBy(12.dp), content = content)
        Surface(color = Mawred.colors.surface, shadowElevation = 10.dp, modifier = Modifier.fillMaxWidth().testTag("form-actions")) {
            Column(Modifier.padding(start = 16.dp, end = 16.dp, top = 10.dp, bottom = (if (ime) 0.dp else bottomInset) + 10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                error?.let { Text(it, color = Mawred.colors.danger, style = MaterialTheme.typography.bodyMedium) }
                info?.let { Text(it, color = Mawred.colors.ok, style = MaterialTheme.typography.bodyMedium) }
                actions()
            }
        }
    }
}

/** خيار كلمة المرور عند إنشاء حساب. */
data class PwChoice(val manual: Boolean = false, val password: String = "", val mustChange: Boolean = true) {
    val rules get() = listOf(Pair(password.length >= 8, "8 أحرف على الأقل"), Pair(password.any { it.isLetter() }, "حرف واحد على الأقل"), Pair(password.any { it.isDigit() }, "رقم واحد على الأقل"))
    val valid get() = !manual || rules.all { it.first }
}

private fun suggestPassword(): String {
    val r = SecureRandom()
    val a = "abcdefghjkmnpqrstuvwxyz"
    val w = (1..5).map { a[r.nextInt(a.length)] }.joinToString("")
    return w.replaceFirstChar { it.uppercase() } + (1000 + r.nextInt(9000))
}

@Composable
fun PasswordChoiceField(value: PwChoice, onChange: (PwChoice) -> Unit) {
    var show by rememberSaveable { mutableStateOf(false) }
    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
        SingleChoiceSegmentedButtonRow(Modifier.fillMaxWidth()) {
            SegmentedButton(!value.manual, { onChange(value.copy(manual = false)) }, SegmentedButtonDefaults.itemShape(0, 2)) { Text("مؤقتة تلقائية") }
            SegmentedButton(value.manual, { onChange(value.copy(manual = true)) }, SegmentedButtonDefaults.itemShape(1, 2)) { Text("أكتبها بنفسي") }
        }
        if (!value.manual) Text("تظهر كلمة عشوائية مرة واحدة بعد الإنشاء، ويُطلب منه تغييرها عند أول دخول.", style = MaterialTheme.typography.bodySmall, color = Mawred.colors.mute)
        else {
            OutlinedTextField(
                value.password, { onChange(value.copy(password = it)) }, Modifier.fillMaxWidth(), label = { Text("كلمة المرور") }, singleLine = true,
                visualTransformation = if (show) VisualTransformation.None else PasswordVisualTransformation(),
                keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Password),
                textStyle = MaterialTheme.typography.bodyLarge.copy(textDirection = TextDirection.Ltr),
                trailingIcon = { IconButton({ show = !show }) { Icon(if (show) Icons.eyeOff else Icons.eye, if (show) "إخفاء كلمة المرور" else "إظهار كلمة المرور") } },
            )
            Row(horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                value.rules.forEach { (ok, label) ->
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(if (ok) Icons.check else Icons.close, null, Modifier.size(14.dp), tint = if (ok) Mawred.colors.ok else Mawred.colors.mute)
                        Text(" $label", style = MaterialTheme.typography.bodySmall, color = if (ok) Mawred.colors.ok else Mawred.colors.mute)
                    }
                }
            }
            OutlinedButton({ onChange(value.copy(password = suggestPassword())); show = true }) { Icon(Icons.sparkle, null, Modifier.size(16.dp)); Text("  اقترح كلمة") }
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Text("يغيّرها عند أول دخول", style = MaterialTheme.typography.titleSmall, color = Mawred.colors.ink)
                    Text("مستحسن: لا يبقى أحد غيره يعرف كلمته", style = MaterialTheme.typography.bodySmall, color = Mawred.colors.mute)
                }
                Switch(value.mustChange, { onChange(value.copy(mustChange = it)) })
            }
        }
    }
}

/** أسماء دخول متاحة يقترحها الخادم عند التعارض. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun UsernameSuggestions(items: List<String>, pick: (String) -> Unit) {
    if (items.isEmpty()) return
    FlowRow(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
        Text("متاح:", style = MaterialTheme.typography.bodySmall, color = Mawred.colors.mute, modifier = Modifier.align(Alignment.CenterVertically))
        items.forEach { s -> AssistChip({ pick(s) }, { Text(s) }) }
    }
}

data class CreatedAccount(val username: String, val tempPassword: String?, val phone: String?, val phoneLogin: Boolean, val manual: Boolean, val mustChange: Boolean, val name: String? = null)

/** بطاقة نجاح الإنشاء: اسم الدخول، الكلمة المؤقتة مرة واحدة، وملاحظة الهاتف. */
@Composable
fun CreatedCard(c: CreatedAccount, title: String, bottomInset: Dp, extra: @Composable ColumnScope.() -> Unit = {}, done: () -> Unit) {
    val clip = LocalClipboardManager.current
    FormScaffold(bottomInset, actions = { PrimaryButton("تم", done) }) {
        item {
            Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Box(Modifier.size(64.dp).background(Mawred.colors.ok.copy(alpha = .14f), RoundedCornerShape(50)), contentAlignment = Alignment.Center) { Icon(Icons.check, null, Modifier.size(36.dp), tint = Mawred.colors.ok) }
                Text(title, style = MaterialTheme.typography.titleLarge, color = Mawred.colors.ink)
            }
        }
        item { CredRow("اسم الدخول", c.username) { clip.setText(AnnotatedString(c.username)) } }
        c.tempPassword?.let { t -> item { CredRow("كلمة المرور المؤقتة", t) { clip.setText(AnnotatedString(t)) } } }
        item {
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                if (c.tempPassword != null) Text("تظهر مرة واحدة فقط، ويُطلب تغييرها عند أول دخول.", style = MaterialTheme.typography.bodySmall, color = Mawred.colors.mute)
                if (c.manual) Text(if (c.mustChange) "الكلمة التي اخترتها مؤقتة: سيُطلب منه تغييرها عند أول دخول." else "الكلمة التي اخترتها دائمة: أبلغه بها بنفسك.", style = MaterialTheme.typography.bodySmall, color = Mawred.colors.mute)
                if (!c.phone.isNullOrBlank() && !c.phoneLogin) Notice("الهاتف حُفظ للتواصل، ولن يُستخدم للدخول لأنه مسجّل لحساب آخر أو بصيغة غير معروفة. يدخل باسم المستخدم.")
                ShareCredentials(c.name, c.username, c.tempPassword, c.phone)
                extra()
            }
        }
    }
}

@Composable
private fun CredRow(label: String, value: String, copy: () -> Unit) {
    Row(Modifier.fillMaxWidth().border(1.dp, Mawred.colors.line, RoundedCornerShape(14.dp)).padding(start = 14.dp, end = 4.dp, top = 6.dp, bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
        Column(Modifier.weight(1f)) {
            Text(label, style = MaterialTheme.typography.bodySmall, color = Mawred.colors.mute)
            Text(value, style = MaterialTheme.typography.titleMedium, color = Mawred.colors.ink)
        }
        IconButton(copy) { Icon(Icons.copy, "نسخ $label") }
    }
}


/** بعد الإنشاء أو إعادة التعيين: واتساب إلى رقمه (أو أي تطبيق)، بلا الكلمة الدائمة أبداً. */
@Composable
fun ShareCredentials(name: String?, username: String, tempPassword: String?, phone: String?) {
    val ctx = androidx.compose.ui.platform.LocalContext.current
    val text = com.mawred.app.data.Share.message(name, username, tempPassword)
    Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
            androidx.compose.material3.OutlinedButton({ com.mawred.app.data.Share.sendWhatsapp(ctx, text, phone) }, Modifier.weight(1f).heightIn(min = 48.dp)) { Icon(Icons.whatsapp, null, Modifier.size(18.dp)); Text("  واتساب") }
            androidx.compose.material3.OutlinedButton({ com.mawred.app.data.Share.shareText(ctx, text) }, Modifier.weight(1f).heightIn(min = 48.dp)) { Icon(Icons.share, null, Modifier.size(18.dp)); Text("  مشاركة") }
        }
        if (tempPassword == null) Text("الرسالة بلا كلمة مرور: أبلغه بها شفهياً.", style = MaterialTheme.typography.bodySmall, color = Mawred.colors.mute)
    }
}
