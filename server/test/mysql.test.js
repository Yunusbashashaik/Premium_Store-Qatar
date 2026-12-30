import { DEFAULT_WEBSITE_DESIGN, DESIGN_SECTIONS, designSnapshotFromSettings, isWebsiteDesign, normalizeWebsiteDesign, publicWebsiteDesign } from "../../shared/websiteDesign.js";
import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import request from 'supertest';
import { createPool, createSchema, validateService, validateSettings, getSettings } from '../src/mysql/store.js';
import { createApp, importState } from '../src/mysql/app.js';
import { hashPassword, verifyPassword } from '../src/mysql/auth.js';
import { DEFAULT_CARD_THEME, DEFAULT_FOOTER_THEME, CARD_BORDER_GLOW_STYLES, CARD_ADVANCED_RANGES, normalizeCardTheme, isCardBackgroundField } from '../../shared/themeCustomization.js';
import { DEFAULT_WEBSITE_THEME, websiteFooterScene } from '../../shared/websiteTheme.js';
import { seasonalParticleCount, winterSnowflakeCount } from '../../shared/seasonal.js';

test('MySQL configuration fails closed instead of falling back to JSON', () => {
  assert.throws(() => createPool({}), /DB_HOST/);
});
test('prices, Arabic content, offers and settings validate before writing', () => {
  assert.throws(() => validateService({ nameEn: 'Test', prices: { month: -1, year: 2 } }), /prices/);
  assert.throws(() => validateService({ nameEn: 'Test', prices: { month: 1, year: 2 }, offerType: 'eid' }), /expiry/);
  const s = validateService({ nameEn: 'Test', nameAr: 'اختبار', prices: { month: 1.125, year: 15 } });
  assert.equal(s.nameAr, 'اختبار'); assert.equal(s.prices.month, 1.125);
  assert.throws(() => validateSettings({ complaintEmail: 'invalid', aboutEn: 'Must not partially save' }), /email/);
  assert.throws(() => validateSettings({ socialLinks: { instagram: 'javascript:alert(1)' } }), /http/);
});
test('seasonal settings accept only complete valid admin choices', async () => {
  for (const season of ['spring', 'summer', 'autumn', 'winter']) {
    for (const speed of ['slow', 'normal', 'fast']) {
      for (const enabled of [true, false]) {
        for (const size of ['small', 'medium', 'large']) {
          for (const density of ['low', 'medium', 'high']) {
            const seasonal = { season, speed, enabled, size, density };
            assert.deepEqual(validateSettings({ seasonal }), { seasonal });
          }
        }
      }
    }
  }
  for (const seasonal of [null, {}, { enabled: 'false', season: 'winter', speed: 'slow' },
    { enabled: true, season: 'monsoon', speed: 'slow' },
    { enabled: true, season: 'winter', speed: 'turbo' },
    { enabled: true, season: 'winter', speed: 'slow', size: 'huge' },
    { enabled: true, season: 'winter', speed: 'slow', size: null },
    { enabled: true, season: 'winter', speed: 'slow', density: 'invalid' },
    { enabled: true, season: 'winter', speed: 'slow', density: null }]) {
    assert.throws(() => validateSettings({ seasonal }), /Invalid seasonal settings/);
  }
  const db = { query: async () => [[]] };
  assert.deepEqual((await getSettings(db)).seasonal, { enabled: false, season: 'winter', speed: 'normal', size: 'small', density: 'medium' });
  const legacy = { enabled: true, season: 'autumn', speed: 'fast' };
  const oldDb = { query: async () => [[{ key: 'seasonal', value: JSON.stringify(legacy) }]] };
  assert.deepEqual((await getSettings(oldDb)).seasonal, { ...legacy, size: 'small', density: 'medium' });
  assert.deepEqual(validateSettings({ seasonal: legacy }), { seasonal: { ...legacy, size: 'small', density: 'medium' } });
});

