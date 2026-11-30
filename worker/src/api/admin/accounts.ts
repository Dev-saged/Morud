import { effectivePermissions, emailKey, passwordProblem, phoneKey, ruleClaims, usernameKey, type RoleDef } from '../../domain/permissions';
import type { Data, Write } from '../../infra/db';
import { auditWrite, extraPermissions, idempotencySlot, loadRoles, type AuthUser, type Ctx } from '../context';
import { ConflictError } from '../../infra/db';
import { cleanText, fail } from '../http';

export interface AccountInput {
  displayName: string;
  username: string;
  phone: string | null;
  email: string | null;
  roles: string[];
  grant: string[];
  deny: string[];
  shopIds: string[];
  expiresAt: number | null;
  password?: string;
  /** حين تختار الإدارة الكلمة: هل يُجبر على تغييرها عند أول دخول (افتراضياً نعم). */
  mustChange?: boolean;
}

const ALPHABET = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789';

/** كلمة مرور مؤقتة عشوائية (10 أحرف، حرف ورقم) تُعرض مرة واحدة فقط. */
export function tempPassword(): string {
  for (;;) {
    const bytes = crypto.getRandomValues(new Uint8Array(10));
    const pw = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
    if (!passwordProblem(pw)) return pw;
  }
}

function strList(v: unknown, field: string, max = 50): string[] {
  if (v === undefined || v === null) return [];
  if (!Array.isArray(v) || v.length > max || v.some((x) => typeof x !== 'string' || x.length > 80)) throw fail('VALIDATION', `الحقل «${field}» غير صالح`, { field });
  return [...new Set(v as string[])];
}

export function parseAccount(body: Data, partial = false): Partial<AccountInput> {
  const out: Partial<AccountInput> = {};
  if (!partial || body.displayName !== undefined) out.displayName = cleanText(body.displayName, 80, 'الاسم');
  if (!partial || body.username !== undefined) {
    const u = cleanText(body.username, 64, 'اسم المستخدم').replace(/\s+/g, ' ');
    if (!usernameKey(u)) throw fail('VALIDATION', 'اسم المستخدم من 3 إلى 64 حرفاً (عربي أو إنجليزي أو أرقام أو رموز مثل @ . _ -)، بلا /', { field: 'username' });
    out.username = u;
  }
  if (!partial || body.phone !== undefined) {
    // الهاتف اختياري ويُحفظ كما كُتب؛ يُستخدم للدخول فقط إن كان مفهوماً وغير مستخدم لحساب آخر
    const p = cleanText(body.phone, 30, 'الهاتف', false).replace(/\s+/g, ' ');
    const k = phoneKey(p);
    out.phone = p ? (k ? k.slice(2) : p) : null;
  }
  if (!partial || body.email !== undefined) {
    const e = cleanText(body.email, 120, 'البريد', false).toLowerCase();
    if (e && !emailKey(e)) throw fail('VALIDATION', 'البريد الإلكتروني غير صالح', { field: 'email' });
    out.email = e || null;
  }
  if (!partial || body.roles !== undefined) out.roles = strList(body.roles, 'الأدوار', 10);
  if (!partial || body.grant !== undefined) out.grant = strList(body.grant, 'المنح');
  if (!partial || body.deny !== undefined) out.deny = strList(body.deny, 'الحجب');
  if (!partial || body.shopIds !== undefined) out.shopIds = strList(body.shopIds, 'المحلات', 20);
  if (!partial || body.expiresAt !== undefined) {
    const x = body.expiresAt;
    if (x !== null && x !== undefined && (!Number.isSafeInteger(x) || (x as number) <= 0)) throw fail('VALIDATION', 'تاريخ الانتهاء غير صالح', { field: 'expiresAt' });
    out.expiresAt = (x as number | null | undefined) ?? null;
  }
  if (body.password !== undefined) {
    if (typeof body.password !== 'string' || passwordProblem(body.password)) throw fail('PASSWORD_WEAK', 'كلمة المرور يجب أن تكون 8 أحرف على الأقل وتحتوي حرفاً ورقماً');
    out.password = body.password;
  }
  if (body.mustChange !== undefined) out.mustChange = body.mustChange !== false;
  return out;
}

