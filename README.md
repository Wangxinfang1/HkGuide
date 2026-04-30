# HKGuide 智能网页系统

这是根据 `proposal.docx` 实现的 HKGuide MVP：面向香港岛留学生的生活指南、学生优惠、真实评价、热门榜单、结伴留言和智能推荐网页系统。

## 你现在拥有的功能

- 香港岛地点库：景点、美食、购物、新生服务。
- 学生视角筛选：区域、预算、分类、收藏、榜单。
- 个性化推荐：根据预算、常去区域、兴趣标签计算匹配分。
- AI 助手原型：不需要 API Key，也能根据用户输入生成推荐、路线和提醒。
- 评价摘要：从种子评价里提取性价比、交通、排队等维度。
- 结伴留言：用户可在地点详情里发布本地留言，当前保存在浏览器 `localStorage`。
- 可上线：构建后是静态网站，可部署到 Vercel、Netlify 或学校服务器。

## 从零运行

1. 安装 Node.js。当前电脑已经检测到 Node `v24.14.0`。
2. 打开 PowerShell，进入项目目录：

```powershell
cd e:\Hku_course\Ecom7001\project_HKGuide
```

3. 安装依赖：

```powershell
npm install
```

4. 本地启动：

```powershell
npm run dev
```

5. 浏览器打开终端显示的地址，通常是：

```text
http://localhost:5173/
```

## 构建上线版本

```powershell
npm run build
```

构建完成后，`dist` 文件夹就是可以上线的网站。

## 推荐上线方式

### Vercel

1. 注册并登录 Vercel。
2. 把 `project_HKGuide` 上传到 GitHub。
3. 在 Vercel 选择 Import Project。
4. Build Command 填 `npm run build`。
5. Output Directory 填 `dist`。
6. 点击 Deploy。

### Netlify

1. 先运行 `npm run build`。
2. 打开 Netlify 的 Sites 页面。
3. 选择手动部署，把 `dist` 文件夹拖进去。

## 后续正式版建议

- 数据库：用 Supabase/Firebase 保存真实用户、评论、收藏和商家信息。
- AI：接入 OpenAI/Claude API，把当前本地推荐升级为真实大模型问答。
- 商家后台：增加商家登录、优惠券发布、广告位管理。
- 学生认证：先用 HKU 邮箱验证，再扩展到学生证人工审核。
- 地图：接入 Google Maps 或 Mapbox，显示港铁站、步行时间和地点分布。

## 数据说明

当前地点和评论是 MVP 种子数据，用于课堂展示和产品验证。涉及门店营业时间、优惠、票价和办理规则的信息可能变化，正式运营前需要由团队成员重新核验。

