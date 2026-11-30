import { expect, test, type Page } from '@playwright/test';
import { adminUser, catalog, mockBackend, shopUser } from './mock';

/**
 * «لا شيء يغطي شيئاً»: في كل شاشة ونموذج، كل زر أساسي داخل الشاشة، ولا عنصر آخر فوقه
 * (شريط التنقل، الرأس، نافذة التثبيت…)، ولا تمرير أفقي. على iPhone SE وPixel وسطح المكتب، بخط عادي وكبير.
 */
test.describe.configure({ timeout: 120_000 });
test.beforeEach(async ({ page }) => { await page.addInitScript(() => localStorage.setItem('mawred.install.snooze', String(Date.now()))); });

const SIZES = [
  { name: 'iphone-se', width: 375, height: 667 },
  { name: 'desktop', width: 1366, height: 800 },
];

async function check(page: Page, screen: string) {
  await page.waitForTimeout(250);
  const problems = await page.evaluate(() => {
    const out: string[] = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) out.push(`تمرير أفقي ${document.documentElement.scrollWidth}>${innerWidth}`);
    const root: ParentNode = document.querySelector('dialog[open]') ?? document; // النافذة المفتوحة تغطي ما خلفها عمداً
    const buttons = [...root.querySelectorAll<HTMLElement>('.btn.primary, .sticky-actions button, .bottom-nav button')].filter((b) => b.offsetParent !== null && !b.closest('[hidden],[inert]'));
    for (const b of buttons) {
      b.scrollIntoView({ block: 'nearest' });
      b.focus({ preventScroll: true });
      const r = b.getBoundingClientRect();
      const label = (b.textContent || b.getAttribute('aria-label') || '').trim().slice(0, 30);
      if (r.width < 1 || r.height < 1) continue;
      if (r.left < -1 || r.right > innerWidth + 1) { out.push(`«${label}» يخرج أفقياً`); continue; }
      if (r.top < -1 || r.bottom > innerHeight + 1) { out.push(`«${label}» خارج الشاشة عمودياً`); continue; }
      if (r.height < 40 && !b.closest('.bottom-nav')) out.push(`«${label}» أقل من 40px`);
      for (const [x, y] of [[r.left + r.width / 2, r.top + r.height / 2], [r.left + 6, r.top + r.height / 2], [r.right - 6, r.top + r.height / 2]]) {
        const hit = document.elementFromPoint(x!, y!);
        if (hit && hit !== b && !b.contains(hit)) { out.push(`«${label}» مغطّى بـ ${hit.tagName.toLowerCase()}.${(hit as HTMLElement).className}`); break; }
      }
    }
    return out;
  });
  expect(problems, screen).toEqual([]);
}

const login = async (page: Page) => {
  await page.getByLabel('المعرّف').fill('x');
  await page.getByLabel('كلمة المرور', { exact: true }).fill('Secret123');
  await page.getByRole('button', { name: 'دخول' }).click();
};