/**
 * لا يمنح أحد صلاحيات لا يملكها (SRS 2.3-ب). مالك النظام وحده يمنح دور مالك النظام.
 * يعيد تعريفات الأدوار للاستخدام اللاحق.
 */
export async function assertGrantable(ctx: Ctx, actor: AuthUser, roles: string[], grant: string[]): Promise<Map<string, RoleDef>> {
  const defs = await loadRoles(ctx.s.db);
  const unknown = roles.filter((r) => !defs.has(r));
  if (unknown.length) throw fail('VALIDATION', 'دور غير معروف', { roles: unknown });
  if (roles.includes('super_admin') && !actor.roles.includes('super_admin')) throw fail('FORBIDDEN', 'منح صلاحية مالك النظام لمالك النظام فقط');
  if (actor.roles.includes('super_admin')) return defs;
  const wanted = effectivePermissions({ roles, grant }, defs, await extraPermissions(ctx.s.db));
  const beyond = [...wanted].filter((p) => !actor.permissions.has(p));
  if (beyond.length) throw fail('FORBIDDEN', 'لا يمكنك منح صلاحيات لا تملكها', { permissions: beyond });
  return defs;
}

/** كل المفاتيح الممكنة لحساب (قبل فحص الملكية). */
export function loginKeys(a: { username: string; phone: string | null; email: string | null }): string[] {
  return [usernameKey(a.username), phoneKey(a.phone), emailKey(a.email)].filter((k): k is string => !!k);
}

type Ids = { username: string; phone: string | null; email: string | null };

/**
 * يقرر مفاتيح الدخول الفعلية في مساحة أسماء واحدة:
 * اسم المستخدم والبريد فريدان (تعارض ← رفض مع اقتراح)، واسم المستخدم لا يطابق هاتف/بريد حساب آخر.
 * الهاتف يتكرر بحرية بين الحسابات ويصبح مفتاح دخول فقط إن كان متاحاً.
 */
export async function planKeys(ctx: Ctx, uid: string | null, a: Ids): Promise<{ keys: string[]; phoneLogin: boolean }> {
  const other = async (k: string | null) => {
    if (!k) return false;
    const d = await ctx.s.db.get(`logins/${k}`);
    return !!d && d.data.uid !== uid;
  };
  const u = usernameKey(a.username)!;
  if (await other(u)) throw fail('CONFLICT', 'اسم المستخدم مستخدم لحساب آخر', { field: 'username', suggestions: await suggest(ctx, a.username) });
  if ((await other(phoneKey(a.username))) || (await other(emailKey(a.username)))) throw fail('CONFLICT', 'اسم المستخدم يطابق هاتف أو بريد حساب آخر', { field: 'username', suggestions: await suggest(ctx, a.username) });
  const e = emailKey(a.email);
  if (await other(e)) throw fail('CONFLICT', 'البريد مستخدم لحساب آخر', { field: 'email' });
  const p = phoneKey(a.phone);
  const phoneLogin = !!p && !(await other(p)) && !(await other(usernameKey(p.slice(2))));
  return { keys: [u, ...(e ? [e] : []), ...(phoneLogin ? [p!] : [])], phoneLogin };
}

async function suggest(ctx: Ctx, base: string): Promise<string[]> {
  const b = base.trim().replace(/\s+/g, '.');
  const out: string[] = [];
  for (const c of [`${b}2`, `${b}3`, `${b}.${new Date(ctx.s.now()).getFullYear() % 100}`, `${b}_1`]) {
    const k = usernameKey(c);
    if (k && !(await ctx.s.db.get(`logins/${k}`))) out.push(c);
    if (out.length === 3) break;
  }
  return out;
}

export async function claimsFor(ctx: Ctx, d: { roles: string[]; grant: string[]; deny: string[]; shopIds: string[] }) {
  const defs = await loadRoles(ctx.s.db);
  const perms = effectivePermissions({ roles: d.roles, grant: d.grant, deny: d.deny }, defs, await extraPermissions(ctx.s.db));
  const kinds = new Set(d.roles.map((r) => defs.get(r)?.kind).filter((k): k is NonNullable<typeof k> => !!k));
  return ruleClaims(perms, kinds, d.shopIds);
}

