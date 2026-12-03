import { base44 } from '@/api/base44Client';

// Feature flag da Trilha Logaritmos v2 (desligue para voltar ao fluxo anterior).
export const LOG_V2_ENABLED = true;
export const LOG_TOPIC_ID = '6a7384f5c44aee0eeaa3f4a2';
// Conteudos com banco de questoes v2 (Matéria → Conteúdo → Nível → Questões no banco).
export const V2_TOPICS = [
  LOG_TOPIC_ID,
  '6a7384f5c44aee0eeaa3f4a3', // Leis de Newton
  '6a7384f5c44aee0eeaa3f4a4', // Interpretação de Texto
  '6a7384f5c44aee0eeaa3f4a5', // Revolução Industrial
  '6a7384f5c44aee0eeaa3f4a6', // Estrutura dissertativo-argumentativa
];
export const isLogV2 = (topicId) => LOG_V2_ENABLED && V2_TOPICS.includes(topicId);

export const LEVEL_NAMES = {
  1: 'Fundamentos de Logaritmos',
  2: 'Aplicação e Propriedades',
  3: 'Logaritmos Avançados e Interpretação',
};

export const SKILL_STATE = {
  nao_avaliada: { label: 'Não avaliada', icon: '○', cls: 'bg-muted text-muted-foreground', bar: 'bg-muted-foreground/40' },
  em_progresso: { label: 'Em progresso', icon: '◐', cls: 'bg-blue-500/10 text-blue-600', bar: 'bg-blue-500' },
  dominada: { label: 'Dominada', icon: '✓', cls: 'bg-green-500/10 text-green-600', bar: 'bg-green-500' },
  precisa_revisao: { label: 'Precisa de revisão', icon: '!', cls: 'bg-orange-500/10 text-orange-600', bar: 'bg-orange-500' },
};

const call = async (name, payload) => (await base44.functions.invoke(name, payload || {})).data;
export const logApi = {
  trail: (topic_id) => call('logTrailState', { topic_id }),
  start: (topic_id, level) => call('logStartAttempt', { topic_id, level }),
  check: (attempt_id, position, answer) => call('logCheckAnswer', { attempt_id, position, answer }),
  save: (attempt_id, answers) => call('logSaveAnswer', { attempt_id, answers }),
  finish: (attempt_id, answers) => call('logFinishAttempt', { attempt_id, answers }),
  result: (attempt_id) => call('logGetResult', { attempt_id }),
  adminUnlock: (topic_id) => call('logAdminUnlock', { topic_id }),
};

// Fila local de respostas ainda nao confirmadas pelo servidor (sobrevive a queda de rede / fechar o app).
const key = (id) => `logv2_pending_${id}`;
export const pending = {
  get: (id) => { try { return JSON.parse(localStorage.getItem(key(id)) || '{}'); } catch { return {}; } },
  set: (id, map) => localStorage.setItem(key(id), JSON.stringify(map)),
  clear: (id) => localStorage.removeItem(key(id)),
};