const admin = { ...adminUser, permissions: ['users.manage', 'roles.manage', 'settings.manage', 'orders.view', 'reports.view', 'shops.view', 'shops.create', 'products.create', 'products.update', 'promotions.manage', 'payments.create', 'accounts.adjust', 'accounts.view'] };
const adminRoutes = {
  'POST /auth/login': () => ({ json: { customToken: 'CT', user: admin } }),
  'GET /dashboard/summary': () => ({ json: { ordersToday: 23, new: 4, review: 2, preparing: 5, ready: 3, overdue: 1, delivering: 6, completed: 9, salesToday: 287435000, collectedToday: 196200000, totalDue: 431870000, activeShops: 38, availableProducts: 130, unavailableProducts: 1, topProducts: [], ordersLast7Days: [1, 2, 3, 4, 5, 6, 7], recent: [] } }),
  'GET /notifications': () => ({ json: { notifications: [], unread: 0 } }),
  'GET /catalog': () => ({ json: { ...catalog, promotions: [], popular: [] } }),
  'GET /admin/roles': () => ({ json: { roles: [{ id: 'orders_employee', label: 'موظف الطلبات', kind: 'staff', home: 'admin.orders', permissions: ['orders.view'] }], permissions: [{ id: 'orders.view', scope: 'staff', label: 'عرض الطلبات' }] } }),
  'GET /admin/users': () => ({ json: { users: [{ uid: 'u1', displayName: 'محمد أبو سلمية', username: 'mo', phone: null, email: null, status: 'active', roles: ['orders_employee'], grant: [], deny: [], lastLoginAt: null }] } }),
  'GET /admin/shops': () => ({ json: { shops: [{ id: 's1', name: 'بقالة النور', ownerName: 'أبو أحمد', phone: '0597857250', city: 'دير البلح', balance: 24750, status: 'active' }] } }),
  'GET /promotions': () => ({ json: { promotions: [] } }),
  'GET /shops/s1/payments': () => ({ json: { payments: [] } }),
  'GET /settings': () => ({ json: { settings: { platformName: 'مورد', workDays: [0, 1], orderIntakeStart: '06:00', orderIntakeEnd: '23:00', deliveryStart: '06:00', deliveryEnd: '23:00', slaWorkingHours: 6, defaultPrepMinutes: 90, holidays: [], paymentMethods: [{ id: 'cash', label: 'نقداً', enabled: true }], creditWarnPercent: 80, backupRetentionDays: 30, mfaFeature: false, supplier: { name: 'مورد' } } } }),
  'GET /orders': () => ({ json: { orders: [] } }),
  'GET /me/profile': () => ({ json: { displayName: 'مدير مورد', username: 'sajed', phone: '0597857250', email: null } }),
};

for (const size of SIZES) for (const big of [false, true]) {
  const tag = `${size.name}${big ? ' · خط كبير' : ''}`;
  test.describe(tag, () => {
    test.use({ viewport: { width: size.width, height: size.height } });
    test.beforeEach(async ({ page }) => { if (big) await page.addInitScript(() => { document.addEventListener('DOMContentLoaded', () => { document.documentElement.style.fontSize = '130%'; }); }); });

    test(`المحل: الرئيسية والسلة والحساب والدعم — ${tag}`, async ({ page }) => {
      await mockBackend(page, shopUser as never, {
        'POST /auth/login': () => ({ json: { customToken: 'CT', user: shopUser } }),
        'GET /catalog': () => ({ json: { ...catalog, promotions: [], popular: [] } }),
        'GET /me/summary': () => ({ json: { area: 'shop', shopName: 'بقالة النور', open: 1, ordersMonth: 3, spendMonth: 45000, spendLast7Days: [0, 0, 9000, 0, 0, 0, 0], due: 0, creditAvailable: 100000, last: null, reorder: [] } }),
        'GET /notifications': () => ({ json: { notifications: [], unread: 0 } }),
        'GET /shops/s1/orders': () => ({ json: { orders: [] } }),
        'GET /support': () => ({ json: { tickets: [] } }),
        'GET /me/profile': () => ({ json: { displayName: 'أبو أحمد', username: 'abadla', phone: '0597857250', email: null } }),
      });
      await page.goto('/');
      await page.getByLabel('المعرّف').waitFor();
      await check(page, 'login');
      await login(page);
      await page.getByRole('button', { name: /تفاصيل/ }).first().waitFor();
      await check(page, 'shop-home');
      await page.getByRole('button', { name: /أضف .* إلى السلة/ }).first().click();
      await page.getByRole('navigation', { name: 'التنقل' }).getByRole('button', { name: /السلة/ }).click();
      await page.getByRole('button', { name: 'تأكيد وإرسال الطلب' }).waitFor();
      await check(page, 'cart');
      await page.getByRole('navigation', { name: 'التنقل' }).getByRole('button', { name: /حسابي/ }).click();
      await page.getByRole('button', { name: 'حفظ بياناتي' }).waitFor();
      await check(page, 'account');
      await page.getByRole('button', { name: /المساعدة والدعم/ }).click();
      await page.getByRole('tab', { name: /تواصل مع الدعم/ }).click();
      await check(page, 'support');
    });

    test(`الإدارة: كل النماذج — ${tag}`, async ({ page }) => {
      await mockBackend(page, admin as never, adminRoutes);
      await page.goto('/');
      await login(page);
      await page.getByRole('heading', { name: 'لوحة المعلومات' }).waitFor();
      await check(page, 'dashboard');
      const go = async (name: string) => { await page.getByRole('button', { name, exact: true }).first().click(); await page.waitForTimeout(200); };
      await go('المستخدمون');
      await page.getByRole('button', { name: /مستخدم جديد/ }).click();
      await page.getByRole('radio', { name: 'أكتبها بنفسي' }).click();
      await check(page, 'user-new');
      await go('المستخدمون');
      await page.getByRole('tab', { name: /الأدوار/ }).click();
      await page.getByRole('button', { name: /موظف الطلبات/ }).first().click();
      await check(page, 'role-edit');
      await go('المحلات');
      await page.getByRole('button', { name: 'محل جديد' }).click();
      await check(page, 'shop-new');
      await go('المنتجات');
      await page.getByRole('button', { name: 'منتج جديد' }).click();
      await check(page, 'product-new');
      await go('العروض');
      await page.getByRole('button', { name: /عرض جديد/ }).click();
      await check(page, 'promo-new');
      await go('المالية');
      await check(page, 'finance');
      await go('الإعدادات');
      await check(page, 'settings');
      await go('أمان حسابي');
      await check(page, 'security');
    });
  });
}

