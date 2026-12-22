import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { GUIDE_INTENTS, GUIDE_COPY, buildReadingPath, GUIDE_DIRECT, findDirectPage, taskForQuestion } from '../portfolio-guide-data.js';
import { NAVIGATOR_INDEX } from '../navigator-data.js';
import { GUIDE_EVIDENCE } from '../guide-evidence.js';
import { requestNvidiaSummary } from '../navigator.js';

const summaryRequest = { endpoint: 'https://worker.example/v1/navigate', query: 'WAGF', locale: 'en', turnstileToken: 'fixture-token' };
const summaryResponse = () => Response.json({ mode: 'nvidia', answer: 'See WAGF.', matches: [{ id: 'wagf', reason: 'Governance evidence.' }] });

test('overall request allows verification and transport overhead beyond the provider deadline', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  let signal, complete;
  const pending = requestNvidiaSummary({ ...summaryRequest, fetchImpl: async (_url, init) => {
    signal = init.signal;
    return new Promise(resolve => { complete = resolve; });
  } });
  context.mock.timers.tick(21500);
  const prematurelyAborted = signal.aborted;
  complete(summaryResponse());
  assert.equal((await pending).matches[0].record.id, 'wagf');
  assert.equal(prematurelyAborted, false);
});

test('overall request still aborts at its bounded 30-second deadline', async context => {
  context.mock.timers.enable({ apis: ['setTimeout'] });
  const pending = requestNvidiaSummary({ ...summaryRequest, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => {
    init.signal.addEventListener('abort', () => reject(new DOMException('Timed out', 'AbortError')), { once: true });
  }) });
  const rejected = assert.rejects(pending, { name: 'AbortError' });
  context.mock.timers.tick(30000);
  await rejected;
});

test('changing context cancels the request immediately despite the overall deadline', async () => {
  const controller = new AbortController();
  const pending = requestNvidiaSummary({ ...summaryRequest, signal: controller.signal, fetchImpl: async (_url, init) => new Promise((_resolve, reject) => {
    init.signal.addEventListener('abort', () => reject(new DOMException('Cancelled', 'AbortError')), { once: true });
  }) });
  const rejected = assert.rejects(pending, { name: 'AbortError' });
  controller.abort();
  await rejected;
});

test('bilingual named-tool entries retain their requested repository as the first local result', () => {
  for (const record of GUIDE_EVIDENCE.filter(item => item.kind === 'tool')) {
    const name = record.id.slice(5);
    for (const locale of ['en', 'zh-TW']) {
      const query = locale === 'en' ? `When should I use ${name}?` : `何時適合使用 ${name}？`;
      assert.equal(buildReadingPath('tools', locale, { query }).matches[0].record.id, record.id, query);
    }
  }
});

test('three bilingual intents are research-centered and use controlled sources', () => {
  assert.deepEqual(GUIDE_INTENTS.map(item => item.id), ['research', 'observatory', 'tools']);
  assert.ok(GUIDE_INTENTS.every(item => !item.href));
  for (const locale of ['en', 'zh-TW']) {
    for (const id of ['research', 'observatory', 'tools']) {
      const path = buildReadingPath(id, locale);
      assert.equal(path.matches.length, 3);
      assert.ok(path.intro.length > 20);
      for (const match of path.matches) {
        assert.ok(NAVIGATOR_INDEX.records.includes(match.record));
        assert.ok(match.record.title[locale] && match.reason);
      }
    }
    assert.match(GUIDE_COPY[locale].privacy, /outside AI service|外部 AI 服務/);
    assert.doesNotMatch(Object.values(GUIDE_COPY[locale]).join(' '), /nvidia/i);
    assert.ok(GUIDE_COPY[locale].fallback);
  }
  assert.deepEqual(Object.keys(GUIDE_COPY.en), Object.keys(GUIDE_COPY['zh-TW']));
});

