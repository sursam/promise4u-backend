import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CHATBOT_PROMPT } from './chatbot-prompt';
import { KnowledgeService } from './knowledge.service';

type Turn = { role: 'user' | 'assistant'; content: string };
const plainText = (value: string) => value.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 1200);
const contact = { title: 'Contact Promise4u', url: '/contact-us' };
const urgent = /\b(?:can(?:not|'t) breathe|not breathing|unconscious|chest pain|heart attack|signs of (?:a )?stroke|severe bleeding|medical emergency (?:now|right now))\b/i;
const stopWords = new Set(['the', 'and', 'what', 'where', 'who', 'how', 'which', 'with', 'for', 'you', 'can', 'are', 'please', 'about']);
const keywords = (text: string) => (text.toLowerCase().match(/[\p{L}\p{M}]{3,}/gu) || []).filter(word => !stopWords.has(word));

function knowledgeExcerpt(content: string, terms: string[]) {
  const text = content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  const candidates = text.match(/.{1,1000}(?:\s|$)/gu) || [text];
  return candidates.reduce((best, candidate) => {
    const score = (value: string) => terms.filter(term => value.toLowerCase().includes(term)).length;
    return score(candidate) > score(best) ? candidate : best;
  }).trim().slice(0, 1200);
}

@Injectable()
export class ChatbotService {
  private readonly logger = new Logger(ChatbotService.name);

  constructor(private readonly prisma: PrismaService, private readonly knowledge: KnowledgeService) {}

  async message(message: string, history: Turn[] = []) {
    if (urgent.test(message)) {
      return { message: 'Call local emergency services immediately. This chat cannot dispatch medical help.', sources: [], mode: 'emergency' };
    }
    const terms = [...new Set(keywords(message))];
    const previousQuestion = history.filter(turn => turn.role === 'user').at(-1)?.content || '';
    const lookupTerms = [...new Set([...terms, ...keywords(previousQuestion)])].slice(0, 20);
    const [services, faqs, pages, entries] = await Promise.all([
      this.prisma.service.findMany({ where: { status: 'active', deletedAt: null }, select: { slug: true, title: true, shortDescription: true, description: true }, orderBy: { id: 'asc' }, take: 50 }),
      this.prisma.faq.findMany({ where: { status: 'active', deletedAt: null, serviceId: null }, select: { question: true, answer: true }, orderBy: { sortOrder: 'asc' }, take: 30 }),
      this.prisma.page.findMany({ where: { status: 'published', deletedAt: null, slug: { in: ['about-us', 'care-plans', 'contact-us', 'locations'] } }, select: { slug: true, title: true, shortDescription: true, description: true } }),
      this.knowledge.publishedMatches(lookupTerms),
    ]);
    const content = [
      ...entries.map(entry => ({ title: entry.title, url: entry.sourceUrl, text: knowledgeExcerpt(entry.content, lookupTerms) })),
      ...services.map(service => ({ title: service.title, url: '/services/' + service.slug, text: plainText(service.shortDescription + ' ' + (service.description || '')) })),
      ...faqs.map(faq => ({ title: faq.question, url: '/faq', text: plainText(faq.answer) })),
      ...pages.map(page => ({ title: page.title, url: '/' + page.slug, text: plainText((page.shortDescription || '') + ' ' + page.description) })),
    ];
    const ranked = content.map(row => ({
      ...row,
      score: lookupTerms.reduce((score, word) => {
        const match = row.title.toLowerCase().includes(word) ? 4 : row.text.toLowerCase().includes(word) ? 1 : 0;
        return score + match * (terms.includes(word) ? 1 : 0.5);
      }, 0),
    })).sort((a, b) => b.score - a.score);
    const sources = ranked.slice(0, 18).map(({ score, ...source }, index) => ({ ...source, id: 'S' + (index + 1) }));
    const key = process.env.OPENAI_API_KEY;
    if (key) {
      try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST',
          signal: AbortSignal.timeout(12000),
          headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model: process.env.OPENAI_CHATBOT_MODEL || 'gpt-4.1-mini',
            store: false,
            max_completion_tokens: 500,
            messages: [
              { role: 'system', content: CHATBOT_PROMPT },
              { role: 'system', content: JSON.stringify({ sources }) },
              ...history,
              { role: 'user', content: message },
            ],
            response_format: { type: 'json_schema', json_schema: { name: 'care_answer', strict: true, schema: {
              type: 'object', additionalProperties: false, required: ['reply', 'citations'],
              properties: { reply: { type: 'string' }, citations: { type: 'array', items: { type: 'string' } } },
            } } },
          }),
        });
        if (!response.ok) throw new Error('Chat provider HTTP ' + response.status);
        const { reply, citations } = JSON.parse((await response.json()).choices?.[0]?.message?.content || '{}');
        if (typeof reply !== 'string' || !reply.trim() || !Array.isArray(citations) || citations.some(id => !sources.some(source => source.id === id))) throw new Error('Invalid chat response');
        const links = sources.flatMap(({ id, title, url }) => url && citations.includes(id) ? [{ title, url }] : []);
        return { message: reply.trim().slice(0, 1600), sources: links.length ? links : [contact], mode: 'ai' };
      } catch (error) {
        this.logger.warn(error instanceof Error ? error.message : 'Care assistant provider unavailable');
      }
    }
    const best = ranked[0];
    return {
      message: best?.score >= 4 ? best.text : 'You can explore care services and plans on the site. For availability, pricing or questions about your family’s needs, please contact Promise4u.',
      sources: best?.score >= 4 ? [...(best.url && best.url !== contact.url ? [{ title: best.title, url: best.url }] : []), contact] : [{ title: 'Explore care services', url: '/services' }, contact],
      mode: 'website',
    };
  }
}
