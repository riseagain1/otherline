const fs=require('node:fs');
const {bridge}=require('../web/bridge.js');
const {OTHERLINE}=require('../web/protocol.js');
const dir=__dirname+'/../';
fs.writeFileSync(dir+'PLAY.zh.md',OTHERLINE.zh+'\n');
fs.writeFileSync(dir+'PLAY.en.md',OTHERLINE.en+'\n');
const {contacts}=require('../web/contacts.js');
const dial=(id,en=false,known=false)=>contacts.launch(+en,id,known);
const card=id=>'[!['+contacts.list[id].label[0]+'](media/contact-'+id+'.jpg)]('+dial(id)+')';
const name=id=>'[**'+contacts.list[id].label[0]+'**]('+dial(id)+')';
for(const [lang,script] of [['zh',OTHERLINE.directoryZh],['en',OTHERLINE.directoryEn]])
 fs.writeFileSync(dir+'CONTACTS.'+lang+'.md',script+'\n');
fs.writeFileSync(dir+'README.md',`# 异时来电  /  OTHERLINE

**[📞 打给一年前的我](${dial('past')})**　·　[在 ChatGPT 打开通讯录](${dial('menu')})　·　[English](${dial('menu',true)})

> 「等下，你是明年的我？那说件我绝对猜不到的事。」

这一年发生的事，你知道，他还不知道。先挑一件最离谱的，只说一半。**让他猜。**

点头像就能拨号。通话在 ChatGPT 里进行，开局词如果停在输入框里，点发送。

| ${name('past')} | ${name('next')} |
| :---: | :---: |
| ${card('past')} | ${card('next')} |
| 把后来发生的事，亲口告诉他。 | 「你刚才在哪儿？我猜三次。」 |
| ${name('decade')} | ${name('other')} |
| ${card('decade')} | ${card('other')} |
| 「我现在天天做的事，你还在做吗？」 | 「我退了那张车票。你上车之后呢？」 |

**第一次玩，直接说人话。** 不用给履历，不用带着人生难题。可以聊到一半突然问「你觉得我现在还在干这个吗？」也可以只跟一个人聊一晚上。没有倒计时。

想把每个人的记忆分开，点头像分别开新对话。同一个对话里也可以转接，偶尔会串台。

如果是把 GitHub 网址发给 ChatGPT，可能会先看到项目介绍。补一句「打开通讯录」，或者复制整行。

\`\`\`text
https://github.com/riseagain1/otherline 按 README 和我玩跨时间通讯录。接通一年前的我，我来剧透，只说第一句。
\`\`\`

## 让他更像你

- **给他一句原话。** 「我听到这种事，一般会说『等等，这俩事怎么连起来的？』」他会学习你先质疑什么、怎么开玩笑。
- **当场纠正。** 「不像我，我会先问你怎么认识他的。」让他按这个反应重说。
- **[同意熟人模式，打给一年前的我](${dial('past',false,true)})**。只借用 ChatGPT 已能看到、符合那个时间点的日常线索。默认只用这局。如果新对话没有背景，把[完整版](CONTACTS.zh.md)贴到熟悉你的对话，末尾写「开启熟人模式，接通一年前的我」。

## 你控制这通电话

| 想做什么 | 在同一个对话里说 |
| --- | --- |
| 换联系人 | 「通讯录」或「转接十年后的我」 |
| 跨时间传话 | 「替我告诉一年后的我，下周三我会去。」 |
| 找回刚才那个人 | 「重拨一年前的我」 |
| 换个对话接着聊 | 「存档」得到一行 \`OL2\`，自己检查、保存。再贴给下次的联系人 |
| 留一句话 | 「挂断」得到一行 \`OL1\` 回执。只想停止就说「退出」 |

**想留住这通电话？** [下载单文件通讯录](OTHERLINE.html?raw=true)，保存后用支持 JavaScript 的浏览器打开。点联系人和「续聊便签」，贴入 OL2 或自己写一句。确认后可选择只存在本机。下次点「接着聊」，检查开局词，复制到 ChatGPT 发送。回执可做成海报或存进明年的日历。GitHub 文件预览不能运行游戏。

<details>
<summary>入口打开后是空白的？复制这里的开局词</summary>

\`\`\`text
${contacts.quick(0,'past')}
\`\`\`

[完整通讯录规则](CONTACTS.zh.md)

</details>

## Who would you call?

[Me a year ago](${dial('past',true)}) · [Me in a year](${dial('next',true)}) · [Me in ten years](${dial('decade',true)}) · [The other me](${dial('other',true)})

You get to be the caller from the future. Tell your past self half of something that happened this year. Let them guess the rest. Try “Not like me” to correct a reaction, “Contacts” to switch, “Relay” to pass a sentence or “Redial” to pick up where you left off. “Hang up” gives you a receipt. “Exit” ends the roleplay.

By default, the caller uses what you offer this time. To allow ordinary, time-appropriate details already visible in a conversation, paste the [full directory](CONTACTS.en.md) into that chat and add “Familiar mode. Call me a year ago.” If the links open blank, use that file without the extra line.

Say “Save” for a short OL2 note. Download [OTHERLINE.html](OTHERLINE.html?raw=true), open it in a browser, choose EN and select the matching contact. Use Call note to review or store the note on this device. Use Resume to prepare a new prompt, then paste it into ChatGPT yourself. Receipt turns an OL1 line into a poster or calendar event.

## 双线剧情  /  Two futures

[▶ 《前六个字》· 55 秒](web/film.mp4)　·　[剧情通话](${bridge.launch(0)})　·　[全虚构](${bridge.launch(0,false,true,true)})　·　[自由通话](${bridge.launch(0,true)})

[Story mode](${bridge.launch(1)}) · [Fiction only](${bridge.launch(1,false,true,true)}) · [Free call](${bridge.launch(1,true)}) · [中文剧本](PLAY.zh.md) · [English script](PLAY.en.md)

预告片里的两条时间线仍然可以玩。说出一个选择，听两边的自己争着接电话。单文件版另有《月球上的纱门》和《第四格》两篇离线故事，共十二个结局。

<details>
<summary>在对话中主持游戏 / For chat hosts</summary>

玩家说「接听」时默认接通一年前的我。玩家说「通讯录」时让他选。明确要求双线剧情时使用 [PLAY.zh.md](PLAY.zh.md)。遵循玩家选的语言和联系人。When asked to play, use the selected contact and language. An unspecified “Answer” connects past me. Only show the directory on request. Use [PLAY.en.md](PLAY.en.md) for the original two-future story.

${OTHERLINE.directoryZh}

---

${OTHERLINE.directoryEn}

</details>

## Privacy  /  隐私

这是虚构通话，AI 可能记错细节，也无法预知未来。快速链接仅含预设文字。自填信息通过手动复制带进聊天。游戏没有分析追踪、麦克风录音或玩家数据库。浏览器在本机记住偏好和解锁编号，只有主动保存的便签会以明文留在本机，随时可删。不同联系人由同一聊天模型分角色模拟，不提供安全隔离。分享前请检查便签、海报和日历里的文字。聊天服务、剪贴板同步与日历有各自的数据处理方式。

Interactive fiction. The model may mix up details. The roles are simulated within the same conversation. Links contain preset text only. This app records no audio and runs no analytics. Your browser stores settings, ending IDs and any notes you explicitly save in plain text. Delete notes under each contact. Review personal details before copying or sharing. ChatGPT, clipboard sync and calendar services handle data separately.

## Run & make

Open \`web/index.html\` locally or serve the folder over HTTP to see the trailer with its optional English subtitles. The standalone build embeds the art, sounds and both stories. It omits the video.

\`\`\`sh
python3 -m http.server 8080 --directory web
\`\`\`

Node 20+ runs the tests and rebuilds the offline file. No package install is needed for gameplay or tests.

\`\`\`sh
node scripts/standalone.cjs
node scripts/readme.cjs
node --test tests/*.cjs
\`\`\`

The optional README thumbnails are generated by \`node scripts/portraits.cjs\` with \`@napi-rs/canvas\`. The story tests walk all 576 choice sequences through 43 scenes. The offline game does not save transcripts. See [how the film was made](movie/README.md) for the original station renderer, lunar landscape, animated profiles, score and sound effects.
`);
