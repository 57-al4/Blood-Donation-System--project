import { Router } from 'express';

export const router = Router();

router.get('/', (req, res) => {
  res.render('chatbot/index', { title: 'Assistant' });
});

router.post('/ask', (req, res) => {
  const { message } = req.body;
  const reply = getReply(message || '');
  res.json({ reply });
});

function getReply(text) {
  const t = text.toLowerCase();
  if (t.includes('compat')) return 'O can donate to O, A, B, AB; A to A, AB; B to B, AB; AB to AB.';
  if (t.includes('nearest') || t.includes('hospital')) return 'Use Receiver > Search to locate nearby hospitals and donors.';
  if (t.includes('donate')) return 'Healthy adults 18-65 can donate every 8-12 weeks depending on type.';
  return 'How can I help? Try: "blood compatibility", "nearest hospital", or "donation rules".';
}
