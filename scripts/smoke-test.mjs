// 后端接口冒烟测试：node scripts/smoke-test.mjs [baseUrl]
// 仅用于本地验证，会创建并清理测试数据，但会设置管理员密码（测试结束后请自行清理 admin_auth 表）
const BASE = (process.argv[2] || process.env.BASE_URL || 'http://localhost:3000').replace(/\/+$/, '');

let passed = 0;
let failed = 0;
const results = [];

function check(name, cond, detail = '') {
  if (cond) {
    passed++;
    results.push(`  PASS  ${name}`);
  } else {
    failed++;
    results.push(`  FAIL  ${name}${detail ? ' -> ' + detail : ''}`);
  }
}

let token = '';
const authHeaders = () => ({
  'Content-Type': 'application/json',
  ...(token ? { Authorization: `Bearer ${token}` } : {}),
});

async function req(method, path, body, extraHeaders = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...extraHeaders },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    /* non-json */
  }
  return { status: res.status, json, text, headers: res.headers };
}

async function waitForServer() {
  for (let i = 0; i < 40; i++) {
    try {
      const res = await fetch(BASE + '/api/health');
      if (res.ok) return true;
    } catch {
      /* retry */
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  return false;
}

const runId = Date.now().toString(36);

async function main() {
  const ready = await waitForServer();
  if (!ready) throw new Error(`服务未就绪：${BASE}`);
  console.log(`Smoke test against ${BASE}`);

  // 1. health
  let r = await req('GET', '/api/health');
  check('GET /api/health 200 & dbConnected', r.status === 200 && r.json?.status === 'ok' && r.json?.dbConnected === true, r.text);

  // 2. data (guest)
  r = await req('GET', '/api/data');
  check('GET /api/data 返回 categories/bookmarks/settings', r.status === 200 && Array.isArray(r.json?.data?.categories) && Array.isArray(r.json?.data?.bookmarks) && typeof r.json?.data?.settings === 'object', r.text.slice(0, 200));
  const guestCategories = r.json?.data?.categories ?? [];
  const guestBookmarks = r.json?.data?.bookmarks ?? [];
  check('GET /api/data 种子数据非空', guestCategories.length > 0 && guestBookmarks.length > 0, `cats=${guestCategories.length}, bms=${guestBookmarks.length}`);
  const etag = r.headers.get('etag');
  check('GET /api/data 返回 ETag', Boolean(etag), String(etag));
  r = await req('GET', '/api/data', undefined, { 'If-None-Match': etag });
  check('GET /api/data 携带 If-None-Match 返回 304', r.status === 304, `status=${r.status}`);

  // 3. 未知接口 404
  r = await req('GET', '/api/not-exist');
  check('GET /api/not-exist 返回 404 JSON', r.status === 404 && r.json?.code === 'NOT_FOUND', r.text);

  // 4. 非法 JSON -> 400
  {
    const res = await fetch(BASE + '/api/settings', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{bad json' });
    const j = await res.json().catch(() => null);
    check('非法 JSON 请求体返回 400', res.status === 400 && j?.code === 'INVALID_JSON', `${res.status} ${JSON.stringify(j)}`);
  }

  // 5. 设置管理员密码（初始无密码模式可直接设置）
  const pwd = 'SmokeTest#' + runId;
  r = await req('POST', '/api/auth/password', { password: pwd });
  check('POST /api/auth/password 首次设置成功并返回 token', r.status === 200 && r.json?.status === 'ok' && Boolean(r.json?.token), r.text);
  const firstToken = r.json?.token || '';
  check('设置密码响应带 Set-Cookie', /auth_token=/.test(r.headers.get('set-cookie') || ''), String(r.headers.get('set-cookie')));

  // 6. verify
  r = await req('POST', '/api/auth/verify', undefined, { Authorization: `Bearer ${firstToken}` });
  check('POST /api/auth/verify 有效 token -> valid=true', r.status === 200 && r.json?.valid === true && r.json?.hasAdminPassword === true, r.text);
  r = await req('POST', '/api/auth/verify', undefined, { Authorization: 'Bearer invalid.token.sig' });
  check('POST /api/auth/verify 无效 token -> valid=false', r.status === 200 && r.json?.valid === false, r.text);

  // 7. 未授权写入被拒绝
  r = await req('POST', '/api/categories', { id: `x-${runId}`, name: 'x' }, { Authorization: '' });
  check('未授权 POST /api/categories 返回 401', r.status === 401 && r.json?.code === 'UNAUTHORIZED', r.text);
  r = await req('POST', '/api/bookmarks', { id: `x-${runId}`, title: 't', url: 'https://e.com' }, { Authorization: '' });
  check('未授权 POST /api/bookmarks 返回 401', r.status === 401, r.text);
  r = await req('POST', '/api/sync', { categories: [] }, { Authorization: '' });
  check('未授权 POST /api/sync 返回 401', r.status === 401, r.text);
  r = await req('DELETE', `/api/categories/${encodeURIComponent(guestCategories[0].id)}`, undefined, { Authorization: '' });
  check('未授权 DELETE /api/categories/:id 返回 401', r.status === 401, r.text);

  // 8. 登录：错误密码 401 / 正确密码拿到 token
  r = await req('POST', '/api/auth/login', { password: 'wrong-password' });
  check('POST /api/auth/login 错误密码返回 401', r.status === 401 && r.json?.status === 'error', r.text);
  r = await req('POST', '/api/auth/login', { password: pwd, remember: true });
  check('POST /api/auth/login 正确密码返回 token', r.status === 200 && r.json?.status === 'ok' && Boolean(r.json?.token), r.text);
  token = r.json?.token || '';
  check('登录响应带 Set-Cookie auth_token', /auth_token=/.test(r.headers.get('set-cookie') || ''), String(r.headers.get('set-cookie')));
  r = await req('GET', '/api/auth/verify');
  check('Cookie 方式认证有效（verify）', r.status === 200 && r.json?.valid === true, r.text);

  // 9. 分类：新增 / 更新 / 私密分类过滤
  const catId = `smoke-cat-${runId}`;
  r = await req('POST', '/api/categories', { id: catId, name: '冒烟测试分类', iconName: 'FlaskConical', sortOrder: 999 });
  check('POST /api/categories 新增成功', r.status === 200 && r.json?.id === catId, r.text);
  r = await req('POST', '/api/categories', { id: catId, name: '冒烟测试分类-改', iconName: 'FlaskConical', sortOrder: 998 });
  check('POST /api/categories 更新成功', r.status === 200, r.text);
  r = await req('POST', '/api/categories', { id: '', name: 'x' });
  check('POST /api/categories 缺 id 返回 400', r.status === 400, r.text);

  const privateCatId = `smoke-private-${runId}`;
  r = await req('POST', '/api/categories', { id: privateCatId, name: '私密测试分类', iconName: 'Lock', sortOrder: 997, isPrivate: true });
  check('POST /api/categories 新增私密分类', r.status === 200, r.text);

  // 10. 书签：新增（含部分字段）
  const bmId = `smoke-bm-${runId}`;
  r = await req('POST', '/api/bookmarks', { id: bmId, title: '冒烟书签', url: 'https://example.com/smoke', description: '测试描述', categoryId: catId, icon: 'https://example.com/favicon.ico', isPinned: true, clicks: 3, tags: ['测试', 'smoke'] });
  check('POST /api/bookmarks 新增成功', r.status === 200 && r.json?.id === bmId, r.text);
  // 部分字段更新：只改 title
  r = await req('POST', '/api/bookmarks', { id: bmId, title: '冒烟书签-改' });
  check('POST /api/bookmarks 部分字段更新成功', r.status === 200, r.text);

  const privateBmId = `smoke-pbm-${runId}`;
  r = await req('POST', '/api/bookmarks', { id: privateBmId, title: '私密书签', url: 'https://example.com/private', categoryId: privateCatId });
  check('POST /api/bookmarks 写入私密分类书签', r.status === 200, r.text);

  r = await req('POST', '/api/bookmarks', { id: `smoke-bad-${runId}`, title: 't', url: 'https://e.com', categoryId: 'no-such-category' });
  check('POST /api/bookmarks 不存在的分类返回 400', r.status === 400 && r.json?.code === 'CATEGORY_NOT_FOUND', r.text);

  // 11. 认证态读取：能看到私密分类；匿名态：看不到
  r = await req('GET', '/api/data');
  let bm = r.json?.data?.bookmarks?.find((b) => b.id === bmId);
  check('GET /api/data(admin) 部分更新后保留其他字段', Boolean(bm) && bm.title === '冒烟书签-改' && bm.description === '测试描述' && bm.categoryId === catId && bm.isPinned === true && bm.clicks === 3 && Array.isArray(bm.tags) && bm.tags.length === 2 && bm.createdAt > 0, JSON.stringify(bm));
  check('GET /api/data(admin) 可见私密分类', (r.json?.data?.categories ?? []).some((c) => c.id === privateCatId && c.isPrivate === true), '');
  check('GET /api/data(admin) isAuthenticated=true', r.json?.isAuthenticated === true, r.text.slice(0, 120));

  r = await req('GET', '/api/data', undefined, { Authorization: '' });
  check('GET /api/data(guest) 过滤私密分类', !(r.json?.data?.categories ?? []).some((c) => c.id === privateCatId), '');
  check('GET /api/data(guest) 过滤私密分类下书签', !(r.json?.data?.bookmarks ?? []).some((b) => b.id === privateBmId), '');
  check('GET /api/data(guest) 仍可见公开书签', (r.json?.data?.bookmarks ?? []).some((b) => b.id === bmId), '');
  check('GET /api/data(guest) isAuthenticated=false', r.json?.isAuthenticated === false, r.text.slice(0, 120));

  // 12. 设置
  r = await req('POST', '/api/settings', { smokeKey: { a: 1, b: 'x' }, opacity: 0.55, adminPassword: 'should-be-ignored' });
  check('POST /api/settings 成功', r.status === 200, r.text);
  r = await req('POST', '/api/settings', { smokeKey: { a: 2 } });
  r = await req('GET', '/api/data');
  check('POST /api/settings 按 key 合并 & JSON 解析', JSON.stringify(r.json?.data?.settings?.smokeKey) === JSON.stringify({ a: 2 }) && r.json?.data?.settings?.opacity === 0.55, JSON.stringify({ smokeKey: r.json?.data?.settings?.smokeKey, opacity: r.json?.data?.settings?.opacity }));
  check('settings 不泄露 adminPassword', r.json?.data?.settings?.adminPassword === undefined, '');

  // 13. 删除私密分类 -> 其书签回退到其他分类
  r = await req('DELETE', `/api/categories/${encodeURIComponent(privateCatId)}`);
  check('DELETE /api/categories/:id 成功', r.status === 200 && r.json?.deletedId === privateCatId, r.text);
  r = await req('GET', '/api/data');
  bm = r.json?.data?.bookmarks?.find((b) => b.id === privateBmId);
  check('删除分类后书签回退到兜底分类', Boolean(bm) && bm.categoryId !== privateCatId, JSON.stringify(bm));
  check('删除分类后分类已消失', !(r.json?.data?.categories ?? []).some((c) => c.id === privateCatId), '');

  // 14. 删除书签（两种形式）
  r = await req('DELETE', `/api/bookmarks/${encodeURIComponent(bmId)}`);
  check('DELETE /api/bookmarks/:id 成功', r.status === 200 && r.json?.deletedId === bmId, r.text);
  r = await req('POST', '/api/bookmarks/delete', { id: privateBmId });
  check('POST /api/bookmarks/delete 成功', r.status === 200 && r.json?.deletedId === privateBmId, r.text);
  r = await req('GET', '/api/data');
  check('书签已从数据库删除', !(r.json?.data?.bookmarks ?? []).some((b) => b.id === bmId || b.id === privateBmId), '');

  // 15. 全量同步：写入一份完整数据集，应覆盖旧数据
  const syncCat = `sync-cat-${runId}`;
  const syncBm1 = `sync-bm1-${runId}`;
  const syncBm2 = `sync-bm2-${runId}`;
  r = await req('POST', '/api/sync', {
    categories: [{ id: syncCat, name: '同步分类', iconName: 'RefreshCw', sortOrder: 1 }],
    bookmarks: [
      { id: syncBm1, title: '同步书签1', url: 'https://example.com/1', categoryId: syncCat, tags: ['a'], clicks: 1, createdAt: 1700000001000 },
      { id: syncBm2, title: '同步书签2', url: 'https://example.com/2', categoryId: syncCat, isPinned: true, tags: ['b', 'c'], clicks: 2, createdAt: 1700000002000 },
    ],
    settings: { backgroundBlur: 5, syncOnlyKey: [1, 2, 3] },
  });
  check('POST /api/sync 成功', r.status === 200 && r.json?.synced === true, r.text);
  r = await req('GET', '/api/data');
  check('sync 后分类/书签与提交数据完全一致', r.json?.data?.categories?.length === 1 && r.json?.data?.categories?.[0]?.id === syncCat && r.json?.data?.bookmarks?.length === 2 && r.json?.data?.bookmarks?.every((b) => b.categoryId === syncCat), JSON.stringify({ cats: r.json?.data?.categories, bms: r.json?.data?.bookmarks?.map((b) => b.id) }));
  const syncedBm = r.json?.data?.bookmarks?.find((b) => b.id === syncBm1);
  check('sync 保留 createdAt/tags/clicks 等字段', syncedBm?.createdAt === 1700000001000 && syncedBm?.tags?.[0] === 'a' && syncedBm?.clicks === 1, JSON.stringify(syncedBm));
  check('sync 写入 settings', r.json?.data?.settings?.backgroundBlur === 5 && JSON.stringify(r.json?.data?.settings?.syncOnlyKey) === '[1,2,3]', JSON.stringify(r.json?.data?.settings?.syncOnlyKey));

  r = await req('POST', '/api/sync', { categories: [{ id: 'bad' }] });
  check('POST /api/sync 非法数据返回 400', r.status === 400 && r.json?.code === 'INVALID_PAYLOAD', r.text);

  // 16. 修改密码：需旧密码或已登录
  r = await req('POST', '/api/auth/password', { password: 'newpass', currentPassword: 'wrong' }, { Authorization: '' });
  check('修改密码：未授权且旧密码错误返回 401', r.status === 401, r.text);
  r = await req('POST', '/api/auth/password', { password: pwd + '-new', currentPassword: pwd });
  check('修改密码：旧密码正确可修改', r.status === 200 && Boolean(r.json?.token), r.text);
  r = await req('POST', '/api/auth/login', { password: pwd });
  check('修改后旧密码失效', r.status === 401, r.text);
  r = await req('POST', '/api/auth/login', { password: pwd + '-new' });
  check('修改后新密码可登录', r.status === 200 && Boolean(r.json?.token), r.text);
  token = r.json?.token || token;

  // 17. 退出登录清除 Cookie
  r = await req('POST', '/api/auth/logout');
  check('POST /api/auth/logout 清除 Cookie', r.status === 200 && /Max-Age=0/.test(r.headers.get('set-cookie') || ''), String(r.headers.get('set-cookie')));

  // 18. 登录失败限流（连续失败达到阈值后 429）
  for (let i = 0; i < 10; i++) {
    await req('POST', '/api/auth/login', { password: `wrong-${i}` }, { Authorization: '' });
  }
  r = await req('POST', '/api/auth/login', { password: 'whatever' }, { Authorization: '' });
  check('登录连续失败触发 429 限流', r.status === 429 && r.json?.code === 'TOO_MANY_ATTEMPTS', `${r.status} ${r.text}`);

  console.log(results.join('\n'));
  console.log(`\n${passed} passed, ${failed} failed`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error('SMOKE TEST ERROR:', err);
  console.log(results.join('\n'));
  process.exitCode = 1;
});