test('density increases particles for every season and winter maintains a mixed snowfall', () => {
  for (const baseCount of [32, 45, 26, 78]) {
    const low = seasonalParticleCount(baseCount, 1332, 'low');
    const medium = seasonalParticleCount(baseCount, 1332, 'medium');
    const high = seasonalParticleCount(baseCount, 1332, 'high');
    assert.equal(low, baseCount);
    assert.ok(low < medium && medium < high);
    assert.ok(seasonalParticleCount(baseCount, 390, 'high') < high);
    for (const count of [low, medium, high, 10, 18]) {
      const flakes = winterSnowflakeCount(count);
      assert.ok(Math.abs(flakes - count * 0.2) <= 0.5);
      assert.ok(flakes > 0 && flakes < count);
    }
  }
});

test('seasonal API requires admin authentication and persists complete settings using the existing row', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'premium-seasonal-'));
  const rows = new Map();
  const hash = await hashPassword('test-only-password-123');
  const db = {
    query: async (sql) => {
      assert.match(sql, /SELECT `key`, value FROM settings/);
      return [[...rows].map(([key, value]) => ({ key, value }))];
    },
    execute: async (sql, args) => {
      if (sql.startsWith('SELECT * FROM admin_users')) return [[{ id: 1, password_hash: hash }]];
      if (sql.startsWith('SELECT id FROM admin_users')) return [[{ id: 1 }]];
      assert.match(sql, /INSERT INTO settings/);
      rows.set(args[0], args[1]);
      return [{ affectedRows: 1 }];
    },
    beginTransaction: async () => {},
    commit: async () => {},
    rollback: async () => {},
    release: () => {},
  };
  const pool = { ...db, getConnection: async () => db };
  let app;
  try {
    app = await createApp(pool, dir);
    const seasonal = { enabled: true, season: 'spring', speed: 'slow', size: 'large', density: 'high' };
    await request(app).put('/api/admin/settings').send({ seasonal }).expect(401);
    assert.equal(rows.size, 0);
    const login = await request(app).post('/api/admin/login').send({ username: 'testadmin', password: 'test-only-password-123' }).expect(200);
    const auth = { Authorization: `Bearer ${login.body.token}` };
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal }).expect(200);
    assert.deepEqual(JSON.parse(rows.get('seasonal')), seasonal);
    assert.deepEqual((await request(app).get('/api/settings').expect(200)).body.settings.seasonal, seasonal);
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal: { ...seasonal, enabled: 'false' } }).expect(400);
    assert.deepEqual(JSON.parse(rows.get('seasonal')), seasonal);
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal: { ...seasonal, size: 'invalid' } }).expect(400);
    assert.deepEqual(JSON.parse(rows.get('seasonal')), seasonal);
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal: { ...seasonal, density: 'invalid' } }).expect(400);
    assert.deepEqual(JSON.parse(rows.get('seasonal')), seasonal);
    // Simulate a save from the previous UI: preserve the already-selected size and density.
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal: { enabled: true, season: 'spring', speed: 'slow' } }).expect(200);
    assert.deepEqual(JSON.parse(rows.get('seasonal')), seasonal);
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal: { ...seasonal, enabled: false } }).expect(200);
    app.locals.cleanup();
    app = await createApp(pool, dir);
    assert.deepEqual((await request(app).get('/api/settings').expect(200)).body.settings.seasonal, { ...seasonal, enabled: false });
  } finally {
    app?.locals.cleanup();
    await fs.rm(dir, { recursive: true, force: true });
  }
});

test('database admin credentials are hashed and verify correctly', async () => {
  const hash = await hashPassword('test-only-password-123');
  assert.equal(await verifyPassword('test-only-password-123', hash), true);
  assert.equal(await verifyPassword('incorrect-password', hash), false);
  assert.equal(await verifyPassword('anything', 'invalid'), false);
});

