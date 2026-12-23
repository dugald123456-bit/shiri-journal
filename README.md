# 日记

一款支持访客使用和登录后云端同步的中文日记应用。每天可以写一篇日记，记录心情和天气，也可以按日期回看、搜索、收藏，或导出为文本文件。

[打开本机版](https://saffron-spruce-reef.pagey.site/) · [打开原版（支持登录）](https://shiri-journal-7q2m.workspace-721074.chatgpt.site)

本机版无需登录，图片与脚本随页面一起加载，不请求原站的云端接口。日记只保存在当前浏览器，与原版分开。换手机、换浏览器或清除网站数据之前请先导出备份。

![湖畔风景插画](public/lake.webp)

## 日记保存在哪里

- **访客模式**使用当前浏览器的本地存储。同一浏览器配置下的其他使用者也能看到这些记录。清除网站数据会删除本机日记，建议定期在「设置与备份」里导出。
- **登录模式**使用 ChatGPT 账号登录，云端记录按用户隔离。登录后不会自动上传访客日记，退出登录即可回到本机日记本。
- **公开仓库**只包含应用源码、静态资源、构建配置和数据库建表脚本。没有用户日记、线上数据库或登录凭据。

## 本地运行

安装 Node.js 22.13 或更高版本，在终端中运行以下命令。

```sh
git clone https://github.com/dugald123456-bit/shiri-journal.git
cd shiri-journal
npm run install:ci
npm run dev
```

在浏览器中打开终端显示的本地地址，即可使用访客模式。运行 `npm run build` 可以构建生产版本。

## 构建独立本机版

完成上面的依赖安装后，在项目根目录运行以下命令。生成的 `dist/index.html` 可单独部署到支持 HTTPS 的静态站点。请勿将此文件与原版的服务端构建混合部署。

```sh
npm install --no-save --package-lock=false esbuild@0.27.3
node scripts/build-local.mjs
```

本机版构建脚本会从当前编辑器中移除账号和云端读写逻辑。更新编辑器后，请重新检查本机版的保存、刷新、备份和网络请求。请勿将认领链接或任何日记内容提交到仓库。

## 项目结构

| 路径 | 用途 |
| --- | --- |
| `app/Diary.tsx` | 日记编辑器、日历、搜索、收藏和备份 |
| `app/guest.ts` | 本机日记读写 |
| `app/api/diary/route.ts` | 云端日记接口和版本冲突检查 |
| `app/chatgpt-auth.ts` | ChatGPT 登录与退出 |
| `drizzle/0000_diary.sql` | Cloudflare D1 表结构 |
| `worker/index.ts` | Vinext 服务端入口 |

## 部署与身份验证

本项目使用 React、TypeScript、Vinext、Cloudflare Workers 和 D1。仓库中的 `.openai/hosting.json` 使用占位项目 ID。在 Sites 上独立部署时，请使用自己的项目 ID、名为 `DB` 的 D1 绑定和仓库中的建表脚本。

云端接口依赖托管平台验证登录并注入用户身份。在其他环境部署时，须先配置可信的服务端身份验证，移除外部请求自行提供的身份头。不要直接信任客户端传入的 `oai-authenticated-user-id`。仅使用静态托管无法运行云端接口。