test('everyday questions open the page that answers them, and research questions still reach the AI', () => {
  for (const [query, page] of [
    ['可以看你的履歷嗎？', 'documents'], ['Can I see the CV?', 'documents'], ['Do you have a résumé?', 'documents'],
    ['怎麼聯絡你？', 'contact'], ['How can I contact you?', 'contact'],
    ['你在找實習嗎？', 'hire'], ['Is Wenyu looking for an internship?', 'hire'], ['你什麼時候畢業？', 'hire'], ['你會用 Python 嗎？', 'hire'],
    ['怎麼聘用你？', 'hire'], ['我們公司有職缺', 'hire'], ['可以面試你嗎？', 'hire'], ['想請你來上班', 'hire'], ['How can I hire you?', 'hire'], ['Can we interview you?', 'hire'], ['We have a job opening', 'hire'],
    ['你發表過哪些論文？', 'publications'], ['What papers have you published?', 'publications'],
    ['邱文昱是誰？', 'about'], ['Who is Wenyu?', 'about'], ['你讀哪間學校？', 'about'],
    ['可以合作嗎', 'contact'], ['想邀請你來演講', 'contact'], ['你會來演講嗎？', 'contact'], ['Can we collaborate?', 'contact'], ['Would you give a talk at our lab?', 'contact'], ['有哪些演講？', 'publications'],
    ['邱文昱', 'about'], ['Wenyu Chiou', 'about'], ['台灣', 'about'], ['你在台灣做過什麼研究？', 'about'],
    ['哪個開源工具最多星？', 'open-source'], ['最近在做什麼？', 'public-updates'],
  ]) assert.equal(findDirectPage(query, 'zh-TW')?.matches[0].record.id, page, query);
  for (const query of ['', '   ', 'AI 的決策和真人的決策有什麼不同？', 'How do AI decisions differ from human decisions?', '哪些工具適合整理文獻與科研工作流？', '哪個工具可以幫我寫論文？',
    'Which tools help me review published papers?', '淹水前大家會買保險嗎？', '租屋的人怎麼辦？', 'Do renters move after floods?', 'When should I use zotero-skills?', '多代理可以合作嗎？', '人跟 AI 可以合作嗎？', 'Can agents collaborate with you in the loop?', ...GUIDE_INTENTS.flatMap(intent => Object.values(intent.query))]) {
    assert.equal(findDirectPage(query), null, query);
  }
  for (const item of GUIDE_DIRECT) {
    assert.equal(new Set([item.page, ...item.next]).size, 3);
    for (const id of [item.page, ...item.next]) assert.ok(NAVIGATOR_INDEX.records.some(record => record.id === id), id);
    assert.ok(item.answer.en && item.answer['zh-TW']);
  }
});

test('a question about tools shows the tools without picking the topic first', () => {
  for (const query of ['你的工具可以幫我寫論文嗎？', '哪些工具適合整理文獻與科研工作流？', 'Which tool helps with a literature review?', 'Can it help me write a paper?']) {
    const task = taskForQuestion(query, 'research');
    assert.equal(task, 'tools', query);
    assert.ok(buildReadingPath(task, 'zh-TW', { query }).matches.every(match => match.record.id.startsWith('repo-')), query);
  }
  for (const query of ['', 'AI 的決策和真人的決策有什麼不同？', 'How do validators change agent decisions?', ...Object.values(GUIDE_INTENTS[0].query)]) assert.equal(taskForQuestion(query, 'research'), 'research', query);
  assert.equal(taskForQuestion('Which tool is this?', 'observatory'), 'observatory');
});

test('a question about a study leaves the tools and puts that study first', () => {
  for (const [query, first] of [['找洪水模型', 'floodabm'], ['flood model', 'floodabm'], ['FLOODABM', 'floodabm'], ['洪水保險', 'human-grounded-llm-evaluation'], ['household survey', 'human-grounded-llm-evaluation']]) {
    const task = taskForQuestion(query, 'tools');
    assert.equal(task, 'research', query);
    assert.equal(buildReadingPath(task, 'zh-TW', { query }).matches[0].record.id, first, query);
  }
  assert.equal(buildReadingPath('research', 'en', { query: 'How do validators change agent decisions?' }).matches[0].record.id, 'wagf');
  for (const query of ['', '有哪些工具？', 'Which tool simulates floods?', 'research-hub']) assert.equal(taskForQuestion(query, 'tools'), 'tools', query);
});

test('reading paths reject unsupported intents instead of interpreting arbitrary content', () => {
  for (const id of ['', 'collaboration', '__proto__', '<script>alert(1)</script>']) {
    assert.throws(() => buildReadingPath(id), /Unknown reading path/);
  }
  assert.deepEqual(buildReadingPath('research', 'unsupported'), buildReadingPath('research', 'en'));
});

test('curated social display does not mislabel a snapshot check as a post publication date', () => {
  const updates = JSON.parse(readFileSync('data/updates.json', 'utf8'));
  const posts = updates.items.filter(item => item.type.en === 'LinkedIn');
  assert.ok(posts.length >= 1 && posts.length <= 3);
  assert.ok(posts.every(item => /^https:\/\/www\.linkedin\.com\/(?:posts\/|feed\/update\/urn:li:activity:)/.test(item.url)));
  assert.equal(new Set(posts.map(item => item.url)).size, posts.length);
  assert.ok(posts.every(item => item.title.en && item.title['zh-TW'] && item.summary.en && item.summary['zh-TW']));
  const app = readFileSync('app.jsx', 'utf8');
  assert.doesNotMatch(app, /dateTime=\{updatesData\.checkedAt\}/);
});
