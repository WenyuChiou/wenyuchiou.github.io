import { NAVIGATOR_INDEX } from './navigator-data.js';
import { GUIDE_EVIDENCE } from './guide-evidence.js';
import { namedGuideTools } from './guide-protocol.js';

export const GUIDE_INTENTS = [
  {
    id: 'research',
    label: { en: 'The research', 'zh-TW': '研究在做什麼' },
    query: { en: 'Why evaluate AI decisions with human behavior evidence?', 'zh-TW': '為什麼用人類行為證據評估 AI 決策？' },
    intro: {
      en: 'First, does AI decide the way people do? Then, how do household choices change flood losses?',
      'zh-TW': '先看 AI 的決定像不像真人，再看家戶的選擇怎麼影響洪災損失。',
    },
    evidence: ['human-grounded-llm-evaluation', 'wagf', 'floodabm'],
    reasons: {
      en: ['Why compare generated decisions with measured human behavior?', 'How can validators block a proposal before it changes state?', 'What happens when simulated household decisions affect later losses?'],
      'zh-TW': ['為什麼要用實測人類行為檢查生成決策？', '驗證器如何在提案改變狀態前阻擋錯誤？', '模擬家戶的選擇如何影響後續損失？'],
    },
  },
  {
    id: 'observatory',
    label: { en: 'A decision example', 'zh-TW': '看決策示例' },
    query: { en: 'Explain this synthetic scene and what I should inspect next.', 'zh-TW': '解釋目前的合成場景，以及接下來值得檢查什麼。' },
    intro: { en: 'See the current example, what was checked, and what happened next.', 'zh-TW': '看目前的示例：AI 決定了什麼、檢查了什麼、結果如何。' },
    evidence: ['human-grounded-llm-evaluation', 'wagf', 'floodabm'],
    reasons: { en: ['Compare measured and generated behavior.', 'Inspect the boundary before a state change.', 'Follow simulated household consequences.'], 'zh-TW': ['比較實測與生成行為。', '檢查狀態改變前的邊界。', '追蹤模擬家戶的後果。'] },
  },
  {
    id: 'tools',
    label: { en: 'Find a tool', 'zh-TW': '找工具' },
    query: { en: 'Which tools could help me organize literature and research workflows?', 'zh-TW': '哪些工具適合整理文獻與科研工作流？' },
    intro: {
      en: 'Start with the research skills, then the shared workspace, then teams of agents.',
      'zh-TW': '先看科研技能，再看整合文獻的工作區，最後看多代理協作。',
    },
    evidence: ['repo-ai-research-skills', 'repo-research-hub', 'repo-agent-collab-skills'],
    reasons: {
      en: ['Start with portable research skills and explicit evidence handoffs.', 'Use an executable research workflow with recoverable state.', 'Scope, reconcile, and accept multi-agent work.'],
      'zh-TW': ['從可攜式科研技能與明確的證據交接開始。', '使用可執行且狀態可復原的科研工作流。', '界定、整合與驗收多代理工作。'],
    },
  },
];

