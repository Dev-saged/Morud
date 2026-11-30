package com.mawred.app.shots

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import com.github.takahirom.roborazzi.captureRoboImage
import com.mawred.app.data.api.Api
import com.mawred.app.ui.admin.AdminVm
import com.mawred.app.ui.admin.TeamSection
import com.mawred.app.ui.theme.Mawred
import com.mawred.app.ui.theme.MawredTheme
import okhttp3.OkHttpClient
import okhttp3.mockwebserver.Dispatcher
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import okhttp3.mockwebserver.RecordedRequest
import org.junit.After
import org.junit.Assert.assertTrue
import org.junit.Assume.assumeTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * «لا شيء يغطي شيئاً» على أندرويد: شاشة صغيرة 360×640 وخط النظام 1.3، وشريط تنقل سفلي حقيقي الارتفاع فوق المحتوى.
 * زر الإجراء في نموذج المستخدم الجديد يجب أن يكون ظاهراً بالكامل فوق الشريط.
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w360dp-h640dp-xhdpi", fontScale = 1.3f)
class FormLayoutShot {
    @get:Rule val rule = createComposeRule()
    private val server = MockWebServer()
    @After fun stop() = server.shutdown()

    @Test fun newUserActionAboveBottomNav() {
        assumeTrue(System.getProperty("shots") == "1")
        server.dispatcher = object : Dispatcher() {
            override fun dispatch(request: RecordedRequest) = when (request.path!!.substringBefore('?')) {
                "/admin/roles" -> MockResponse().setBody("""{"roles":[{"id":"orders_employee","label":"موظف الطلبات","kind":"staff","home":"admin.orders","permissions":["orders.view"]}],"permissions":[{"id":"orders.view","label":"عرض الطلبات","scope":"staff"}]}""")
                "/admin/users" -> MockResponse().setBody("""{"users":[]}""")
                else -> MockResponse().setResponseCode(404).setBody("""{"error":{"code":"NOT_FOUND","message":"x"}}""")
            }
        }
        server.start()
        val vm = AdminVm(Api(OkHttpClient(), { server.url("").toString().trimEnd('/') }) { "t" })
        val nav = 80.dp
        rule.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                MawredTheme(dark = false) {
                    Box(Modifier.fillMaxSize().background(Mawred.colors.surface)) {
                        TeamSection(vm, true, PaddingValues(16.dp, 8.dp, 16.dp, nav + 16.dp))
                        Box(Modifier.align(Alignment.BottomCenter).fillMaxWidth().height(nav).background(Color(0xCC0B1533)))
                    }
                }
            }
        }
        rule.waitUntil(5000) { server.requestCount >= 2 }
        Thread.sleep(500); rule.mainClock.advanceTimeBy(800); rule.waitForIdle()
        rule.onAllNodes(hasText("مستخدم جديد") and hasClickAction())[0].performClick()
        rule.mainClock.advanceTimeBy(600); rule.waitForIdle()
        rule.onRoot().captureRoboImage("build/shots/layout-user-new-small.png")
        val root = rule.onRoot().getBoundsInRoot()
        val btn = rule.onAllNodes(hasText("إنشاء الحساب") and hasClickAction())[0].getBoundsInRoot()
        assertTrue("الزر تحت شريط التنقل: ${btn.bottom} > ${root.bottom - nav}", btn.bottom <= root.bottom - nav)
        assertTrue("الزر خارج الشاشة من الأعلى", btn.top >= root.top)
        assertTrue("الزر أقصر من 48dp", btn.bottom - btn.top >= 48.dp)
    }
}