test('MySQL end-to-end: edits, deletion, images, import rollback, complaint resolution and restart', { skip: process.env.TEST_MYSQL !== '1' }, async () => {
  assert.match(process.env.DB_NAME || '', /_test$/, 'Integration test must use a disposable database ending in _test.');
  const pool = createPool(process.env, { trustedServerPublicKey:process.env.TEST_MYSQL_SERVER_PUBLIC_KEY });
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'premium-mysql-'));
  let app;
  try {
    await createSchema(pool);
    for (const table of ['services', 'settings', 'complaints', 'admin_users']) await pool.query(`DELETE FROM ${table}`);
    await pool.execute('INSERT INTO admin_users (username,password_hash) VALUES (?,?)', ['testadmin', await hashPassword('test-only-password-123')]);
    app = await createApp(pool, dir);
    const login = async () => (await request(app).post('/api/admin/login').send({ username: 'testadmin', password: 'test-only-password-123' }).expect(200)).body.token;
    const token = await login(); const auth = { Authorization: `Bearer ${token}` };
    await request(app).put('/api/admin/settings').send({ aboutEn: 'Unauthorized' }).expect(401);
    const seasonal = { enabled: true, season: 'autumn', speed: 'slow', size: 'medium', density: 'high' };
    await request(app).put('/api/admin/settings').send({ seasonal }).expect(401);
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal }).expect(200);
    assert.deepEqual((await request(app).get('/api/settings')).body.settings.seasonal, seasonal);
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal: { ...seasonal, speed: 'invalid' } }).expect(400);
    assert.deepEqual((await request(app).get('/api/settings')).body.settings.seasonal, seasonal);
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal: { ...seasonal, enabled: false } }).expect(200);
    assert.equal((await request(app).get('/api/settings')).body.settings.seasonal.enabled, false);
    await request(app).put('/api/admin/settings').set(auth).send({ seasonal }).expect(200);
    const themePatch = { websiteTheme: {...DEFAULT_WEBSITE_THEME, theme:'clay',introSpeed:'cinematic'}, cardTheme:{...DEFAULT_CARD_THEME,theme:'gold',layout:'horizontal',sizeMode:'custom',width:310,height:220,glowStyle:'comet',glowColorMode:'custom',glowColor:'#42c8ee',glowColor2:'#f3b231',glowColor3:'#d464e8',glowSpeed:'fast',cardRadius:28,cardGapX:18,imageFit:'contain',imageSize:90,titleSize:20,priceColorMode:'custom',priceColor:'#e9ba31',buttonHeight:52,badgeRadius:10},footerTheme:{...DEFAULT_FOOTER_THEME,theme:'aurora'},buttonHover:'liquid' };
    await request(app).put('/api/admin/settings').set(auth).send(themePatch).expect(200);
    assert.equal((await getSettings(pool)).websiteTheme.theme,'clay');
    assert.equal((await getSettings(pool)).cardTheme.width,310);
    assert.equal((await getSettings(pool)).cardTheme.glowStyle,'comet');
    assert.equal((await getSettings(pool)).cardTheme.glowColorMode,'custom');
    assert.equal((await getSettings(pool)).cardTheme.glowColor,'#42c8ee');
    assert.equal((await getSettings(pool)).cardTheme.glowColor2,'#f3b231');
    assert.equal((await getSettings(pool)).cardTheme.glowColor3,'#d464e8');
    assert.equal((await getSettings(pool)).cardTheme.glowSpeed,'fast');
    for(const key of ['cardRadius','cardGapX','imageFit','imageSize','titleSize','priceColorMode','priceColor','buttonHeight','badgeRadius'])
      assert.equal((await getSettings(pool)).cardTheme[key],themePatch.cardTheme[key]);
    assert.equal((await getSettings(pool)).websiteTheme.cardOverride,false);
    await request(app).put('/api/admin/settings').set(auth).send({websiteTheme:{theme:'invalid'}}).expect(400);
    const logo=await fs.readFile(new URL('../../logo.jpg',import.meta.url));
    await request(app).post('/api/admin/design-assets').attach('image',logo,{filename:'logo.jpg',contentType:'image/jpeg'}).expect(401);
    const asset=(await request(app).post('/api/admin/design-assets').set(auth).attach('image',logo,{filename:'logo.jpg',contentType:'image/jpeg'}).expect(201)).body.url;
    assert.match(asset,/^\/api\/design-assets\/[a-f0-9]{32}$/);
    const downloaded=await request(app).get(asset).expect('Content-Type',/image\/jpeg/).expect('X-Content-Type-Options','nosniff').expect(200);
    assert.deepEqual(downloaded.body,logo);
    await request(app).post('/api/admin/design-assets').set(auth).attach('image',Buffer.from('<svg/>'),{filename:'fake.jpg',contentType:'image/jpeg'}).expect(400);
    const baseline=await getSettings(pool);
    const design=structuredClone(DEFAULT_WEBSITE_DESIGN);
    Object.assign(design.overrides.palette,{primary:'#11aa77',wallpaper:asset});
    Object.assign(design.overrides.header,{nameEn:'Qatar test appearance',logo:asset});
    Object.assign(design.overrides.home,{headlineEn:'Fixture only',sectionOrder:['catalog','hero','trust','features']});
    Object.assign(design.overrides.footer,{background:'#112233',social:'hide'});
    Object.assign(design.overrides.entrance,{style:'fade',duration:2400});
    Object.assign(design.overrides.admin,{accent:'#66aabb',loginWidth:440});
    Object.assign(design.overrides.responsive,{desktopColumns:4,mobileGap:12});
    design.previous=designSnapshotFromSettings(baseline);
    design.profiles=[{id:'fixture-profile',name:'Private test profile',design:designSnapshotFromSettings(baseline,design.overrides)}];
    design.activeProfileId='fixture-profile';
    await request(app).put('/api/admin/settings').set(auth).send({websiteDesign:design}).expect(200);
    assert.deepEqual((await getSettings(pool)).websiteDesign,design);
    const publicDesign=(await request(app).get('/api/settings').expect(200)).body.settings.websiteDesign;
    assert.deepEqual(publicDesign,publicWebsiteDesign(design));
    assert.deepEqual(publicDesign.profiles,[]);
    assert.equal(publicDesign.previous,null);
    const invalidDesign=structuredClone(design);invalidDesign.overrides.palette.wallpaper='javascript:alert(1)';
    await request(app).put('/api/admin/settings').set(auth).send({websiteDesign:invalidDesign}).expect(400);
    assert.deepEqual((await getSettings(pool)).websiteDesign,design);

    const created = await request(app).post('/api/admin/services').set(auth).send({ nameEn: 'Custom', nameAr: 'اختبار', prices: { month: 7.125, year: 77 } }).expect(201);
    const id = created.body.service.id;
    await request(app).put(`/api/admin/services/${id}`).set(auth).send({ prices: { month: 11, year: 111 }, popular: true, offerType: 'newYear', offerExpiresAt: '2099-01-01T00:00:00Z' }).expect(200);
    const png = Buffer.from('89504e470d0a1a0a00000000', 'hex');
    const uploaded = await request(app).put(`/api/admin/services/${id}`).set(auth).attach('image', png, { filename: 'image.png', contentType: 'image/png' }).expect(200);
    await request(app).get(uploaded.body.service.imageUrl).expect(200);
    // Even loss of the local image copy does not lose uploaded service artwork.
    await fs.rm(path.join(dir, 'uploads'), { recursive: true });
    await request(app).get(uploaded.body.service.imageUrl).expect('Content-Type', /image\/png/).expect(200);
    await request(app).put('/api/admin/settings').set(auth).send({ aboutEn: 'Saved text', complaintEmail: 'test@example.com', whatsappNumbers: ['+97412345678'], socialLinks: { instagram: 'https://instagram.com/test' } }).expect(200);
    await request(app).put('/api/admin/settings').set(auth).send({ aboutEn: 'Bad partial write', complaintEmail: 'invalid' }).expect(400);
    assert.equal((await getSettings(pool)).aboutEn, 'Saved text');
    await request(app).post('/api/admin/catalog/sync').set(auth).expect(409);
    const snapshot = (await request(app).get('/api/admin/state').set(auth).expect(200)).body;
    assert.equal(snapshot.services[0].prices.month, 11); assert.ok(snapshot.services[0].imageBase64); assert.equal(snapshot.services[0].popular,true); assert.equal(snapshot.services[0].offerType,'newYear'); assert.deepEqual(snapshot.settings.websiteTheme,themePatch.websiteTheme);
    const invalid = structuredClone(snapshot); invalid.services.push({ ...invalid.services[0] });
    await request(app).post('/api/admin/state').set(auth).send(invalid).expect(400);
    assert.equal((await request(app).get('/api/services')).body.services.length, 1);
    // Failure after DELETE and an earlier INSERT must roll the whole import back.
    const rollback = structuredClone(snapshot);
    rollback.services.push({ ...rollback.services[0], id: 'too-long', descriptionEn: 'x'.repeat(70000) });
    await assert.rejects(() => importState(pool, rollback));
    assert.equal((await request(app).get('/api/services')).body.services.length, 1);
    await request(app).post('/api/admin/state').set(auth).send(snapshot).expect(200);
    const complaint = await request(app).post('/api/complaints').field('fullName', 'Customer').field('phone', '12345').field('subject', 'Help').field('details', 'Test complaint').attach('screenshot', png, { filename: 'screen.png', contentType: 'image/png' }).expect(200);
    const ticketId = complaint.body.ticketId;
    await request(app).get(`/api/admin/complaints/${ticketId}/screenshot`).expect(401);
    await request(app).put(`/api/admin/complaints/${ticketId}`).set(auth).send({ status: 'resolved', adminNote: 'Done' }).expect(200);
    app.locals.cleanup();
    await createSchema(pool); // Simulate a redeploy: schema is idempotent and no imports run.
    app = await createApp(pool, dir);
    const freshAuth = { Authorization: `Bearer ${await login()}` };
    const live = (await request(app).get('/api/services').expect(200)).body.services;
    assert.equal(live[0].prices.month, 11); assert.equal(live[0].nameAr, 'اختبار'); assert.equal(live[0].popular,true); assert.equal(live[0].offerType,'newYear');
    const savedTheme=(await getSettings(pool)); for(const k of Object.keys(themePatch)) assert.deepEqual(savedTheme[k],themePatch[k]);
    assert.deepEqual(savedTheme.websiteDesign,design);
    assert.deepEqual((await request(app).get(asset).expect(200)).body,logo);
    assert.equal((await request(app).get('/api/settings')).body.settings.aboutEn, 'Saved text');
    assert.deepEqual((await request(app).get('/api/settings')).body.settings.seasonal, seasonal);
    const complaints = (await request(app).get('/api/admin/complaints').set(freshAuth).expect(200)).body.complaints;
    assert.equal(complaints[0].status, 'resolved'); assert.equal(complaints[0].admin_note, 'Done');
    await request(app).get(`/api/admin/complaints/${ticketId}/screenshot`).set(freshAuth).expect(200);
    await request(app).delete(`/api/admin/services/${id}`).set(freshAuth).expect(200);
    app.locals.cleanup(); app = await createApp(pool, dir);
    assert.deepEqual((await request(app).get('/api/services')).body.services, []);
  } finally { app?.locals.cleanup(); await pool.end(); await fs.rm(dir, { recursive: true, force: true }); }
});