// Everyday questions one page already answers: no AI, no human check, no waiting.
// `page` is a navigator record; `next` lists the pages shown below it; `shortcut` puts it on the opening screen.
export const GUIDE_DIRECT = [
  {
    page: 'documents', next: ['hire', 'publications'], shortcut: { en: 'Résumé & CV', 'zh-TW': '履歷' },
    pattern: /(?<![a-z])(cv|r[eé]sum[eé]s?|curriculum vitae)(?![a-z])|履歷|简历|簡歷/i,
    answer: { en: 'Download the résumé or the academic CV here, in English or Chinese.', 'zh-TW': '業界履歷和學術履歷都能在這裡下載，有中文和英文版。' },
  },
  {
    page: 'contact', next: ['hire', 'public-updates'], shortcut: { en: 'Contact', 'zh-TW': '聯絡' },
    pattern: /\b(contact|e-?mail|get in touch|reach (you|wenyu))\b|聯絡|聯繫|信箱|寄信/i,
    answer: { en: 'My email and social profiles are all here.', 'zh-TW': 'Email 和社群連結都在這裡。' },
  },
  {
    page: 'contact', next: ['publications', 'hire'],
    // agents or models working together is a research question, not an invitation
    pattern: /^(?!.*(代理|模型|[和跟與] ?AI|AI ?[和跟與]|\bagents?\b|\bmodels?\b)).*(\b(collaborat(e|ing|ion|ions) with (you|wenyu)|(can|could|may) (we|i) collaborat\w*|open to collaborat\w*|(work|working) (with you|with wenyu|together)|invite (you|wenyu)|(guest|invited) (talk|lecture|speaker)|give (us )?a (talk|lecture)|speak at)\b|(可以|可不可以|能|能不能|想|有興趣|跟你|和你|與你|找你|一起)合作|合作(嗎|機會|邀約|意願)|研究合作|邀請|邀約|來演講|來分享|來授課)/i,
    answer: { en: 'Yes, email me about a collaboration or a talk.', 'zh-TW': '歡迎。合作或演講邀請，寄 Email 給我最快。' },
  },
  {
    page: 'hire', next: ['documents', 'contact'],
    pattern: /\b(internships?|hiring|(hire|employ|interview) (you|wenyu)|job (openings?|offers?|opportunit(y|ies))|(position|role|job) for you|recruit(er|ing)?|full-time|availability|graduat(e|ing|ion)|looking for (a |an )?(job|work|role))\b|實習|找工作|求職|應徵|招募|招聘|聘用|聘請|[雇僱]用|錄用|面試|職缺|工作機會|來上班|全職|畢業/i,
    answer: { en: 'I am open to Summer 2027 internships and expect my Ph.D. in December 2027.', 'zh-TW': '我正在找 2027 年暑期實習，預計 2027 年 12 月取得博士學位。' },
  },
  {
    page: 'publications', next: ['research', 'documents'], shortcut: { en: 'Papers & posters', 'zh-TW': '論文與海報' },
    pattern: /\b(publications?|published|your papers?|which papers?|what papers?|posters?|journal articles?)\b|發表|哪些論文|你的論文|著作|海報|期刊|演講/i,
    answer: { en: 'Every paper, poster, and talk is here. Click a picture to open it.', 'zh-TW': '論文、海報和演講都在這裡，點圖就能打開。' },
  },
  {
    page: 'about', next: ['research', 'documents'],
    pattern: /^\W*(wenyu([ -]chiou)?|chiou,? wenyu)\W*$|^[\s?？。!！]*(邱文昱|文昱|邱同學|邱先生)[\s?？。!！]*$|\bwho (is wenyu|are you|is he|is she|are they)\b|\b(your|wenyu.s) (background|education|school|university)\b|\bwhere (do|did) you study\b|是誰|你是什麼人|自我介紹|哪間學校|哪所學校|讀哪|在哪裡念書|學歷|你的背景/i,
    answer: { en: 'I am a Ph.D. candidate in civil and environmental engineering at Lehigh University. I study how households respond to floods.', 'zh-TW': '我是 Lehigh University 土木與環境工程博士候選人，研究家戶怎麼面對洪災。' },
  },
  {
    page: 'about', next: ['publications', 'documents'],
    pattern: /^\W*taiwan\W*$|\b(in|from) taiwan\b|\bnational central university\b|^[\s?？]*[台臺]灣[\s?？]*$|在[台臺]灣|[台臺]灣人|中央大學/i,
    answer: { en: 'I studied water and groundwater in Taiwan, at National Central University, before moving to Lehigh.', 'zh-TW': '我在中央大學念水文，做過台灣的水庫和地下水研究，之後才到 Lehigh。' },
  },
  {
    page: 'hire', next: ['expertise', 'open-source'],
    pattern: /\b(python|matlab|programming|your skills|what can you do|technical skills)\b|程式語言|你會什麼|你會用|會寫程式|你的專長|什麼技能/i,
    answer: { en: 'Python, R, and MATLAB, plus LLM and agent tools. The full list is on this page.', 'zh-TW': '主要用 Python、R 和 MATLAB，也用 LLM 和代理工具。完整清單在這一頁。' },
  },
  {
    page: 'open-source', next: ['expertise', 'public-updates'],
    pattern: /\b(most stars|how many stars|your github|github (account|profile))\b|最多星|幾顆星|星數|你的 ?github/i,
    answer: { en: 'All my open-source tools and their star counts are here.', 'zh-TW': '所有開源工具和星數都在這裡。' },
  },
  {
    page: 'public-updates', next: ['open-source', 'publications'],
    pattern: /\b(linkedin|latest news|recent posts?|what are you working on)\b|近況|最近在做|最新動態/i,
    answer: { en: 'I post updates on LinkedIn.', 'zh-TW': '我在 LinkedIn 分享近況。' },
  },
];

