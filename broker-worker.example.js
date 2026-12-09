/*
  وسيط اختياري لمكتب الوكلاء (Cloudflare Worker).
  وظيفته: يخلي المفتاح بعيد عن المتصفح، والتطبيق يكلمه بدل المزوّد.

  خطوات النشر (اختيارية بالكامل، التطبيق شغال من غيرها):
  1) من لوحة Cloudflare: Workers & Pages ← Create ← Worker، الصق الملف ده.
  2) Settings ← Variables: ضيف
       PROVIDER = gemini أو groq
       MODEL    = اسم الموديل
       API_KEY  = مفتاح المزوّد (نوعه Secret)
       SHARED_SECRET = أي كلمة سر تخترعها
  3) في التطبيق: الإعدادات ← المزوّد = «وسيط»، وحط عنوان الـWorker في «عنوان الوسيط»،
     ونفس SHARED_SECRET في خانة «السر المشترك».

  ملاحظة أمان: الـWorker ده بيفتح باب على رصيدك، فمتسيبهوش من غير SHARED_SECRET،
  وامسحه أول ما تخلص لو مش محتاجه.
*/

const GEMINI_URL = (model) =>
  'https://generativelanguage.googleapis.com/v1beta/models/' +
  encodeURIComponent(model) + ':generateContent';

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

export default {
  async fetch(request, env) {
    const cors = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Headers': 'Content-Type, x-ao-secret',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'POST only' }, 405, cors);

    if (env.SHARED_SECRET && request.headers.get('x-ao-secret') !== env.SHARED_SECRET) {
      return json({ error: 'unauthorized' }, 401, cors);
    }

    let body;
    try {
      body = await request.json();
    } catch (e) {
      return json({ error: 'bad json' }, 400, cors);
    }

    const provider = (body.provider || env.PROVIDER || 'gemini').toLowerCase();
    const model = body.model || env.MODEL || (provider === 'groq' ? 'llama-3.3-70b-versatile' : 'gemini-2.0-flash');
    const system = body.system || '';
    const messages = Array.isArray(body.messages) ? body.messages : [];

    try {
      if (provider === 'groq') {
        const msgs = system ? [{ role: 'system', content: system }].concat(messages) : messages;
        const res = await fetch(GROQ_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.API_KEY },
          body: JSON.stringify({ model, messages: msgs, temperature: 0.8, max_tokens: 1200 }),
        });
        const data = await res.json();
        if (!res.ok) return json({ error: data }, res.status, cors);
        const text = data && data.choices && data.choices[0] && data.choices[0].message
          ? data.choices[0].message.content : '';
        return json({ text }, 200, cors);
      }

      const contents = messages.map((m) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }],
      }));
      const payload = { contents, generationConfig: { temperature: 0.8, maxOutputTokens: 1200 } };
      if (system) payload.system_instruction = { parts: [{ text: system }] };

      const res = await fetch(GEMINI_URL(model) + '?key=' + encodeURIComponent(env.API_KEY), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) return json({ error: data }, res.status, cors);
      const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content
        ? data.candidates[0].content.parts : null;
      const text = Array.isArray(parts) ? parts.map((p) => p.text || '').join('') : '';
      return json({ text }, 200, cors);
    } catch (e) {
      return json({ error: String(e) }, 502, cors);
    }
  },
};

function json(obj, status, cors) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: Object.assign({ 'Content-Type': 'application/json' }, cors),
  });
}