test('رابط بطاقة الدخول يملأ المعرّف ثم يختفي من العنوان', async ({ page }) => {
  await mockBackend(page, shopUser as never, {});
  await page.goto('/?login=abod%40Morud.ps');
  await expect(page.getByLabel('المعرّف')).toHaveValue('abod@Morud.ps');
  expect(new URL(page.url()).searchParams.get('login')).toBeNull();
});

for (const s of SIZES) {
  test(`بعد الإنشاء: بطاقة النتيجة وبطاقة الدخول وفحص التوافق — ${s.name}`, async ({ page }) => {
    await page.setViewportSize(s);
    await mockBackend(page, admin as never, { ...adminRoutes, 'POST /admin/users': () => ({ status: 201, json: { uid: 'u9', tempPassword: 'Kq7-mz4P', phoneLogin: true, mustChangePassword: true } }) });
    await page.goto('/');
    await login(page);
    await page.getByRole('heading', { name: 'لوحة المعلومات' }).waitFor();
    await page.getByRole('button', { name: 'المستخدمون', exact: true }).first().click();
    await page.getByRole('button', { name: /مستخدم جديد/ }).click();
    await page.getByLabel('الاسم').fill('سامر الهندي');
    await page.getByLabel(/^اسم الدخول/).fill('samer');
    await page.getByLabel(/^الهاتف/).fill('0597857250');
    await page.getByRole('button', { name: /موظف الطلبات/ }).click();
    await page.getByRole('button', { name: 'إنشاء الحساب' }).click();
    await page.getByText('تم إنشاء الحساب').waitFor();
    await check(page, 'created');
    await page.screenshot({ path: `test-results/review-created-${s.name}.png`, fullPage: true });
    await page.getByRole('button', { name: /بطاقة دخول/ }).click();
    await expect(page.getByRole('img', { name: /رمز QR/ })).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'بطاقة الدخول' })).not.toContainText('Kq7-mz4P');
    await check(page, 'login-card');
    await page.screenshot({ path: `test-results/review-card-${s.name}.png` });
    await page.getByRole('button', { name: 'إغلاق' }).click();
    await page.getByRole('button', { name: 'تم' }).click();
    await page.getByRole('button', { name: 'أمان حسابي', exact: true }).first().click();
    await page.getByText(/كل شيء جاهز|انتباهك/).waitFor();
    await check(page, 'compat');
    await page.locator('.compat').screenshot({ path: `test-results/review-compat-${s.name}.png` });
  });
}