/**
 * إنشاء حساب بمنع تكرار: إعادة نفس الطلب تعيد نفس المعرّف دون كلمة المرور (تُعرض مرة واحدة فقط؛
 * إن ضاعت يُعاد تعيينها). العمليات الإضافية (محل، عضوية) تُكتب في نفس المعاملة.
 */
export async function createAccountOnce(ctx: Ctx, route: string, a: AccountInput, extra: (uid: string) => Write[] = (): Write[] => [], result: (uid: string) => Data = () => ({})) {
  const slot = await idempotencySlot(ctx, route);
  if (slot.prev) return { ...slot.prev, tempPassword: null, replayed: true };
  try {
    const r = await createAccount(ctx, a, (uid) => [...extra(uid), slot.write({ uid, ...result(uid) })]);
    return { ...r, ...result(r.uid), replayed: false };
  } catch (e) {
    if (e instanceof ConflictError) {
      const again = await ctx.s.db.get(slot.path);
      if (again) return { ...(again.data.result as Data), tempPassword: null, replayed: true };
    }
    throw e;
  }
}

/**
 * ينشئ حساباً كاملاً: Firebase Auth + وثيقة المستخدم + فهارس الدخول (فريدة) + تدقيق، في معاملة واحدة.
 * إن فشلت المعاملة يُحذف حساب Firebase كي لا يبقى يتيماً.
 */
export async function createAccount(ctx: Ctx, a: AccountInput, extraWrites: (uid: string) => Write[] = () => []): Promise<{ uid: string; tempPassword: string | null; phoneLogin: boolean; mustChangePassword: boolean }> {
  const uid = ctx.s.id();
  const password = a.password ?? tempPassword();
  const loginEmail = a.email ?? `u${uid}@login.mawred`;
  const { keys, phoneLogin } = await planKeys(ctx, null, a);
  await ctx.s.identity.createUser(uid, loginEmail, password, a.displayName);
  try {
    const data: Data = {
      displayName: a.displayName, username: a.username, phone: a.phone, email: a.email, loginEmail, status: 'active',
      roles: a.roles, grant: a.grant, deny: a.deny, shopIds: a.shopIds, expiresAt: a.expiresAt, sessionsRevokedAt: null,
      mustChangePassword: a.password ? a.mustChange !== false : true, passwordSetBy: a.password ? (ctx.user?.uid ?? 'system') : null, createdAt: ctx.s.now(), createdBy: ctx.user?.uid ?? 'system',
    };
    await ctx.s.db.runTransaction(async (tx) => {
      tx.write({ kind: 'create', path: `users/${uid}`, data });
      for (const k of keys) tx.write({ kind: 'create', path: `logins/${k}`, data: { uid, loginEmail } });
      for (const w of extraWrites(uid)) tx.write(w);
      tx.write(auditWrite(ctx, { action: 'users.create', entity: { kind: 'user', id: uid }, affectedUserId: uid, after: { ...data, loginEmail: undefined, passwordChosenByAdmin: !!a.password } }));
    });
    await ctx.s.identity.updateUser(uid, { claims: await claimsFor(ctx, a) });
  } catch (e) {
    await ctx.s.identity.deleteUser(uid).catch(() => undefined);
    throw e;
  }
  return { uid, tempPassword: a.password ? null : password, phoneLogin, mustChangePassword: a.password ? a.mustChange !== false : true };
}

/** يمنع ترك النظام بلا مالك نشط. */
export async function assertNotLastOwner(ctx: Ctx, uid: string) {
  const owners = await ctx.s.db.query({ collection: 'users', where: [['roles', 'array-contains', 'super_admin'], ['status', '==', 'active']], limit: 2 });
  if (owners.length === 1 && owners[0]!.id === uid) throw fail('LAST_OWNER', 'لا يمكن إيقاف أو تقليص صلاحيات آخر مالك للنظام');
}

export function publicAccount(id: string, d: Data) {
  return {
    uid: id, displayName: d.displayName, username: d.username, phone: d.phone, email: d.email, status: d.status, roles: d.roles,
    grant: d.grant, deny: d.deny, shopIds: d.shopIds, expiresAt: d.expiresAt, mustChangePassword: d.mustChangePassword,
    lastLoginAt: d.lastLoginAt ?? null, createdAt: d.createdAt ?? null,
  };
}