// A question about tools, or about the research itself, still goes to the evidence and the AI explanation.
const NOT_DIRECT = /\b(tools?|skills? (for|to)|repo(sitory|sitories)?|organi[sz]e|workflows?|review(ing)?|writ(e|ing))\b|工具|整理|撰寫|寫論文|審查|工作流/i;

/* Someone asking for a tool gets the tools, even when no topic was picked first. */
const TOOL_QUESTION = /\b(tools?|skills? (for|to)|plugins?|repo(sitory|sitories)?|literature (review|search)|peer review|help me (write|review|organi[sz]e))\b|工具|外掛|文獻(整理|回顧|搜尋)|整理文獻|寫論文|審稿/i;

/* Someone who picked the tools and then asks about the studies gets the studies. */
const STUDY_QUESTION = /\b(floods?|flooding|insurance|households?|surveys?|floodabm|wagf)\b|洪水|洪災|淹水|保險|家戶|問卷/i;

export function taskForQuestion(query, activeTask) {
  const text = String(query || '').normalize('NFKC');
  if (activeTask === 'research' && TOOL_QUESTION.test(text)) return 'tools';
  if (activeTask === 'tools' && STUDY_QUESTION.test(text) && !TOOL_QUESTION.test(text)) return 'research';
  return activeTask;
}

/* The study a question names comes first; the other two follow in their usual order. */
const STUDY_FIRST = [
  ['floodabm', /\bfloodabm\b|\bflood (models?|simulat\w*|loss(es)?|damages?)\b|(洪水|洪災|淹水)的?(模型|模擬|損失)/i],
  ['wagf', /\bwagf\b|\bvalidators?\b|\bguardrails?\b|代理治理|檢查規則/i],
];

export function findDirectPage(query, locale = 'en') {
  const language = locale === 'zh-TW' ? 'zh-TW' : 'en';
  const text = String(query || '').normalize('NFKC');
  if (!text.trim() || NOT_DIRECT.test(text) && !/最多星|幾顆星|星數|\b(most|how many) stars\b/i.test(text)) return null;
  const found = GUIDE_DIRECT.find(item => item.pattern.test(text));
  if (!found) return null;
  const records = [found.page, ...found.next].map(id => NAVIGATOR_INDEX.records.find(record => record.id === id));
  return { answer: found.answer[language], matches: records.map(record => ({ record, reason: record.summary[language] })) };
}

