/* المزوّدات: وضع تجريبي + Gemini + Groq + وسيط. كل النداءات من المتصفح، المفتاح محفوظ محليًا. */
(function () {
  'use strict';

  const DEMO_NOTE = '';

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function firstLine(text, max) {
    const clean = String(text || '').replace(/\s+/g, ' ').trim();
    return clean.length > max ? clean.slice(0, max) + '…' : clean;
  }

  const DEMO = {
    research: (cmd) => [
      'تمام، استلمت: «' + firstLine(cmd, 120) + '»',
      '',
      'خطتي كباحث:',
      '١. أكتب سؤال البحث في صيغة قابلة للقياس، وأحدد اللي هيعتبر إجابة.',
      '٢. أجمع من ٣ مصادر مختلفة على الأقل (مصدر رسمي، تقرير، ومقال عملي).',
      '٣. أفصل بين اللي اتأكدت منه واللي لسه تخمين.',
      '٤. أطلعلك ملخص في ٥ نقاط، وتحت كل نقطة اللينك بتاعها.',
      '',
      'سؤال واحد قبل ما أبدأ: عايز النتيجة عربية ولا إنجليزي؟ وكام مصدر يكفيك؟',
    ].join('\n'),
    growth: (cmd) => [
      'استلمت: «' + firstLine(cmd, 120) + '»',
      '',
      'هبدأ بفرضية واحدة واضحة:',
      'الفرضية: لو غيّرنا العرض الأول في الصفحة، نسبة اللي يسيب رقمه هتزيد.',
      '',
      'خطة التجربة:',
      '١. نسختين (A/B) بنفس المحتوى وأول سطر مختلف بس.',
      '٢. مدة ٧ أيام أو ٣٠٠ زيارة، اللي يجي الأول.',
      '٣. المقياس: نسبة التسجيل، مش عدد الزيارات.',
      '',
      'محتاج منك: رقم الزيارات اليومي الحالي، وقناة الجذب الأساسية.',
    ].join('\n'),
    dev: (cmd) => [
      'استلمت: «' + firstLine(cmd, 120) + '»',
      '',
      'هقسمها كده:',
      '١. واجهة: الشاشة الأساسية + حالات فاضية + رسالة خطأ مفهومة.',
      '٢. منطق: دالة واحدة لكل خطوة، والبيانات تتحفظ محليًا.',
      '٣. اختبار: أفتحها على الموبايل قبل أي حاجة، وأجرب أسوأ حالة (نت مقطوع).',
      '',
      'معيار القبول: تفتح في أقل من ثانية، وتشتغل من غير إنترنت في الوضع التجريبي.',
      '',
      'سؤال: ده يتحفظ محلي بس، ولا محتاج مشاركة بين أجهزة؟',
    ].join('\n'),
    product: (cmd) => [
      'استلمت: «' + firstLine(cmd, 120) + '»',
      '',
      'هكتبها كمواصفة قصيرة:',
      'المشكلة: العميل مش عارف يوصل لحاجة معينة بسرعة.',
      'الحل: خطوة واحدة واضحة في أول الشاشة.',
      'مش هعمل: تسجيل دخول، إشعارات، أو أي إعدادات في أول نسخة.',
      '',
      'المخرَج: نسخة أولى في يومين، وبعدها نقيس ونشيل اللي مش مستخدم.',
      '',
      'سؤال: مين أول ٣ ناس هيجربوها؟',
    ].join('\n'),
    ops: (cmd) => [
      'استلمت: «' + firstLine(cmd, 120) + '»',
      '',
      'سجّلتها في قائمة الشغل، ورتبتها كده:',
      '١. خطوة النهاردة (٥ دقايق).',
      '٢. خطوة بكرة (تحتاج إذن منك).',
      '٣. حاجة مؤجلة لحد ما توصل معلومة ناقصة.',
      '',
      'هفكرك بالخطوة الأولى بس، لأن الباقي ملوش لازمة دلوقتي.',
    ].join('\n'),
    manager: (cmd) => [
      'استلمت: «' + firstLine(cmd, 120) + '»',
      '',
      'هوزعها على الفريق كده:',
      '• الباحث: يجيب المعلومات الناقصة.',
      '• المطوّر: يبني النسخة الأولى.',
      '• مسؤول النمو: يجهز طريقة العرض والتجربة.',
      '',
      'وهتابع بنفسي إن كل واحد سلّم، وأرجعلك بملخص واحد بدل ما تكلم كل واحد لوحده.',
    ].join('\n'),
    default: (cmd) => [
      'استلمت: «' + firstLine(cmd, 120) + '»',
      '',
      'خطتي:',
      '١. أفهم المطلوب بالظبط وأسألك لو فيه حاجة ناقصة.',
      '٢. أنفذ أبسط نسخة تنفع.',
      '٣. أوريك النتيجة قبل ما أكمّل.',
      '',
      'قوللي أبدأ ولا فيه تفصيلة تحب تضيفها؟',
    ].join('\n'),
  };

  function demoReply(agent, command) {
    const track = (agent && agent.track) || 'default';
    const fn = DEMO[track] || DEMO.default;
    return fn(command || '');
  }

  function errText(msg) {
    return String(msg || 'خطأ غير معروف');
  }

  // تنقية أي مفتاح أو سر من رسايل الخطأ قبل ما تتعرض أو تتحفظ.
  const SECRETS = [];

  function registerSecret(value) {
    const v = String(value || '').trim();
    if (v.length >= 6 && SECRETS.indexOf(v) === -1) SECRETS.push(v);
  }

  // أي مفتاح جوه عنوان (زي ?key=...) بيتسجل كسر ويتشال من رسايل الخطأ.
  function registerFromUrl(url) {
    const s = String(url || '');
    const re = /[?&]([^=&#]+)=([^&#\s]+)/g;
    let m;
    while ((m = re.exec(s))) {
      let name = m[1];
      let value = m[2];
      try { name = decodeURIComponent(name); value = decodeURIComponent(value); } catch (e) { /* سيبها زي ما هي */ }
      if (/^(key|apikey|api_key|token|access_token|secret)$/i.test(name)) registerSecret(value);
    }
  }

  function scrub(text) {
    let s = String(text === undefined || text === null ? '' : text);
    s = s.replace(/((?:key|api_key|apiKey|token|access_token|secret)=)[^&\s"'<>|]+/gi, '$1[محذوف]');
    s = s.replace(/(Bearer\s+)[A-Za-z0-9._\-]{6,}/gi, '$1[محذوف]');
    s = s.replace(/(x-ao-secret\s*[:=]\s*)\S+/gi, '$1[محذوف]');
    SECRETS.forEach((sec) => {
      s = s.split(sec).join('[محذوف]');
      let enc = '';
      try { enc = encodeURIComponent(sec); } catch (e) { enc = ''; }
      if (enc && enc !== sec) s = s.split(enc).join('[محذوف]');
    });
    return s;
  }

  function parseGemini(data) {
    const cand = data && data.candidates && data.candidates[0];
    const parts = cand && cand.content && cand.content.parts;
    if (Array.isArray(parts)) {
      const text = parts.map((p) => p && p.text ? p.text : '').join('').trim();
      if (text) return text;
    }
    if (data && data.promptFeedback && data.promptFeedback.blockReason) {
      throw new Error('الموديل رفض الطلب (' + data.promptFeedback.blockReason + ')');
    }
    throw new Error('رد فاضي من Gemini');
  }

  function parseOpenAI(data) {
    const choice = data && data.choices && data.choices[0];
    const text = choice && choice.message && choice.message.content;
    if (typeof text === 'string' && text.trim()) return text.trim();
    throw new Error('رد فاضي من المزوّد');
  }

  function parseProxy(data) {
    if (typeof data === 'string' && data.trim()) return data.trim();
    if (!data || typeof data !== 'object') throw new Error('الوسيط رجّع رد مش مفهوم');
    if (typeof data.text === 'string' && data.text.trim()) return data.text.trim();
    if (typeof data.reply === 'string' && data.reply.trim()) return data.reply.trim();
    if (typeof data.output === 'string' && data.output.trim()) return data.output.trim();
    if (data.choices) return parseOpenAI(data);
    if (data.candidates) return parseGemini(data);
    throw new Error('الوسيط رجّع JSON من غير نص');
  }

  async function request(url, options, timeoutMs) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), timeoutMs || 60000);
    let res;
    try {
      res = await fetch(url, Object.assign({}, options, { signal: ctrl.signal }));
    } catch (e) {
      clearTimeout(timer);
      if (e && e.name === 'AbortError') throw new Error('الطلب اتأخر أكتر من دقيقة واتلغى');
      throw new Error('مش قادر أوصل للمزوّد. يا إما النت واقف، يا إما المتصفح رفض الطلب (CORS). جرّب الوسيط.');
    }
    clearTimeout(timer);
    const raw = await res.text();
    if (!res.ok) {
      let detail = raw;
      try {
        const j = JSON.parse(raw);
        detail = (j.error && (j.error.message || j.error.status)) || j.message || raw;
      } catch (e) { /* نص عادي */ }
      throw new Error('رفض من المزوّد (' + res.status + '): ' + firstLine(detail, 220));
    }
    try {
      return JSON.parse(raw);
    } catch (e) {
      return raw;
    }
  }

  const GEMINI_DEFAULT = 'gemini-2.0-flash';
  const GROQ_DEFAULT = 'llama-3.3-70b-versatile';

  async function callModel(cfg, payload) {
    registerSecret(cfg && cfg.apiKey);
    registerSecret(cfg && cfg.proxyToken);
    registerFromUrl(cfg && cfg.proxyUrl);
    try {
      return await callModelRaw(cfg, payload);
    } catch (e) {
      const message = e && e.message ? e.message : String(e);
      const clean = scrub(message);
      const err = new Error(clean);
      err.provider = e && e.provider;
      throw err;
    }
  }

  async function callModelRaw(cfg, payload) {
    const provider = cfg.provider || 'demo';
    const system = payload.system || '';
    const messages = payload.messages || [];
    const timeoutMs = payload.timeoutMs || 60000;

    if (provider === 'demo') {
      await new Promise((r) => setTimeout(r, 700 + Math.random() * 900));
      return { text: demoReply(payload.agent, payload.command), provider: 'demo' };
    }

    if (provider === 'gemini') {
      const key = (cfg.apiKey || '').trim();
      if (!key) throw new Error('مفيش مفتاح Gemini محفوظ. افتح الإعدادات وحطه.');
      const model = (cfg.model || GEMINI_DEFAULT).trim() || GEMINI_DEFAULT;
      const contents = messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
      const body = {
        contents,
        generationConfig: { temperature: 0.8, maxOutputTokens: 1200 },
      };
      if (system) body.system_instruction = { parts: [{ text: system }] };
      const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
        encodeURIComponent(model) + ':generateContent?key=' + encodeURIComponent(key);
      const data = await request(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }, timeoutMs);
      return { text: parseGemini(data), provider: 'gemini' };
    }

    if (provider === 'groq') {
      const key = (cfg.apiKey || '').trim();
      if (!key) throw new Error('مفيش مفتاح Groq محفوظ. افتح الإعدادات وحطه.');
      const model = (cfg.model || GROQ_DEFAULT).trim() || GROQ_DEFAULT;
      const msgs = system ? [{ role: 'system', content: system }].concat(messages) : messages;
      const data = await request('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer ' + key,
        },
        body: JSON.stringify({ model, messages: msgs, temperature: 0.8, max_tokens: 1200 }),
      }, timeoutMs);
      return { text: parseOpenAI(data), provider: 'groq' };
    }

    if (provider === 'proxy') {
      const url = (cfg.proxyUrl || '').trim();
      if (!url) throw new Error('مفيش عنوان وسيط محفوظ. افتح الإعدادات وحطه.');
      if (!/^https?:\/\//i.test(url)) throw new Error('عنوان الوسيط لازم يبدأ بـ https://');
      const proxyHeaders = { 'Content-Type': 'application/json' };
      if (cfg.proxyToken) proxyHeaders['x-ao-secret'] = cfg.proxyToken;
      const data = await request(url, {
        method: 'POST',
        headers: proxyHeaders,
        body: JSON.stringify({
          provider: cfg.proxyProvider || 'gemini',
          model: cfg.model || '',
          system,
          messages,
          agent: payload.agent ? { name: payload.agent.name, role: payload.agent.role } : undefined,
        }),
      }, timeoutMs);
      return { text: parseProxy(data), provider: 'proxy' };
    }

    throw new Error('مزوّد غير معروف: ' + provider);
  }

  async function testConnection(cfg) {
    const res = await callModel(cfg, {
      system: 'انت مساعد مختصر. رد في كلمة واحدة.',
      messages: [{ role: 'user', content: 'قول: تمام' }],
      agent: { name: 'اختبار', role: 'اختبار', track: 'default' },
      command: 'اختبار اتصال',
      timeoutMs: 30000,
    });
    return res;
  }

  window.AOProviders = {
    callModel,
    testConnection,
    demoReply,
    GEMINI_DEFAULT,
    GROQ_DEFAULT,
    DEMO_NOTE,
  };
})();
