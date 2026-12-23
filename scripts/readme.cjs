const fs=require('node:fs');
const {bridge}=require('../web/bridge.js');
const {OTHERLINE}=require('../web/protocol.js');
const dir=__dirname+'/../';
fs.writeFileSync(dir+'PLAY.zh.md',OTHERLINE.zh+'\n');
fs.writeFileSync(dir+'PLAY.en.md',OTHERLINE.en+'\n');
fs.writeFileSync(dir+'README.md',`# 异时来电  /  OTHERLINE

**[📞 在 ChatGPT 接听](${bridge.launch(0)})**　·　[Answer in English](${bridge.launch(1)})　·　[▶ 前六个字 · 55 秒](web/film.mp4)

> 🟢 **明年今天**<br>
> 喂，是我。你手边有什么？我得确认咱俩是同一个人。

一年后的你打来电话。先别问最后选了哪条路。听听他那边的声音，问问他今天怎么回的家。**你能猜出来吗？**

点「在 ChatGPT 接听」。如果开局词停在输入框里，点发送。只拿到这个仓库网址？把它发给 ChatGPT，若看到项目介绍，补一句 **「接听，按 README 用中文和我玩」**。也可以直接复制下面这行。

\`\`\`text
https://github.com/riseagain1/otherline 接听。用中文按 README 和我玩《异时来电》，只发第一通来电，等我回答。
\`\`\`

[![异时来电 · 一年后的我正在呼叫 · OTHERLINE](media/cover.jpg)](${bridge.launch(0)})

## 想接哪一通？

[**用我这局说的事**](${bridge.launch(0)})　说出手边的一件东西，再告诉他一个还拿不准的选择。只想试试？「一根缠着蓝胶带的鼓棒。我该辞掉琴行的工作，跟他们跑三个月巡演吗？」

[**全虚构**](${bridge.launch(0,false,true,true)})　今晚最后一班车，你有一张单程票。不用说自己的事。

[**自由通话**](${bridge.launch(0,true)})　想和眼前的他多聊一会儿，就一直聊下去。说「继续剧情」让时间往前走。

想试 **熟人模式**？在有相关背景的对话里，贴入[完整开局词](PLAY.zh.md)，末尾加「我同意熟人模式」。这允许借用一处当前可见的普通生活细节。默认关闭，也可能没有可用的线索。

你可以直接问「所以你到底去了没？」，也能说「换线」「合并」「传话」「回拨」「挂断」。说「退出」停止扮演。如果聊久了没人打断，直接说「换线」。想收回执就说「挂断」。如果对话是空白的，展开下面的备用开局词。

<details>
<summary>复制到 ChatGPT · 内含剧情规则</summary>

\`\`\`text
${bridge.quick[0]}
\`\`\`

[中文版完整规则](PLAY.zh.md)

</details>

## Take the call

[Answer in ChatGPT](${bridge.launch(1)}) · [Fiction only](${bridge.launch(1,false,true,true)}) · [Free call](${bridge.launch(1,true)})

You pick up. It’s you, a year from today. Can you work out which choice you made? Send the prefilled text, name something within reach, then tell the caller what you're torn about. Try “Switch”, “Merge”, “Relay”, “Call back” or “Hang up”. Say “Free call” to stay with one voice and “Resume story” to move on. “Exit” stops the roleplay.

<details>
<summary>If the chat opens blank, copy this starter · spoilers</summary>

\`\`\`text
${bridge.quick[1]}
\`\`\`

For opt-in familiar mode, paste the [full English prompt](PLAY.en.md) in a chat with context and add “I choose Familiar mode”.

</details>

## 带回一句话  /  Make a keepsake

[下载单文件版](OTHERLINE.html?raw=true)，保存后用支持 JavaScript 的浏览器打开。GitHub 文件预览不能直接运行游戏。点「做回执」，粘贴最后一条回复或 \`OL1｜短标题｜原话\`。没有回执码也能自己写。检查后可保存海报或下载一年后的日历提醒。它不会真的给你打电话。

点「自选玩法」切换素材、通话节奏和是否隐藏选择。点「离线故事」可玩《月球上的纱门》和《第四格》，共十二个结局。

Download [OTHERLINE.html](OTHERLINE.html?raw=true), open the saved file in a browser and choose **EN**. **Receipt** turns a pasted ending or a title and your own words into a poster or calendar event. **Customize** controls how much you share, how long you stay on one line and whether the caller reveals their choice. **Stories** gives you two offline stories and twelve endings.

---

<details>
<summary>主持规则 / Rules for playing in chat · 剧透 / Spoilers</summary>

When the player asks to play, give only the opening in the player's language, then wait. No software, integrations or tools are required to host a call.

${OTHERLINE.zh}

---

${OTHERLINE.en}

</details>

## Privacy  /  隐私

这是互动虚构作品，不能预测未来。聊天模型可能偏离规则。熟人模式默认关闭。静态游戏仅在浏览器本地保存语言、音效、选集和解锁编号。快速链接只包含固定的游戏文字。自填的选择和物品由玩家自行复制到聊天中。发给聊天服务的内容、日历同步和分享的海报各自由你所选的服务处理。请在分享前检查内容。

Interactive fiction. The browser game stores settings and ending IDs locally. No analytics, backend or API key. Quick links contain a fixed starter only. Personal prompts, receipts, images and calendar events leave the game when you choose to copy, import or share them. ChatGPT, your calendar and your sharing destination have their own data practices.

## Run & make

Open \`web/index.html\` locally or serve the folder over HTTP to see the trailer with its optional English subtitles. The standalone build embeds the art, sounds and both stories. It omits the video.

\`\`\`sh
python3 -m http.server 8080 --directory web
\`\`\`

Node 20+ runs the tests and rebuilds the offline file. No package install is needed for gameplay or tests.

\`\`\`sh
node --test tests/*.cjs
node scripts/standalone.cjs
node scripts/readme.cjs
\`\`\`

The story tests walk all 576 choice sequences through 43 scenes. The offline game does not save transcripts. See [how the film was made](movie/README.md) for the original station renderer, lunar landscape, animated profiles, score and sound effects.
`);
