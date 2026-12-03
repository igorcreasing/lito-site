import { base44 } from '@/api/base44Client';

export async function reconcileAchievements() {
  const response = await base44.functions.invoke('reconcileAchievements', {});
  const result = response?.data ?? response;
  window.dispatchEvent(new CustomEvent('lito-achievements-updated', { detail: result }));
  return result;
}