export function buildReadingPath(intentId, locale = 'en', { query = '', context = null } = {}) {
  const language = locale === 'zh-TW' ? 'zh-TW' : 'en';
  const intent = GUIDE_INTENTS.find(item => item.id === intentId && item.evidence);
  if (!intent) throw new TypeError('Unknown reading path');
  let ids = intent.evidence;
  if (intentId === 'observatory' && context) {
    const first = { evaluation: 'human-grounded-llm-evaluation', governance: 'wagf', simulation: 'floodabm' }[context.lens];
    if (first) ids = [first, ...ids.filter(id => id !== first)];
  }
  if (intentId === 'research' && query) {
    const first = STUDY_FIRST.find(([, pattern]) => pattern.test(query.normalize('NFKC')))?.[0];
    if (first) ids = [first, ...ids.filter(id => id !== first)];
  }
  if (intentId === 'tools' && query) {
    const needle = query.toLocaleLowerCase();
    const named = new Set(namedGuideTools(query, GUIDE_EVIDENCE).map(record => record.id));
    ids = GUIDE_EVIDENCE.filter(record => record.kind === 'tool').map((record, index) => ({ record, index, named: Number(named.has(record.id)), score: record.keywords[language].reduce((score, word) => score + (needle.includes(word.toLocaleLowerCase()) ? 1 : 0), 0) })).sort((a, b) => b.named - a.named || b.score - a.score || a.index - b.index).slice(0, 3).map(item => item.record.id);
  }
  return {
    intro: intent.intro[language],
    matches: ids.map((id) => {
      const record = NAVIGATOR_INDEX.records.find(item => item.id === id);
      const evidence = GUIDE_EVIDENCE.find(item => item.id === id);
      if (!record) throw new Error('Reading path references unknown evidence');
      return { record, reason: evidence.why[language], limitations: evidence.limitations[language], source: evidence.source };
    }),
  };
}

export const GUIDE_COPY = {
  en: {
    launch: 'AI guide', launchShort: 'AI guide', launchScope: 'Research · decisions · tools',
    eyebrow: 'AI guide', title: 'What would you like to *know*?',
    intro: 'Pick a topic, or just ask.',
    placeholder: 'Type a question', submit: 'Get AI explanation',
    beginner: 'Plain words', method: 'With methods', depthLabel: 'Explain it in', contextLabel: 'Current synthetic view', viewAction: 'Inspect suggested view', why: 'Why it matters', how: 'How it works', contribution: 'What it contributes', boundaries: 'Conditions & limits', source: 'Original source', evidence: 'Related pages',
    ready: '', direct: 'No AI needed', open: 'Open the page', matching: 'Pages from this site', verifying: 'Complete the human check above to continue…', loading: 'Preparing your guide…',
    generatedReady: 'Here is the answer',
    local: 'Pages from this site', semantic: 'Closest pages from this site',
    fallback: 'The AI explanation is not available right now. These pages may answer your question.',
    unsupported: 'This site has nothing on that. These pages may still help.',
    privacy: 'This sends your question to an outside AI service. This site does not save it.',
  },
  'zh-TW': {
    launch: 'AI 導覽', launchShort: 'AI 導覽', launchScope: '研究 · 決策 · 工具',
    eyebrow: 'AI 導覽', title: '想知道*什麼*？',
    intro: '點一個主題，或直接問。',
    placeholder: '輸入問題', submit: '取得 AI 講解',
    beginner: '白話', method: '講方法', depthLabel: 'AI 怎麼講', contextLabel: '目前的合成檢視', viewAction: '查看建議位置', why: '為什麼重要', how: '怎麼做', contribution: '帶來什麼', boundaries: '條件與限制', source: '原始來源', evidence: '相關頁面',
    ready: '', direct: '這題不用等 AI', open: '打開這一頁', matching: '站內相關頁面', verifying: '請先完成上方的真人驗證…', loading: '正在準備導覽…',
    generatedReady: '回答好了',
    local: '站內相關頁面', semantic: '站內最相關的頁面',
    fallback: 'AI 講解目前無法使用。這些頁面可能有你要的答案。',
    unsupported: '這題網站上沒有資料，可以先看看這些頁面。',
    privacy: '按下後，問題會送到外部 AI 服務；本站不儲存。',
  },
};
