'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.join(__dirname, '../script.js'), 'utf8');

function element(value = '') {
  const events = {};
  const classes = new Set();
  return {
    value, events, classes, disabled: false, textContent: '',
    classList: {
      add: key => classes.add(key),
      remove: key => classes.delete(key),
      toggle: (key,flag) => flag ? classes.add(key) : classes.delete(key)
    },
    addEventListener: (name,fn) => { events[name] = fn; },
    focus() {}, scrollIntoView() {}, select() {},
    setAttribute() {}, removeAttribute() {}
  };
}

function mockPage(lang, { protocol = 'https:', result = { ok:true }, status = 200, stash = new Map(), values = {} } = {}) {
  const initial = { name:'Test Name', phone:'+374 91 123456', city:'Yerevan', experience:'1to3', pitch:'Test approach', website:'', ...values };
  const form = element();
  form.elements = Object.fromEntries(Object.entries(initial).map(([key,value]) => [key, element(value)]));
  form.elements.experience.selectedOptions = [{ textContent: lang==='en'?'1–3 years':lang==='ru'?'1–3 года':'1–3 տարի' }];
  form.reset = () => { form.resetCalled = true; };
  const objects = Object.fromEntries(['submit-button','form-message','ready','draft','status','mail-link','copy'].map(id => [id,element()]));
  objects['application-form'] = form;
  const links = ['hy','ru','en'].map(code => Object.assign(element(), { hreflang:code, getAttribute: () => code===lang?'page':null }));
  const sent = [];
  const localStorage = {
    getItem:key => stash.get(key) || null,
    setItem:(key,value) => stash.set(key,value),
    removeItem:key => stash.delete(key)
  };
  const context = {
    document: { documentElement:{lang}, getElementById:id => objects[id], querySelectorAll: () => links },
    sessionStorage:localStorage, location:{protocol,hash:'#apply'},
    navigator:{ clipboard:{writeText:async()=>{}} },
    FormData:class { constructor(target){this.target=target;} get(key){return this.target.elements[key]?.value;} },
    fetch:async (url,options) => {sent.push({url,payload:JSON.parse(options.body)});return {ok:status<400,status,json:async()=>result};},
    console
  };
  vm.runInNewContext(source,context);
  return { form,objects,links,sent,stash,submit:()=>form.events.submit({preventDefault(){}}) };
}

test('frontend submits each locale and shows success in the chosen language', async () => {
  for (const [lang,parts] of Object.entries({hy:['Շնորհակալություն','Ուղարկել դիմումը'],ru:['Спасибо','Отправить заявку'],en:['Thank you','Submit application']})) {
    const page = mockPage(lang);
    await page.submit();
    assert.equal(page.sent.length,1);
    assert.equal(page.sent[0].url,'/api/apply');
    assert.equal(page.sent[0].payload.lang,lang);
    assert.equal(page.sent[0].payload.experience,'1to3');
    assert.ok(page.objects['form-message'].textContent.includes(parts[0]));
    assert.equal(page.objects['submit-button'].textContent,parts[1]);
    assert.ok(page.form.resetCalled);
  }
});

test('localized offline email fallback and validation', async () => {
  const page = mockPage('ru',{protocol:'file:'});
  await page.submit();
  assert.equal(page.sent.length,0);
  assert.ok(page.objects.ready.classes.has('show'));
  assert.match(page.objects.draft.value,/Опыт продаж: 1–3 года/);
  assert.match(page.objects['mail-link'].href,/^mailto:info@arminfo\.com\?/);
  const invalid = mockPage('en',{values:{phone:'23'}});
  await invalid.submit();
  assert.equal(invalid.sent.length,0);
  assert.match(invalid.objects['form-message'].textContent,/valid phone number/);
});

test('server error feedback is localized rather than displaying Armenian on English page', async () => {
  const page = mockPage('en',{status:503,result:{ok:false,code:'delivery',error:'Փոստային սխալ'}});
  await page.submit();
  assert.match(page.objects['form-message'].textContent,/mail system could not accept/);
  assert.ok(page.objects.ready.classes.has('show'));
  assert.equal(page.form.resetCalled,undefined);
});

test('language switch restores the unfinished application once without URL data', () => {
  const first = mockPage('hy');
  const link = first.links.find(x=>x.hreflang==='en');
  link.events.click({preventDefault(){}});
  assert.equal(link.hash,'#apply');
  const second = mockPage('en',{stash:first.stash,values:{name:'',phone:'',city:'',experience:'',pitch:''}});
  assert.equal(second.form.elements.name.value,'Test Name');
  assert.equal(second.form.elements.experience.value,'1to3');
  assert.equal(first.stash.size,0);
});