test('all Qatar theme choices validate and use independent, normalized defaults', async () => {
  const empty = {query:async()=>[[]]};
  const settings = await getSettings(empty);
  assert.deepEqual(settings.websiteTheme,DEFAULT_WEBSITE_THEME);
  assert.deepEqual(settings.cardTheme,DEFAULT_CARD_THEME);
  assert.deepEqual(settings.footerTheme,DEFAULT_FOOTER_THEME);
  assert.equal(websiteFooterScene({theme:'prism'}),'prism');
  assert.equal(websiteFooterScene({theme:'prism',footerOverride:true}),null);
  assert.throws(()=>validateSettings({websiteTheme:{theme:'fake'}}),/Invalid website theme/);
  assert.throws(()=>validateSettings({cardTheme:{width:99999}}),/Invalid cardTheme/);
  assert.equal(CARD_BORDER_GLOW_STYLES.length,9);
  for(const {id} of CARD_BORDER_GLOW_STYLES){
    assert.doesNotThrow(()=>validateSettings({cardTheme:{glowStyle:id}}));
    assert.equal(normalizeCardTheme({glowStyle:id}).glowStyle,id);
  }
  for(const field of ['glow','glowStrength','glowStyle','glowSpeed','glowColorMode','glowColor','glowColor2','glowColor3','width']) assert.equal(isCardBackgroundField(field),false);
  assert.equal(isCardBackgroundField('theme'),true);
  for(const [key,[min,max]] of Object.entries(CARD_ADVANCED_RANGES)){
    assert.equal(isCardBackgroundField(key),false);
    for(const value of [0,min,max])assert.doesNotThrow(()=>validateSettings({cardTheme:{[key]:value}}));
    assert.throws(()=>validateSettings({cardTheme:{[key]:max+1}}),/Invalid cardTheme/);
    assert.throws(()=>validateSettings({cardTheme:{[key]:-1}}),/Invalid cardTheme/);
    assert.equal(normalizeCardTheme({})[key],0);
  }
  assert.doesNotThrow(()=>validateSettings({cardTheme:{imageFit:'cover',textAlign:'right',textColorMode:'custom',textColor:'#ccaa33',priceColorMode:'custom',priceColor:'#ffccbb',buttonColorMode:'custom',buttonColor:'#112233'}}));
  assert.throws(()=>validateSettings({cardTheme:{imageFit:'stretch'}}),/Invalid cardTheme/);
  assert.throws(()=>validateSettings({cardTheme:{textAlign:'justify'}}),/Invalid cardTheme/);
  assert.throws(()=>validateSettings({cardTheme:{buttonColor:'url(foo)'}}),/Invalid cardTheme/);
  assert.equal(normalizeCardTheme({glow:false}).glow,false);
  assert.equal(normalizeCardTheme({glow:false}).glowStyle,'orbit');
  for(const cardTheme of [{glowStyle:'fake'},{glowSpeed:'turbo'},{glowColorMode:'brand'},{glowColor:'red'},{glowColor2:'url(fake)'},{glowColor3:'#bad'}]) assert.throws(()=>validateSettings({cardTheme}),/Invalid cardTheme/);
  assert.throws(()=>validateSettings({buttonHover:'fake'}),/Invalid button hover/);
  const service = validateService({ nameEn:'Offer',prices:{month:11,year:20},popular:'true',offerType:'newYear',offerExpiresAt:'2099-01-01T00:00:00Z' });
  assert.equal(service.popular,true); assert.equal(service.offerType,'newYear'); assert.equal(service.prices.month,11);
});
test('badge schema upgrade is additive and idempotent with no catalog writes', async () => {
  let exists=false; const queries=[];
  const db={query:async(sql)=>{
    queries.push(sql);
    if(sql.startsWith("SHOW COLUMNS FROM services"))return [exists?[{Field:'popular'}]:[]];
    if(sql.startsWith("ALTER TABLE services ADD COLUMN popular"))exists=true;
    return [[]];
  }};
  await createSchema(db); await createSchema(db);
  assert.equal(queries.filter(x=>x.startsWith("ALTER TABLE services ADD COLUMN popular")).length,1);
  assert.equal(queries.filter(x=>/^\s*(DELETE|UPDATE|TRUNCATE|DROP)\s/i.test(x)).length,0);
});


