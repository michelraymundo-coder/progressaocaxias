const courses = new Set(['Pré-Vestibular Presencial', 'Pré-Militar Presencial', 'Ainda estou em dúvida']);

module.exports = async function inscricao(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).send('Use o formulário da página.');
  }
  let data = req.body;
  if (typeof data === 'string') data = Object.fromEntries(new URLSearchParams(data));
  const nome = typeof data?.nome === 'string' ? data.nome.trim() : '';
  const raw = typeof data?.telefone === 'string' ? data.telefone.trim() : '';
  const digits = raw.replace(/\D/g, '');
  const telefone = /^\d{10,11}$/.test(digits) ? '+55' + digits : '+' + digits;
  if (!nome || nome.length > 160 || !/^[+\d\s().-]+$/.test(raw) ||
      !/^\+55[1-9]\d{9,10}$/.test(telefone) || !courses.has(data?.curso)) {
    return res.status(400).send('Confira seu nome, telefone com DDD e curso.');
  }
  const webhook = process.env.CLINT_WEBHOOK_URL;
  if (!webhook) return res.status(503).send('Inscrições temporariamente indisponíveis.');
  try {
    const response = await fetch(webhook, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      redirect: 'error',
      body: JSON.stringify({nome, telefone, curso: data.curso}),
      signal: AbortSignal.timeout(10000)
    });
    if (!response.ok) throw new Error('Webhook recusado');
  } catch {
    return res.status(502).send('Não foi possível confirmar o recebimento pelo CRM. Fale com a equipe pelo WhatsApp.');
  }
  const url = new URL('https://wa.me/5521998723644');
  url.searchParams.set('text', ['Olá! Quero me inscrever no Bolsão Progressão 2027 (09/01 às 9h).', '', 'Nome: ' + nome, 'WhatsApp: ' + telefone, 'Interesse: ' + data.curso].join('\n'));
  if (req.headers.accept?.includes('application/json')) return res.status(200).json({whatsapp: url.href});
  return res.redirect(303, url.href);
};
