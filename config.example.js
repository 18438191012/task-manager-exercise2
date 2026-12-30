# 本地密钥配置（复制本文件为 config.js，填入自己的值）
# config.js 已在 .gitignore 中，不会被提交到 GitHub

module.exports = {
  // ① Supabase 项目首页 Project Settings(齿轮) → API → Project URL
  SUPABASE_URL: 'https://你的项目编号.supabase.co',
  // ② 同一页面的 anon public key（eyJ 开头的一长串）
  SUPABASE_ANON_KEY: 'eyJhbGciOi...你的anonkey',
};
