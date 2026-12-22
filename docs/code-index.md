# code-index (يُولَّد تلقائياً — لا تقرأه كاملاً)

> الاستعمال: `Grep "اسم_الرمز" docs/code-index.md` ثم Read بنطاق أسطر من الملف الناتج.

<!-- repomap:auto:start (tools/repomap.py — لا تعدّل يدوياً) -->
## Code index (auto)
> 338 ملفاً · 57518 سطراً. للتفاصيل: Grep باسم الرمز ثم Read بنطاق أسطر، لا تقرأ الملفات الكبيرة كاملة.
> الأكبر: package-lock.json 10735 · seed.json 4151 · package-lock.json 3875 · package-lock.json 3583 · SRS.md 1687 · photo_credits.json 1252 · credits.json 1252 · AdminMore.kt 682

### ./
- CLAUDE.md (30)
- README.md (132)
- package.json (13)
- version.json (2)
### .github/workflows/
- android.yml (69)
- deploy.yml (123)
- firebase.yml (26)
- repomap.yml (41)
- spec.yml (18)
- unpack-zip.yml (79)
- web.yml (31)
- worker.yml (24)
### .wrangler/cache/
- pages.json (4)
### android/
- build.gradle.kts (9)
- settings.gradle.kts (15)
### android/app/
- build.gradle.kts (151)
### android/app/schemas/com.mawred.app.data.local.AppDatabase/
- 1.json (127)
### android/app/src/main/
- AndroidManifest.xml (47)
### android/app/src/main/java/com/mawred/app/
- BrandConfig.kt (24): BrandConfig
- MainActivity.kt (46): MainActivity
- MawredApp.kt (8): MawredApp
### android/app/src/main/java/com/mawred/app/core/
- Money.kt (28): Money
- OrderStates.kt (24): OrderState, OrderStates
- QuickOrder.kt (128): Product.defaultUnit, QuickLine, QuickProblem, QuickResult, QuickOrder
### android/app/src/main/java/com/mawred/app/data/
- Admin.kt (53): AdminOrder, Agent, AdminRepository
- Catalog.kt (71): SaleUnit, ProductImage, Product, Category, UnitDef, Promotion, CatalogData +2
- Compat.kt (43): Compat
- Cutout.kt (33): Cutout
- ImagePipeline.kt (100): ImagePipeline
- ImageQueue.kt (94): ImageQueue, ImageQueueEntry, ImageUploadWorker
- Inbox.kt (77): NoticeRef, Notice, InboxPage, InboxRepository, InboxEntry, InboxPollWorker
- Notifier.kt (38): Notifier
- Orders.kt (127): Sla, OrderSummary, OrderLine, Totals, Order, HistoryEntry, OrderAction +8
- OutboxWorker.kt (45): OutboxEntry, OutboxWorker
- Share.kt (41): Share
- Watermark.kt (43): Watermark
### android/app/src/main/java/com/mawred/app/data/api/
- Api.kt (108): ApiException, newIdempotencyKey, ReadCache, Api
### android/app/src/main/java/com/mawred/app/data/auth/
- AuthRepository.kt (148): SessionState, IdentityRest, AuthRepository
- DataStoreSessionStore.kt (45): DataStoreSessionStore
- Models.kt (20): SessionUser, Tokens
- SessionStore.kt (23): SessionStore, LoginPrefs, MemorySessionStore
- TokenCipher.kt (41): Cipherer, KeystoreCipher
### android/app/src/main/java/com/mawred/app/data/local/
- CartRepository.kt (21): CartRepository
- Database.kt (72): CacheEntry, CartLine, OutboxItem, CacheDao, RoomReadCache, CartDao, OutboxDao +2
### android/app/src/main/java/com/mawred/app/di/
- AppModule.kt (72): AppModule
### android/app/src/main/java/com/mawred/app/schema/
- Schema.kt (99): FieldType, Field, Column, Filter, Kpi, ModuleSchema, SchemaEngine
### android/app/src/main/java/com/mawred/app/ui/
- Icons.kt (84): Icons, LogoMark
- MawredRoot.kt (190): MawredRoot
- SessionViewModel.kt (77): FormState, SessionViewModel
### android/app/src/main/java/com/mawred/app/ui/admin/
- AdminMore.kt (682): hasMoreSections, canOpenSection, AdminMoreScreen, SettingsSection, auditChanges
- AdminOrders.kt (313): AdminOrdersUi, AdminOrdersViewModel, AdminOrdersScreen, AdminProductsUi, Focus, ImageChoice, AdminProductsViewModel +1
- AdminScreens.kt (115): DashboardUi, DashboardViewModel, KpiDef, DashboardScreen
- AdminVm.kt (51): AdminState, AdminVm
- TeamSection.kt (450): PermGroup, groupPerms, TeamSection
### android/app/src/main/java/com/mawred/app/ui/agent/
- AgentScreens.kt (164): TasksUi, AgentViewModel, TasksScreen
### android/app/src/main/java/com/mawred/app/ui/common/
- Components.kt (162): reducedMotion, AliveBackground, PrimaryButton, ErrorText, Card, Kpi, Sparkline +4
- Desk.kt (217): greeting, DeskHero, HeroStat, DeskTile, AreaSpark, DonutPart, Donut +4
- Forms.kt (199): FormScaffold, PwChoice, PasswordChoiceField, UsernameSuggestions, CreatedAccount, CreatedCard, ShareCredentials
- HelpScreen.kt (245): GuideTopic, Guide, Ticket, HelpUi, HelpViewModel, HelpScreen, HelpEntry
- MeViewModel.kt (25): MeViewModel
- SecurityScreen.kt (250): SecurityViewModel, AccountSecurity, SecurityPanel, CompatPanel
### android/app/src/main/java/com/mawred/app/ui/inbox/
- Inbox.kt (125): InboxViewModel, BellButton, InboxSheet
### android/app/src/main/java/com/mawred/app/ui/screens/
- AuthScreens.kt (140): LoginScreen, ChangePasswordScreen
- TestScreen.kt (64): TestScreen
### android/app/src/main/java/com/mawred/app/ui/shop/
- OrderScreens.kt (197): fmtDate, formatDuration, OrdersScreen, StatusChip, AccountScreen
- OrdersViewModel.kt (61): OrdersUi, OrdersViewModel
- ProductShelf.kt (70): ProductShelf
- ShopDesk.kt (111): ShopDesk
- ShopScreens.kt (238): CatalogScreen, CartScreen
- ShopViewModel.kt (230): CatalogIndex, CatalogUi, CartRow, cartRows, CheckoutUi, ShopViewModel
### android/app/src/main/java/com/mawred/app/ui/theme/
- Oklch.kt (51): Oklch
- Theme.kt (56): MawredColors, mawredColors, Mawred, MawredTheme
- Type.kt (31)
### android/app/src/main/java/com/mawred/app/ui/update/
- UpdateScreens.kt (401): UpdateBanner, UpdateCenter, UpdateEntry
- UpdateViewModel.kt (45): UpdateViewModel
### android/app/src/main/java/com/mawred/app/update/
- ApkDownloader.kt (62): Progress, ApkDownloader
- ReleaseNotes.kt (30): NotesSection, ReleaseNotes
- UpdateChecker.kt (49): UpdateInfo, UpdateChecker
- UpdateFiles.kt (38): UpdateFiles, IntegrityException
- UpdateManager.kt (147): UpdatePhase, UpdatePrefs, UpdateManager
- UpdateNotifications.kt (87): UpdateNotifications, Bytes
- UpdateWorkers.kt (75): UpdateEntry, UpdateDownloadWorker, UpdateCheckWorker
### android/app/src/main/res/drawable/
- ic_launcher_foreground.xml (3)
- ic_launcher_monochrome.xml (3)
### android/app/src/main/res/mipmap-anydpi-v26/
- ic_launcher.xml (3)
### android/app/src/main/res/values/
- ic_launcher_background.xml (3)
- strings.xml (4)
- themes.xml (9)
### android/app/src/main/res/values-ar/
- strings.xml (4)
### android/app/src/main/res/xml/
- backup_rules.xml (6)
- data_extraction_rules.xml (11)
- file_paths.xml (6)
- locales_config.xml (5)
- network_security_config.xml (5)
### android/app/src/test/java/com/mawred/app/
- AdminTest.kt (115): AdminTest
- AdminVmTest.kt (67): AdminVmTest
- CoreTest.kt (151): CoreTest
- GuideTest.kt (50): GuideTest, ShortNameTest
- InboxTest.kt (29): InboxTest
- NetworkTest.kt (207): NetworkTest
- OrdersTest.kt (141): FakeOutbox, OrdersTest
- QuickOrderTest.kt (62): QuickOrderTest, WatermarkTest
- ShareTest.kt (38): ShareTest
- UpdateTest.kt (94): UpdateTest
### android/app/src/test/java/com/mawred/app/shots/
- FormLayoutShot.kt (89): FormLayoutShot
- ImagePipelineTest.kt (59): ImagePipelineTest
- ScreensShot.kt (114): ScreensShot
### brand/
- guidelines.md (47)
### brand/logo/final/
- identity-sheet.html (104)
- kit.py (183): m_parts, symbol, horizontal, stacked, wordmark, android_vector, write
- sheet.py (84): inner, sized, lockup_override, sheet
### brand/logo/final/android/drawable/
- ic_launcher_foreground.xml (3)
- ic_launcher_monochrome.xml (3)
### brand/logo/final/android/mipmap-anydpi-v26/
- ic_launcher.xml (3)
### brand/logo/final/android/values/
- ic_launcher_background.xml (3)
### brand/logo/final/web/
- head-snippet.html (6)
### brand/logo/v2/
- board.html (170)
- build_board.py (206): pattern, cover, mock_app, mock_sign, mock_box, mock_invoice, concept +2
- marks.py (76): khatam, bawaba, mdot, symbol_svg, lockup_svg
- textpath.py (48): text_path
### brand/logo/v2/slides/
- 01-cover.html (59)
- 02-khatam.html (87)
- 03-bawaba.html (87)
- 04-mdot.html (87)
- 05-compare.html (62)
### catalog/
- README.md (18)
- build_seed.py (181): U, add
- cutout_photos.py (73): mark_rect, mark_png, compose, compose_full, run
- fetch_photos.py (100): get, strip, commons, off, one
- packshots.py (158): esc, label, shadow, grad, shade, pack, produce +3
- photo_choices.json (280)
- photo_credits.json (1252)
- photo_queries.py (135)
- photo_queries_extra.py (35)
- photo_queries_retry.py (19)
- seed.json (4151)
- sheet.py (42): candidates, finals
### docs/
- SRS.md (1687)
- api.md (159)
- architecture.md (96)
- data-model.md (78)
- design-system.md (48)
- operations.md (142)
- repo-map.md (368)
- requirements-checklist.md (148)
- roadmap.md (23)
- security-report.md (64)
- test-report.md (122)
### firebase/
- firebase.json (5)
- firestore.indexes.json (531)
- firestore.rules (70)
- package-lock.json (10735)
- package.json (15)
- vitest.config.ts (3)
### firebase/test/
- rules.test.ts (190): as, anon, read
### scripts/
- ci-kv.mjs (10): run
- ci-secrets.mjs (13)
### spec/
- brand.json (50)
- design-tokens.json (33)
- guide.json (326)
- order-states.json (381)
- permissions.json (63)
- roles.json (30)
- seed.json (59)
### tests/
- brand.test.mjs (58): read
- design.test.mjs (39): oklchToLinear, lum, ratio
- spec.test.mjs (164): load, role, has
### tools/
- repomap.py (146): files, symbols, build, main
### tools/showcase/
- base.css (26)
- hero.html (23)
- render.mjs (23)
- row.html (17)
### web/
- index.html (23)
- package-lock.json (3875)
- package.json (38)
- playwright.config.ts (23)
- tsconfig.json (9)
- vite.config.ts (37): notes, versionFile
### web/e2e/
- a11y.spec.ts (98): audit, login
- flows.spec.ts (79)
- images.spec.ts (68): png, crc
- layout.spec.ts (169): check, login
- mock.ts (53): b64, fakeIdToken, mockBackend
- screens.spec.ts (81)
- showcase.spec.ts (240): pick, P, line, open, login, settle, shot
- sweep.spec.ts (34)
### web/public/
- credits.html (11)
- credits.json (1252)
- sw.js (46)
### web/scripts/
- tokens.mjs (14): kebab
### web/src/
- App.tsx (35): StaleBanner, App
- Login.tsx (104): Login, ChangePassword
- main.tsx (21)
- styles.css (398)
- vite-env.d.ts (8)
### web/src/admin/
- AdminApp.tsx (245): AdminApp, Sparkline, Dashboard, Orders, AdminOrder, Delivery, Reports
- Audit.tsx (109): changes, show, Audit
- Finance.tsx (95): Finance, ShopPick, Payment, Adjust, Invoices
- More.tsx (214): day, Promotions, Settings, Backups, Support
- Products.tsx (231): Products, ProductPeek, ProductForm, Categories, Units, ImageChoice
- Shops.tsx (132): Shops, ShopFields, ShopForm, ShopDetail
- Users.tsx (290): groupPerms, initials, Users, UserList, PermState, UserForm, RoleEditor
- kit.tsx (57): useLoad, useAction, toAgorot, fromAgorot, Field, Loading
### web/src/agent/
- AgentApp.tsx (76): AgentApp
### web/src/lib/
- api.ts (93): ApiError, newKey, Api
- cart.ts (75): cartReducer, loadCart, saveCart, cartCount
- compat.ts (55): checkServer, checkVersion, checkPush, checkCamera, checkStorage, checkInstall
- cutout.ts (94): dist, hasTransparentEdges, removeBackground, markRect, stampMark, toCutoutPng
- firebase.ts (20): firebaseBackend
- format.ts (26): stageIndex, formatDate, formatDuration
- imagePipeline.ts (104): decode, canvas, alphaBox, squareAround, encode, finish, prepare +1
- offline.ts (69): key, resetMemCache, cachePut, cacheGet, clearOffline, markStale, useStale +2
- outbox.ts (87): slot, readOutbox, write, enqueue, dropQueued, flushOutbox, askNotifyPermission +1
- print.ts (21): openPrintable
- push.ts (45): deviceId, pushState, enablePush, registerToken, unregisterDevice
- session.tsx (136): rememberLogin, rememberedLogin, SessionProvider, useSession
- share.ts (33): loginLink, waNumber, credentialsMessage, whatsappUrl
- tables.ts (18): label, autoCardTables
### web/src/shop/
- ShopApp.tsx (457): ShopApp, ShopDesk, QuickOrder, promoLabel, Home, CartView, Outbox +5
- useCatalog.ts (35): useCatalog
### web/src/ui/
- Bell.tsx (66): Bell
- Compat.tsx (51): standalone, ios, CompatCard
- Credentials.tsx (81): pwRules, pwValid, pwBody, suggestPassword, PasswordChoice, Suggestions, CreatedCard
- Desk.tsx (106): greeting, Hero, Tile, Spark, Ring, Donut, Row +2
- Help.tsx (111): guideTopics, HelpCenter, Guide, MyTickets
- Icons.tsx (65): Icon, LogoMark
- InstallPrompt.tsx (102): iosBrowser, isIosSafari, isStandalone, touchMac, useInstall, Step, IosSteps +2
- LoginCard.tsx (50): LoginCard, ShareCredentials
- Security.tsx (136): Qr, AccountSecurity, ProfileCard, PasswordCard, SecurityCard
- Toggle.tsx (11): Toggle
- UpdateToast.tsx (62): registerSW, UpdateToast
### web/test/
- admin.test.tsx (284): body, headers
- compat.test.ts (32): res
- helpers.tsx (47): json, backend, mount
- imagePipeline.test.ts (34)
- offline.test.ts (155): ok, down
- setup.ts (7)
- share.test.ts (26)
- web.test.tsx (323)
### worker/
- package-lock.json (3583)
- package.json (24)
- tsconfig.json (18)
- vitest.config.ts (9)
### worker/scripts/
- bootstrap.ts (39): need, token
- deploy-indexes.ts (31)
- health.ts (19): ago
- import-catalog.ts (84): need, token, R2Rest, call
- latency.ts (15): paths
- probe-indexes.ts (55)
- prod-app.ts (61): need, token, R2Rest, call
- publish-all.ts (14): drafts
- replace-images.ts (30): upload
- restore-drill.ts (33): log, p
- restore.ts (47): sha
- tsconfig.json (6)
### worker/src/
- index.ts (70): clients, services
### worker/src/admin/
- bootstrap.ts (24): bootstrap
### worker/src/api/
- app.ts (72): createApp
- audit.ts (46): scrub, list, auditRoutes
- auth.ts (139): publicUser, login, finishLogin, loginMfa, me, changePassword, logoutAll +2
- backup.ts (125): replacer, reviver, aesKey, pipe, encodeBackup, decodeBackup, dumpAll +6
- catalog-public.ts (112): bumpCatalog, computePopular, catalog, buildCatalog, summary, publicCatalogRoutes
- context.ts (190): roleEntry, invalidateRoleCache, loadRoles, extraPermissions, buildUser, userFromDoc, requireUser +5
- cron.ts (49): runScheduled, purgeIdempotency
- delivery.ts (194): order, assignAgent, sequence, board, agentTasks, track, getTrack +5
- finance-core.ts (141): nextNumber, ledgerWrite, postLedger, issueInvoice, voidInvoice, returnCredit, postPayment
- finance.ts (199): canSeeShopFinance, settleOrders, shopOwnerIds, createPayment, reversePayment, adjust, buildStatement +10
- http.ts (80): ApiError, fail, json, readJson, Router, cleanText
- me.ts (97): total, mine, profile, profileGet, meRoutes
- mfa.ts (113): mfaKey, seal, open, mfaFeature, mfaEnabled, checkCode, requireFeature +6
- notify.ts (128): usersWithPermission, queueNotice, deliverJob, processDueJobs, inbox, markRead, markAllRead +3
- orders.ts (383): parseItems, catalogFor, price, workSettings, shopRecipients, quote, submit +15
- print.ts (49): esc, money, date, page, invoiceHtml, statementHtml
- promotions.ts (86): int, parsePromotion, list, create, update, promotionRoutes
- reports.ts (267): range, inRange, invoices, bucket, sales, productStats, csv +3
- routes.ts (21)
- support.ts (61): create, list, update, supportRoutes
### worker/src/api/admin/
- accounts.ts (199): tempPassword, strList, parseAccount, assertGrantable, loginKeys, planKeys, suggest +5
- catalog.ts (272): unitsMap, parseCategory, createCategory, updateCategory, deleteCategory, upsertUnit, deleteUnit +11
- roles.ts (75): allPermissions, list, upsert, remove, addPermission, roleRoutes
- settings.ts (126): loadSettings, getSettings, validateSettings, read, update, settingsRoutes
- shops.ts (202): parseGeo, parseShop, list, getOne, create, update, setStatus +7
- users.ts (126): list, getOne, create, update, setStatus, resetPassword, revokeSessions +1
### worker/src/domain/
- catalog.ts (67): findUnit, defaultUnit, validateProduct
- fsm.ts (47): checkTransition, availableTransitions
- idempotency.ts (30): validKey, once, MemoryIdempotencyStore
- ledger.ts (128): balance, reverseEntry, allocatePayment, invoiceStatus, creditCheck, cancellationEntries, statement
- money.ts (54): assertAgorot, divRoundHalfUp, lineTotal, percentOf, sum, formatMoney, parseMoney
- numbering.ts (13): formatNumber, parseNumber
- permissions.ts (123): effectivePermissions, resolveHome, roleMap, ruleClaims, passwordProblem, westernDigits, normalizeName +5
- pricing.ts (94): priceCart, detectPriceChange
- promotions.ts (103): isLive, eligible, lineDiscount, applyPromotions
- quantity.ts (34): parseQty, validateQty, formatQty
- quickorder.ts (122): splitOrder, parseSegment, findProduct, parseQuickOrder
- result.ts (9): err
- search.ts (68): normalizeArabic, searchKeys, prep, matches
- sla.ts (107): parts, zonedToUtc, hm, dateKey, workWindows, nextLocalDay, addWorkingMinutes +2
- totp.ts (45): base32Encode, base32Decode, hotp, step, verifyTotp, otpauthUri
### worker/src/infra/
- blobs.ts (49): R2Blobs, MemoryBlobs
- db.ts (50): ConflictError
- fcm.ts (53): Fcm, MemoryPusher
- files.ts (99): R2Files, MemoryFiles, inspectImage
- firestore.ts (191): encode, encodeFields, decode, decodeFields, quote, FirestoreDb, RetryableError
- google.ts (152): b64url, b64urlDecode, importPrivateKey, signJwt, accessToken, mintOrShare, sha256Hex +4
- identity.ts (69): IdentityToolkit
- memory-db.ts (119): getField, cmp, MemoryDb
- ratelimit.ts (42): RateLimiter, MemoryCounter
### worker/test/
- admin.test.ts (459): H, staffWorld, T, makeShop, seedUnits
- audit.test.ts (32)
- auth.test.ts (248): login
- catalog-public.test.ts (59)
- delivery.test.ts (150): readyOrder
- fcm-core.test.ts (54): res
- finance.test.ts (197): fin, shekels, confirmed, deliver, pay, balance, statement
- fixtures.ts (33): promo
- fsm.test.ts (57): perms
- full-cycle.test.ts (54)
- helpers.ts (110): FakeIdentity, world, addUser
- identity.test.ts (116): H, staff, T, create, login
- images.ts (30): png, webpX, jpeg
- indexes.test.ts (19)
- infra.test.ts (256): keys, res
- ledger.test.ts (122): id, entry
- m8.test.ts (248): promoBody
- me.test.ts (34)
- mfa.test.ts (78): login
- money.test.ts (64)
- order-world.ts (33): H, setup, T, submit, move
- orders.test.ts (296)
- permissions-util.test.ts (40)
- pricing.test.ts (120)
- quickorder.test.ts (58): u, p
- resilience.test.ts (129)
- search.test.ts (31)
- security.test.ts (187)
- sla.test.ts (49): local
- srs-performance.test.ts (90): products
- srs-permissions.test.ts (71)
<!-- repomap:auto:end -->
