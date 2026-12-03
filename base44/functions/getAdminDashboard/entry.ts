import { createClientFromRequest } from 'npm:@base44/sdk@0.8.54';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user || user.role !== 'admin') return Response.json({ error: 'Forbidden' }, { status: 403 });
    const E = base44.asServiceRole.entities;
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const day = offset => new Date(Date.parse(today + 'T12:00:00Z') - offset * 86400000).toISOString().slice(0, 10);
    const calls = [
      () => E.UserStat.aggregate({ sum: 'exams_completed' }),
      () => E.LogAttempt.aggregate({ groupBy: 'status' }),
      () => E.Essay.aggregate({ groupBy: 'status', avg: 'estimated_score' }),
      () => E.Essay.aggregate({ groupBy: 'theme_title', sort: '-count', limit: 6 }),
      () => E.Essay.aggregate({ countDistinct: 'theme_id' }),
      () => E.QuestionAttempt.aggregate({ groupBy: 'correct' }),
      () => E.QuestionAttempt.aggregate({ groupBy: 'area' }),
      () => E.QuestionAttempt.aggregate({ query: { correct: true }, groupBy: 'area' }),
      () => E.LogAttempt.aggregate({ query: { status: 'finalizada' }, groupBy: 'level', avg: 'percent' }),
      () => E.QuestionAttempt.aggregate({ query: { attempt_date: { $gte: day(29) } }, dateBucket: { field: 'attempt_date', unit: 'day' }, sort: 'attempt_date' }),
      () => E.QuestionAttempt.aggregate({ dateBucket: { field: 'attempt_date', unit: 'month' }, sort: 'attempt_date' }),
      () => E.Essay.aggregate({ dateBucket: { field: 'created_date', unit: 'month' }, sort: 'created_date' }),
      () => E.Post.aggregate({ dateBucket: { field: 'created_date', unit: 'month' }, sort: 'created_date' }),
      () => E.UserStat.count({ last_study_date: { $gte: day(6) } }),
      () => E.UserStat.count({ last_study_date: { $gte: day(29) } }),
    ];
    const results = [];
    for (let i = 0; i < calls.length; i += 5) {
      const batch = await Promise.allSettled(calls.slice(i, i + 5).map(call => call()));
      for (const result of batch) {
        if (result.status === 'rejected') throw result.reason;
        results.push(result.value);
      }
    }
    const [flash, trails, essays, themes, distinctThemes, answers, areas, correctAreas, levels, daily, studyMonths, essayMonths, postMonths, active7, active30] = results;
    // User does not support count/aggregate: read only registration dates in offset pages.
    let totalUsers = 0;
    const registrations = {};
    for (let skip = 0; ; skip += 500) {
      const users = await E.User.list('-created_date', 500, skip, ['created_date']);
      totalUsers += users.length;
      for (const u of users) {
        if (!u.created_date) continue;
        const key = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(u.created_date));
        registrations[key] = (registrations[key] || 0) + 1;
      }
      if (users.length < 500) break;
    }
    const studies = Object.fromEntries(daily.rows.map(r => [String(r.attempt_date).slice(0,10), r.count]));
    const windows = {};
    for (const period of [7, 30]) {
      let newUsers = 0, newUsersPrev = 0;
      const activity = [];
      for (let i = period - 1; i >= 0; i--) {
        const key = day(i);
        newUsers += registrations[key] || 0;
        newUsersPrev += registrations[day(i + period)] || 0;
        activity.push({ dia: key.slice(8,10) + '/' + key.slice(5,7), estudos: studies[key] || 0, cadastros: registrations[key] || 0 });
      }
      windows[period] = { newUsers, newUsersPrev, activity, activeUsers: period === 7 ? active7 : active30 };
    }
    const monthLabel = value => { const s = String(value); return s.slice(5,7) + '/' + s.slice(2,4); };
    const months = {};
    for (const [rows, field, category] of [[studyMonths.rows, 'attempt_date', 'estudos'], [essayMonths.rows, 'created_date', 'redacoes'], [postMonths.rows, 'created_date', 'posts']]) {
      for (const row of rows) {
        if (!row[field]) continue;
        const key = String(row[field]).slice(0,7);
        months[key] ||= { mes: monthLabel(key), estudos: 0, redacoes: 0, posts: 0 };
        months[key][category] = row.count;
      }
    }
    const totalAns = answers.rows.reduce((sum, r) => sum + r.count, 0);
    const totalCorrect = answers.rows.find(r => r.correct === true)?.count || 0;
    const sessions = trails.rows.reduce((sum, r) => sum + r.count, 0);
    const reviewed = essays.rows.find(r => r.status === 'reviewed');
    const essaysSent = essays.rows.filter(r => ['submitted', 'reviewed'].includes(r.status)).reduce((sum, r) => sum + r.count, 0);
    const exams = flash.rows[0]?.sum_exams_completed || 0;
    const correctMap = Object.fromEntries(correctAreas.rows.map(r => [r.area, r.count]));
    const labels = { matematica: 'Matemática', matemática: 'Matemática', mathematics: 'Matemática', linguagens: 'Linguagens', linguagem: 'Linguagens', language: 'Linguagens', ciencias_humanas: 'Ciências Humanas', 'ciencias humanas': 'Ciências Humanas', humanas: 'Ciências Humanas', ciencias_natureza: 'Ciências da Natureza', 'ciencias da natureza': 'Ciências da Natureza', natureza: 'Ciências da Natureza' };
    return Response.json({
      totalUsers, windows, sessions, qAnswered: totalAns, exams, trailsStarted: sessions,
      trailsDone: trails.rows.find(r => r.status === 'finalizada')?.count || 0,
      activityDist: [{ name: 'Questões', total: totalAns }, { name: 'Simulados', total: exams }, { name: 'Trilhas', total: sessions }, { name: 'Redações', total: essaysSent }],
      monthly: Object.keys(months).sort().map(k => months[k]), essaysSent, essaysReviewed: reviewed?.count || 0,
      essayAvg: reviewed?.count ? Math.round(reviewed.avg_estimated_score || 0) : null,
      essaysByMonth: essayMonths.rows.map(r => ({ mes: monthLabel(r.created_date), total: r.count })),
      themeCount: distinctThemes.rows[0]?.count_distinct_theme_id ?? distinctThemes.rows[0]?.countDistinct_theme_id ?? 0,
      topThemes: themes.rows.filter(r => r.theme_title).map(r => ({ name: r.theme_title, total: r.count })),
      totalAns, totalCorrect, totalWrong: totalAns - totalCorrect, accRate: totalAns ? Math.round(totalCorrect / totalAns * 100) : 0,
      byArea: areas.rows.map(r => ({ area: labels[String(r.area).toLowerCase()] || r.area || 'Outros', acc: r.count ? Math.round((correctMap[r.area] || 0) / r.count * 100) : 0 })),
      byLevel: levels.rows.map(r => ({ nivel: `Nível ${r.level}`, acc: Math.round(r.avg_percent || 0) })),
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}