test("advanced design schema validates bounds, private profiles and safe fields",()=>{
  assert.equal(isWebsiteDesign(DEFAULT_WEBSITE_DESIGN),true);
  assert.deepEqual(normalizeWebsiteDesign({}),DEFAULT_WEBSITE_DESIGN);
  for(const section of DESIGN_SECTIONS)for(const field of section.fields){
    const next=structuredClone(DEFAULT_WEBSITE_DESIGN);
    const value=field.type==="number"?field.max:field.type==="color"?"#abc123":field.type==="select"?field.options.at(-1):field.type==="order"?[...field.options].reverse():field.type==="asset"?"https://example.com/image.webp":"Example";
    next.overrides[section.id][field.key]=value;
    assert.equal(isWebsiteDesign(next),true,section.id+"."+field.key);
    assert.deepEqual(normalizeWebsiteDesign(next).overrides[section.id][field.key],value);
  }
  for(const [section,key,value] of [["palette","wallpaper","javascript:alert(1)"],["header","menuOrder",["home","home"]],["responsive","mobileColumns",99],["admin","accent","url(unsafe)"],["palette","font","raw CSS"]]){
    const next=structuredClone(DEFAULT_WEBSITE_DESIGN);next.overrides[section][key]=value;
    assert.equal(isWebsiteDesign(next),false);assert.throws(()=>validateSettings({websiteDesign:next}),/Invalid advanced/);
  }
  const design=structuredClone(DEFAULT_WEBSITE_DESIGN);
  const snapshot=designSnapshotFromSettings({adminPassword:"NEVER",aboutEn:"DO NOT COPY",ownersEn:"DO NOT COPY"});
  assert.equal(Object.hasOwn(snapshot,"adminPassword"),false);assert.equal(Object.hasOwn(snapshot,"ownersEn"),false);
  design.profiles=[{id:"profile-one",name:"Saved private theme",design:snapshot}];
  design.previous=snapshot;design.activeProfileId="profile-one";
  assert.equal(isWebsiteDesign(design),true);
  assert.deepEqual(publicWebsiteDesign(design).profiles,[]);assert.equal(publicWebsiteDesign(design).previous,null);
});


