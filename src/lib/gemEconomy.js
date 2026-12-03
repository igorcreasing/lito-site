// Gem economy — shared operations on the user's gem balance & shop.
import { base44 } from '@/api/base44Client';
import { todayLocal } from '@/lib/dateUtils';

// Devolve os UserStat do usuário, com o "oficial" primeiro (maior XP; em empate, o mais antigo).
// Contas novas podiam ganhar 2 registros ao mesmo tempo (corrida na 1ª carga) e o XP era gravado em um e lido em outro.
export async function listUserStats(userId) {
  const list = await base44.entities.UserStat.filter({ created_by_id: userId });
  return [...list].sort((a, b) =>
    (b.total_xp || 0) - (a.total_xp || 0) || String(a.created_date || '').localeCompare(String(b.created_date || '')));
}

let creatingStat = null; // garante uma única criação por vez

// Lazy migration: ensure each user has a gem_balance. Existing users seed their
// initial balance from their current total_xp so historical XP is preserved.
export async function ensureMigration() {
  try {
    const u = await base44.auth.me();
    let existing = await listUserStats(u.id);
    if (existing.length === 0) {
      if (!creatingStat) {
        creatingStat = (async () => {
          const again = await listUserStats(u.id);
          if (again.length > 0) return again[0];
          return base44.entities.UserStat.create({
            streak_days: 0, total_xp: 0, total_questions: 0, total_correct: 0,
            level: 1, gem_balance: 0, streak_protection_count: 0,
          });
        })().finally(() => { creatingStat = null; });
      }
      return await creatingStat;
    }
    const s = existing[0];
    // Missing gem_balance field on previously created stats — migrate.
    if (s.gem_balance === undefined || s.gem_balance === null) {
      const newBalance = s.total_xp || 0;
      const updated = await base44.entities.UserStat.update(s.id, { gem_balance: newBalance });
      try {
        await base44.entities.GemTransaction.create({
          kind: 'ganho', amount: newBalance, reason: 'migracao_inicial',
          item_title: 'Saldo inicial (gemas históricas preservadas)',
          date: new Date().toISOString(),
          balance_after: newBalance,
        });
      } catch (e) { console.error('migration txn', e); }
      return updated;
    }
    return s;
  } catch (e) { console.error('ensureMigration', e); throw e; }
}

// Award gems to the current user. Returns updated UserStat.
export async function grantGems({ amount, reason, item_title }) {
  if (!amount || amount <= 0) return null;
  try {
    const u = await base44.auth.me();
    const stats = await listUserStats(u.id);
    if (stats.length === 0) return null;
    const s = stats[0];
    const newBalance = (s.gem_balance || 0) + amount;
    const updated = await base44.entities.UserStat.update(s.id, { gem_balance: newBalance });
    try {
      await base44.entities.GemTransaction.create({
        kind: 'ganho', amount, reason: reason || 'recompensa',
        item_title: item_title || '', date: new Date().toISOString(),
        balance_after: newBalance,
      });
    } catch (e) { console.error(e); }
    return updated;
  } catch (e) { console.error(e); return null; }
}

// Buy an item: deducts balance, creates a UserItem record, logs the spend.
// Returns { ok, updated, error }.
export async function purchaseItem(item, currentStats) {
  try {
    let s = currentStats;
    if (!s) {
      const u = await base44.auth.me();
      const list = await listUserStats(u.id);
      if (list.length === 0) return { ok: false, error: 'Sem estatísticas' };
      s = list[0];
    }
    if (item.is_reward) return { ok: false, error: 'Item exclusivo de conquista' };
    const balance = s.gem_balance || 0;
    if (item.price > balance) return { ok: false, error: 'Saldo insuficiente' };

    // Streak protection: bump streak_protection_count instead of an equipment.
    if (item.category === 'sequencia') {
      const newBalance = balance - item.price;
      const newCount = (s.streak_protection_count || 0) + 1;
      const updated = await base44.entities.UserStat.update(s.id, {
        gem_balance: newBalance, streak_protection_count: newCount,
      });
      await base44.entities.GemTransaction.create({
        kind: 'gasto', amount: -item.price, reason: 'compra_protecao_streak',
        item_title: item.title, date: new Date().toISOString(),
        balance_after: newBalance,
      });
      return { ok: true, updated };
    }

    // Have we already owned this item?
    const owned = await base44.entities.UserItem.filter({ created_by_id: (await base44.auth.me()).id });
    if (owned.some(ui => ui.item_id === item.id)) {
      // Already owned — treat as free equip path.
      return { ok: false, error: 'Você já possui este item' };
    }

    const newBalance = balance - item.price;
    const updated = await base44.entities.UserStat.update(s.id, { gem_balance: newBalance });
    await base44.entities.UserItem.create({
      item_id: item.id, item_title: item.title, category: item.category,
      rarity: item.rarity || 'comum', emoji_icon: item.emoji_icon || '', color_key: item.color_key || '',
      acquired_date: todayLocal(), equipped: false,
    });
    await base44.entities.GemTransaction.create({
      kind: 'gasto', amount: -item.price, reason: 'compra_item',
      item_title: item.title, date: new Date().toISOString(),
      balance_after: newBalance,
    });
    return { ok: true, updated };
  } catch (e) { console.error(e); return { ok: false, error: String(e?.message || e) }; }
}

// Equip a owned item (un-equips any item in the same category first).
export async function equipItem(userItem) {
  try {
    const u = await base44.auth.me();
    const owned = await base44.entities.UserItem.filter({ created_by_id: u.id, category: userItem.category });
    // Un-equip all siblings in same category.
    const bulk = owned.map(ui => ({ id: ui.id, equipped: ui.id === userItem.id ? true : false }));
    if (bulk.length > 0) await base44.entities.UserItem.bulkUpdate(bulk);
    return { ok: true };
  } catch (e) { console.error(e); return { ok: false, error: String(e) }; }
}

// Unequip owned item.
export async function unequipItem(userItem) {
  try {
    await base44.entities.UserItem.update(userItem.id, { equipped: false });
    return { ok: true };
  } catch (e) { console.error(e); return { ok: false, error: String(e) }; }
}

// Grant an item as reward (achievement). If the user doesn't already own it, gift it.
export async function grantItemReward(item) {
  try {
    const u = await base44.auth.me();
    const owned = await base44.entities.UserItem.filter({ created_by_id: u.id });
    if (owned.some(ui => ui.item_id === item.id)) return { ok: false, alreadyOwned: true };
    await base44.entities.UserItem.create({
      item_id: item.id, item_title: item.title, category: item.category,
      rarity: item.rarity || 'lendario', emoji_icon: item.emoji_icon || '', color_key: item.color_key || '',
      acquired_date: todayLocal(), equipped: false,
    });
    await base44.entities.GemTransaction.create({
      kind: 'ganho', amount: 0, reason: 'conquista_item',
      item_title: item.title, date: new Date().toISOString(),
      balance_after: 0,
    });
    return { ok: true };
  } catch (e) { console.error(e); return { ok: false, error: String(e) }; }
}

// Set a target item the user is saving up for.
export async function setGemTarget(itemId) {
  try {
    const u = await base44.auth.me();
    const list = await listUserStats(u.id);
    if (list.length === 0) return null;
    const updated = await base44.entities.UserStat.update(list[0].id, { gem_target_item_id: itemId || null });
    return updated;
  } catch (e) { console.error(e); return null; }
}