import { describe, expect, it } from 'vitest';
import { ALL_ROUTES } from '../src/api/routes';
import { phoneKey, usernameKey } from '../src/domain/permissions';
import { addUser, world, type World } from './helpers';

const H = () => ({ 'idempotency-key': crypto.randomUUID().replace(/-/g, '') });
function staff() {
  const w = world(ALL_ROUTES);
  addUser(w, 'own', { username: 'owner', roles: ['super_admin'] });
  return w;
}
const T = (w: World, uid: string) => w.tokenFor(uid);
const create = (w: World, body: Record<string, unknown>) => w.call('POST', '/admin/users', { token: T(w, 'own'), headers: H(), body: { displayName: 'موظف', roles: ['orders_employee'], password: 'Gaza2026x', mustChange: false, ...body } });
const login = (w: World, identifier: string, password = 'Gaza2026x') => w.call('POST', '/auth/login', { body: { identifier, password } });

/** v1.1.0 — الهوية: اسم مستخدم حر، هاتف اختياري بأي صيغة، كلمة تختارها الإدارة، تعديل لاحق. */
describe('الهوية والحسابات', () => {
  it('اسم مستخدم فيه @ يُقبل كاسم مستخدم ويدخل به', async () => {
    const w = staff();
    const r = await create(w, { username: 'abod@Morud.ps' });
    expect(r.status).toBe(201);
    expect((await login(w, 'abod@morud.ps')).body.user.uid).toBe(r.body.uid);
    expect((await login(w, 'ABOD@Morud.ps')).body.user.uid).toBe(r.body.uid);
  });

  it('اسم مستخدم عربي بمسافة، والدخول يتسامح مع الهمزة والتاء والأرقام العربية', async () => {
    const w = staff();
    const r = await create(w, { username: 'أبو صالح ٢' });
    expect(r.status).toBe(201);
    expect((await w.db.get(`users/${r.body.uid}`))!.data.username).toBe('أبو صالح ٢');
    expect((await login(w, 'ابو  صالح 2')).body.user.uid).toBe(r.body.uid);
    expect(usernameKey('مكتبة الأمانة')).toBe(usernameKey('مكتبه الامانه'));
  });

  it('0597857250 بكل صيغه، والهاتف المكرر يُحفظ ولا يمنع إنشاء الحساب', async () => {
    for (const p of ['0597857250', '597857250', '+970 59 785 7250', '00972597857250', '٠٥٩٧٨٥٧٢٥٠', '059-785-7250']) expect(phoneKey(p), p).toBe('p:0597857250');
    const w = staff();
    const a = await create(w, { username: 'first', phone: '0597857250' });
    expect(a.body.phoneLogin).toBe(true);
    const b = await create(w, { username: 'second', phone: '+970597857250' });
    expect(b.status).toBe(201);
    expect(b.body.phoneLogin).toBe(false);
    expect((await w.db.get(`users/${b.body.uid}`))!.data.phone).toBe('0597857250');
    expect((await login(w, '0597857250')).body.user.uid).toBe(a.body.uid);
    expect((await login(w, 'second')).body.user.uid).toBe(b.body.uid);
  });

  it('الهاتف اختياري، وأي نص فيه يُحفظ للتواصل', async () => {
    const w = staff();
    expect((await create(w, { username: 'nophone' })).status).toBe(201);
    const odd = await create(w, { username: 'intl', phone: '+44 20 7946 0958' });
    expect(odd.status).toBe(201);
    expect((await w.db.get(`users/${odd.body.uid}`))!.data.phone).toBe('+44 20 7946 0958');
  });

  it('اسم مستخدم يطابق هاتف حساب آخر يُرفض مع اقتراحات بديلة', async () => {
    const w = staff();
    await create(w, { username: 'shop1', phone: '0599111222' });
    const r = await create(w, { username: '0599111222' });
    expect(r.body.error.code).toBe('CONFLICT');
    const dup = await create(w, { username: 'Shop1' });
    expect(dup.body.error.details.field).toBe('username');
    expect(dup.body.error.details.suggestions.length).toBeGreaterThan(0);
  });

  it('تعديل اسم المستخدم والهاتف لاحقاً ينقل مفاتيح الدخول ويبطل القديمة', async () => {
    const w = staff();
    const r = await create(w, { username: 'oldname', phone: '0599333444' });
    const p = await w.call('PATCH', `/admin/users/${r.body.uid}`, { token: T(w, 'own'), body: { username: 'اسم جديد', phone: '0599555666' } });
    expect(p.status).toBe(200);
    expect((await login(w, 'اسم جديد')).body.user.uid).toBe(r.body.uid);
    expect((await login(w, '0599555666')).body.user.uid).toBe(r.body.uid);
    expect((await login(w, 'oldname')).body.error.code).toBe('INVALID_CREDENTIALS');
    expect((await login(w, '0599333444')).body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('حذف هاتف مكرر لا يمس مفتاح الحساب الذي يملكه', async () => {
    const w = staff();
    const a = await create(w, { username: 'owner1', phone: '0599777888' });
    const b = await create(w, { username: 'owner2', phone: '0599777888' });
    await w.call('PATCH', `/admin/users/${b.body.uid}`, { token: T(w, 'own'), body: { phone: null } });
    expect((await login(w, '0599777888')).body.user.uid).toBe(a.body.uid);
  });

  it('محل جديد بلا هاتف، وبكلمة مرور يختارها المدير', async () => {
    const w = staff();
    const r = await w.call('POST', '/admin/shops', { token: T(w, 'own'), headers: H(), body: { name: 'بقالة النور', ownerName: 'أبو أحمد', region: 'الوسطى', city: 'دير البلح', address: 'شارع صلاح الدين', owner: { username: 'النور', password: 'Noor2026x' } } });
    expect(r.status).toBe(201);
    const l = await login(w, 'النور', 'Noor2026x');
    expect(l.body.user.mustChangePassword).toBe(true);
  });

  it('الحسابات القديمة تدخل كما كانت', async () => {
    const w = staff();
    addUser(w, 'legacy', { username: 'abu_ali.2', roles: ['orders_employee'], phone: '0599123456' });
    const u = await w.db.get('users/legacy');
    expect(u).not.toBeNull();
    expect(await w.db.get('logins/u:abu_ali.2')).not.toBeNull();
  });
});

describe('بياناتي', () => {
  it('المستخدم يغيّر اسمه بحرية، وهاتفه بكلمة المرور الحالية فقط', async () => {
    const w = staff();
    const r = await create(w, { username: 'self', phone: '0599000001' });
    const tok = w.tokenFor(r.body.uid);
    expect((await w.call('PATCH', '/me/profile', { token: tok, body: { displayName: 'سماح الشوا' } })).body.displayName).toBe('سماح الشوا');
    expect((await w.call('PATCH', '/me/profile', { token: tok, body: { phone: '0599000002' } })).body.error.details.field).toBe('currentPassword');
    const ok = await w.call('PATCH', '/me/profile', { token: tok, body: { phone: '0599000002', currentPassword: 'Gaza2026x' } });
    expect(ok.body.phone).toBe('0599000002');
    expect((await login(w, '0599000002')).body.user.uid).toBe(r.body.uid);
    expect((await login(w, '0599000001')).body.error.code).toBe('INVALID_CREDENTIALS');
    expect((await w.call('GET', '/me/profile', { token: tok })).body).toMatchObject({ displayName: 'سماح الشوا', username: 'self', phone: '0599000002' });
  });
});
