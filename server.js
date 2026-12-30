/**
 * 智能任务管理系统 —— Node.js + Express + Supabase
 *
 * 配置方式（二选一）：
 *   1) 环境变量：SUPABASE_URL / SUPABASE_ANON_KEY（Vercel 部署用这个）
 *   2) 本地 config.js：module.exports = { SUPABASE_URL: '...', SUPABASE_ANON_KEY: '...' }
 *
 * 未配置密钥时，服务会自动退化为「内存模式」：功能全部可用，但重启后数据丢失。
 * 页面顶部会有提示条，配置好密钥并重启后即进入「数据库模式」，数据永久保存。
 */

const path = require('path');
const express = require('express');
const { createClient } = require('@supabase/supabase-js');

const PORT = process.env.PORT || 3000;

// ---------- 读取配置 ----------
function loadConfig() {
  let url = process.env.SUPABASE_URL || '';
  let key = process.env.SUPABASE_ANON_KEY || '';
  if (!url || !key) {
    try {
      // 本地配置文件（已被 .gitignore 忽略）
      const local = require('./config.js');
      url = url || local.SUPABASE_URL || '';
      key = key || local.SUPABASE_ANON_KEY || '';
    } catch (e) {
      // 没有 config.js 就跳过
    }
  }
  return { url: url.trim(), key: key.trim() };
}

const { url: SUPABASE_URL, key: SUPABASE_ANON_KEY } = loadConfig();
const hasSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
const supabase = hasSupabase ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY) : null;

// ---------- 内存兜底存储 ----------
let memoryTasks = [];
let memoryId = 0;

// ---------- 应用 ----------
const app = express();
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const PRIORITIES = ['高', '中', '低'];

// 当前运行模式
app.get('/api/config', (req, res) => {
  res.json({ mode: hasSupabase ? 'supabase' : 'memory' });
});

// 查询任务（按创建时间倒序，可按优先级筛选）
app.get('/api/tasks', async (req, res) => {
  const { priority } = req.query;

  if (!hasSupabase) {
    let list = [...memoryTasks].sort((a, b) => b.created_at.localeCompare(a.created_at) || b.id - a.id);
    if (priority && PRIORITIES.includes(priority)) list = list.filter((t) => t.priority === priority);
    return res.json(list);
  }

  let query = supabase.from('tasks').select('*').order('created_at', { ascending: false });
  if (priority && PRIORITIES.includes(priority)) query = query.eq('priority', priority);

  const { data, error } = await query;
  if (error) return res.status(500).json({ error: error.message });
  res.json(data);
});

// 新增任务
app.post('/api/tasks', async (req, res) => {
  const title = String(req.body?.title ?? '').trim();
  const priority = String(req.body?.priority ?? '中');

  if (!title) return res.status(400).json({ error: '任务标题不能为空' });
  if (title.length > 200) return res.status(400).json({ error: '任务标题不能超过 200 个字符' });
  if (!PRIORITIES.includes(priority)) return res.status(400).json({ error: '优先级只能是 高/中/低' });

  if (!hasSupabase) {
    const task = {
      id: ++memoryId,
      title,
      priority,
      completed: false,
      created_at: new Date().toISOString(),
    };
    memoryTasks.push(task);
    return res.status(201).json(task);
  }

  const { data, error } = await supabase
    .from('tasks')
    .insert({ title, priority, completed: false })
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  res.status(201).json(data);
});

// 切换完成状态
app.patch('/api/tasks/:id', async (req, res) => {
  const id = req.params.id;
  const completed = Boolean(req.body?.completed);

  if (!hasSupabase) {
    const task = memoryTasks.find((t) => String(t.id) === String(id));
    if (!task) return res.status(404).json({ error: '任务不存在' });
    task.completed = completed;
    return res.json(task);
  }

  const { data, error } = await supabase
    .from('tasks')
    .update({ completed })
    .eq('id', id)
    .select()
    .single();

  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: '任务不存在' });
  res.json(data);
});

// 删除任务
app.delete('/api/tasks/:id', async (req, res) => {
  const id = req.params.id;

  if (!hasSupabase) {
    const before = memoryTasks.length;
    memoryTasks = memoryTasks.filter((t) => String(t.id) !== String(id));
    if (memoryTasks.length === before) return res.status(404).json({ error: '任务不存在' });
    return res.json({ ok: true });
  }

  const { error } = await supabase.from('tasks').delete().eq('id', id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

// 兜底：其余路径都返回前端页面（Vercel 上刷新子路径也不会 404）
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n✅ 任务管理系统已启动：http://localhost:${PORT}`);
  console.log(
    hasSupabase
      ? '📦 数据存储：Supabase（云端数据库）'
      : '⚠️  数据存储：内存模式（未配置 Supabase 密钥，重启后数据会丢失）'
  );
});

module.exports = app;
