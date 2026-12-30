# 智能任务管理系统（Node.js + Express + Supabase）

练习二的完整项目：前端页面 + Express 接口 + Supabase 云端数据库，可部署到 Vercel 实现多人共享数据。

## 一、功能清单（对照练习要求）

- 输入框 + 优先级下拉（高/中/低）添加任务
- 任务列表显示标题、优先级、完成状态、创建时间
- 每条任务有「完成/未完成」切换按钮和「删除」按钮
- 按优先级筛选（全部/高/中/低）
- 中文界面，任务按创建时间**倒序**显示，**已完成任务加删除线**
- 拓展挑战已附带：深色模式、任务统计（总任务/完成数/完成率）

## 二、项目结构

```
task-manager/
├── server.js            # Express 服务器：API + 托管页面 + 配置读取
├── package.json         # 依赖：express、@supabase/supabase-js
├── vercel.json          # Vercel 部署配置（已写好，无需改）
├── supabase_setup.sql   # 建表 SQL（复制到 Supabase SQL Editor 执行）
├── config.example.js    # 本地密钥模板 → 复制为 config.js 并填写
├── .gitignore           # 排除 node_modules、config.js，密钥不进仓库
└── public/
    └── index.html       # 前端页面（单文件，含样式与交互）
```

## 三、数据库表设计（由 SQL 脚本落地）

表 `public.tasks`：

| 字段 | 类型 | 说明 |
|---|---|---|
| id | bigint identity | 主键，自增 |
| title | text | 任务标题，非空 |
| priority | text | 优先级，仅允许 高/中/低 |
| completed | boolean | 完成状态，默认 false |
| created_at | timestamptz | 创建时间，默认 now() |

已同时开启 RLS，并加了一条「允许匿名读写」策略（课堂项目用）。

## 四、本地跑通（3 步）

1. 安装依赖（在本目录执行）：

   ```powershell
   npm install
   ```

2. 启动：

   ```powershell
   npm start
   ```

   浏览器打开 http://localhost:3000

   > 未配置密钥时会进入「内存模式」：页面顶部有提示条，所有功能都能用，但重启后数据丢失。配置好密钥后重启即为数据库模式。

3. 接上 Supabase（让它真正存数据）：

   - 打开 https://supabase.com → Sign Up → New Project
     - Name：`task-manager-你的名字`
     - Database Password：点 Generate 生成并**复制保存**
     - Region：选 **Singapore**
     - 等约 2 分钟
   - 左侧 **SQL Editor → New query** → 粘贴 `supabase_setup.sql` 全部内容 → **Run** → 出现 `Success. No rows returned` 即成功
   - 验证：左侧 **Table Editor** 里能看到 `tasks` 表及 5 个字段
   - 左侧 ⚙ **Project Settings → API**，复制两项：**Project URL**、**anon public key**
   - 在本目录把 `config.example.js` 复制一份改名 `config.js`，把这两项填进去：

     ```js
     module.exports = {
       SUPABASE_URL: 'https://xxxx.supabase.co',
       SUPABASE_ANON_KEY: 'eyJ...',
     };
     ```

     （也可以改成环境变量 `SUPABASE_URL` / `SUPABASE_ANON_KEY`，代码优先读环境变量）
   - 重新 `npm start`，刷新页面。顶部提示条消失 = 已连上数据库；添加一条任务后去 Supabase 的 Table Editor 刷新，能看到这一行数据。

## 五、部署到 Vercel

1. GitHub 网页 → 右上角 **+ → New repository** → 名称 `task-manager-你的名字` → **Public** → 不勾 Add a README → Create
2. 上传代码（任选一种）：
   - 网页方式：仓库页 **Add file → Upload files**，把 `server.js`、`package.json`、`vercel.json`、`supabase_setup.sql`、`config.example.js`、`.gitignore`、`public/index.html` 拖进去，Commit changes
   - 命令行方式（装了 Git 的话）：`git init` → `git add .` → `git commit -m "init"` → `git push`
3. Vercel → **Add New → Project → Import** 该仓库：
   - Framework Preset 选 **Other**
   - **Environment Variables** 里加两条（推荐，密钥不写进代码）：
     - `SUPABASE_URL` = 你的 Project URL
     - `SUPABASE_ANON_KEY` = 你的 anon key
4. **Deploy**，等约 2 分钟，拿到 `task-manager-xxx.vercel.app`
5. 验收：把网址发到手机 / 发给同桌，各自添加任务，双方都能看到对方的数据。

## 六、常见问题

| 现象 | 原因 / 处理 |
|---|---|
| 页面报 `row-level security` | 没有执行策略部分，把 `supabase_setup.sql` 第 3、4 段再跑一次 |
| 插入报 `permission denied for sequence` | 缺授权，执行 SQL 第 5 段 |
| 页面一直提示内存模式 | `config.js` 没填 / 填错 / 没重启服务；或环境变量未生效 |
| Vercel 部署成功但 404 / 页面打不开 | 确认 `vercel.json` 已上传，且 Framework 选的是 Other |
| 部署后能打开但接口报错 | Vercel 后台 Functions 日志看具体错误，多半是环境变量名写错 |
| 数据能读不能写 | anon key 复制错了（复制成 service_role 或缺少尾部字符） |

## 七、安全说明

- `anon key` 是可公开的前端钥匙，安全性由数据库的 RLS 策略决定。
- 课堂项目用了「允许匿名读写」的宽松策略；正式项目应改为按登录用户隔离（练习附录里的账号系统）。
- `config.js` 已被 `.gitignore` 排除；Vercel 上用环境变量注入密钥。