test('three glow colours are independent, typed, and preserved in design profiles and previous restore',()=>{
  const old=normalizeCardTheme({glow:true,glowColorMode:'custom',glowColor:'#654321',glowStyle:'comet',glowSpeed:'slow',glowStrength:78});
  assert.equal(old.glowColor,'#654321');
  assert.equal(old.glowColor2,DEFAULT_CARD_THEME.glowColor2);
  assert.equal(old.glowColor3,DEFAULT_CARD_THEME.glowColor3);
  const custom={...old,glowColor2:'#00eeee',glowColor3:'#ff00aa'};
  assert.equal(isCardBackgroundField('glowColor2'),false);
  assert.equal(isCardBackgroundField('glowColor3'),false);
  assert.doesNotThrow(()=>validateSettings({cardTheme:custom}));
  const profile=designSnapshotFromSettings({cardTheme:custom,websiteTheme:{...DEFAULT_WEBSITE_THEME,cardOverride:false}});
  const previous=designSnapshotFromSettings({cardTheme:old});
  const design=structuredClone(DEFAULT_WEBSITE_DESIGN);
  design.profiles=[{id:'three-colour',name:'Triple border',design:profile}];
  design.activeProfileId='three-colour';design.previous=previous;
  assert.equal(isWebsiteDesign(design),true);
  const normalized=normalizeWebsiteDesign(design);
  assert.equal(normalized.profiles[0].design.cardTheme.glowColor2,'#00eeee');
  assert.equal(normalized.profiles[0].design.cardTheme.glowColor3,'#ff00aa');
  assert.equal(normalized.profiles[0].design.websiteTheme.cardOverride,false);
  assert.equal(normalized.previous.cardTheme.glowColor,'#654321');
  assert.equal(normalized.previous.cardTheme.glowColor2,DEFAULT_CARD_THEME.glowColor2);
  assert.equal(normalized.previous.cardTheme.glowColor3,DEFAULT_CARD_THEME.glowColor3);
  const legacy=structuredClone(design);
  delete legacy.profiles[0].design.cardTheme.glowColor2;
  delete legacy.profiles[0].design.cardTheme.glowColor3;
  assert.equal(isWebsiteDesign(legacy),true);
  assert.equal(normalizeWebsiteDesign(legacy).profiles[0].design.cardTheme.glowColor2,DEFAULT_CARD_THEME.glowColor2);
});
