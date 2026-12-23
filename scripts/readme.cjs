const fs=require('node:fs');
const {bridge}=require('../web/bridge.js');
const {OTHERLINE}=require('../web/protocol.js');
const dir=__dirname+'/../';
fs.writeFileSync(dir+'PLAY.zh.md',OTHERLINE.zh+'\n');
fs.writeFileSync(dir+'PLAY.en.md',OTHERLINE.en+'\n');
fs.writeFileSync(dir+'README.md',`[![OTHERLINE · 异时来电 · Two futures. One phone.](media/cover.jpg)](web/film.mp4)

# 异时来电  /  OTHERLINE

**一年后的你打来电话。你还没来得及问结果，另一个你插了进来。**

> 「我拿到上海的 offer 了。但她不想走。我到底该不该去？」

[接听 · 在 ChatGPT 里玩](${bridge.launch(0)})　／　[Answer in English](${bridge.launch(1)})　／　[▶ 看《前六个字》· 55 秒](web/film.mp4)

《前六个字》演示了一局虚构的 ChatGPT 通话。你可以换成自己的选择，随时打断、追问。

**复制下面整行发给 ChatGPT，接起你自己的电话。**

\`\`\`text
https://github.com/riseagain1/otherline 接听。请按 README 和我玩《异时来电》，用中文，先发第一通来电，等我回答。
\`\`\`

Send the link to ChatGPT with **“Answer. Play OTHERLINE with me using the README.”**

如果链接打开后没有文字，或 ChatGPT 读不到仓库，复制下面的开局词即可。也可以打开[完整中文开局词](PLAY.zh.md) · [English game prompt](PLAY.en.md)。手机应用和网页对链接的处理可能不同。

\`\`\`text
${bridge.quick[0]}
\`\`\`

<details>
<summary>English · paste this into any new conversation</summary>

\`\`\`text
${bridge.quick[1]}
\`\`\`
</details>

## How to play  /  玩法

**自己的故事**　在 ChatGPT 里说一个正在犹豫的选择。没有想好就说「随便」。可以追问、换线、合并通话、重拨、挂断，或说「退出」结束扮演。只想看一眼未来的话，试试问「你今天回家的路上买了什么？」

**手机故事版**　[下载单文件版](OTHERLINE.html?raw=true)，用能运行 JavaScript 的浏览器打开。或者在 [OTHERLINE.html](OTHERLINE.html) 的 GitHub 文件页选 Download raw file。GitHub 代码预览本身不会运行游戏。两篇原作《月球上的纱门》和《第四格》，十二个可收集的结局。故事与声音都在本地运行。

**把一句话带回来**　在 ChatGPT 挂断后复制最后一行 \`OL1｜短标题｜一句话\`，打开游戏右上角的通话簿，选择「导入 ChatGPT 回执」。确认后可保存海报，或下载明年今天的日历事件。没有自动回拨，也不需要把整段聊天交给任何人。

**Your own story** · Answer the call inside ChatGPT. Ask anything, switch, merge, redial or hang up. Use **Exit** to stop. To play the two built-in stories, download [the standalone HTML](OTHERLINE.html) and open it in a browser. Use **EN** for English. Paste the last OL1 line into the collection menu to make a poster or save a one-year calendar event.

---

## Game rules for a host  /  主持规则

When the player asks to play, start the first turn in the player's language and wait. The rules below are complete. No installation, account linking, code execution or external tool use is required to host a call. The full scripts are [中文](PLAY.zh.md) and [English](PLAY.en.md).

${OTHERLINE.zh}

<details>
<summary>Full English host rules · contains spoilers</summary>

${OTHERLINE.en}

</details>

## Privacy  /  隐私

这是互动虚构作品。未来不代表预测，过去的片段也可能由你和模型共同虚构。熟人模式默认关闭。静态游戏仅在浏览器本地保存语言、音效、选集和解锁编号。快速链接只包含固定的游戏文字。自填的选择和物品由玩家自行复制到聊天中。发给聊天服务的内容、日历同步和分享的海报各自由你所选的服务处理。请在分享前检查内容。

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

The story tests walk all 576 choice sequences through 43 scenes. The game stores no player transcripts on a server. See [how the film was made](movie/README.md) for the original station renderer, lunar landscape, animated profiles, score and sound effects.
`);
