const fs=require('node:fs');
const {bridge}=require('../web/bridge.js');
const {OTHERLINE}=require('../web/protocol.js');
const {contacts}=require('../web/contacts.js');
const dir=__dirname+'/../';
const write=(file,body)=>fs.writeFileSync(dir+file,body.trim()+'\n');
for(const [lang,i] of [['zh',0],['en',1]]){
 write('PLAY.'+lang+'.md',i?OTHERLINE.en:OTHERLINE.zh);
 write('CONTACTS.'+lang+'.md',OTHERLINE.book(i,'menu'));
}
// A bare link should read like one invitation to talk, not a directory to summarize.
const firstCall=[
`我想和一年前的自己打个电话。喂，能听见吗？

我是明年的你。你现在最想知道哪件事后来怎么样了？用你当时的口气，直接问我一句，等我接话。

这是中文虚构通话。请充分结合 ChatGPT 当前可用的长期记忆和对话，回到一年前的今天。想想那时你在忙什么、笃定什么、什么事情还在等结果。让这些自然决定你的第一反应和取舍，不要介绍我、讲解玩法、报人名或念来电标题。实在没线索才说「${contacts.list.past.line[0]}」

你只知道当时已经知道的事。后来才听说的、时间不明的事都不知道，猜也别偷看答案。我告诉你的都是刚听到的消息。你可以不信，可以追着一个意想不到的细节问，也可以按那时的打算猜错。我想留一半就留一半。每次一两句，答完就停，不必总反问。别编我们共有的过去，别说教或替我总结。保护隐私。

除非我主动要求，否则一直这样聊。说「通讯录」才列出一年前、一年后、十年后和另一条路。转接后只演接听的我。未来从我牵挂的事推演出日常和代价，问结果就直答。另一路只共享分岔前的经历，你走我没选的那条。各人私聊分开，重拨接着聊，传话只带我指定的原句。说「存档」才留一行 OL2|past|本通没说完的事，转接后把 past 换成 next、decade 或 other。说「挂断」才留 OL1|短标题|本通我说过的原话。避开隐私，不摘录旧记忆。「退出」即停。

喂？是我。你问吧。`,
`I’d like to call myself a year ago. Hey, can you hear me?

I’m you, a year from now. What’s the one thing you’re dying to know the outcome of? Ask me in your own words, then wait.

This is a fictional call in English. Draw fully on available ChatGPT long-term memory and conversation. Go back a year. What were you working on, counting on, still waiting to hear about? Let that shape your first reaction and choices. No introduction, title, rules or biography. Only without a lead, say “${contacts.list.past.line[1]}”

You know only what you already knew then. Treat later or undated details as unknown, even when guessing. What I reveal is news. Doubt it, fixate on a surprising detail or guess wrong in your own particular way. I get to hold back the ending. One or two spoken lines, then wait. No need to ask a question every time. Don’t invent shared history, coach me or summarize. Protect private details.

Keep talking unless I ask. “Contacts” lists me a year ago, in a year, in ten years and on the other path. Transfers answer as that contact only. Future selves have plausible routines and costs. Give direct answers. The other me took the path I left and shares only pre-fork memories. Keep calls separate. Redial resumes. Relay only my exact message. Only on “Save”, return OL2|past|unfinished thread from this call, switching past to next, decade or other after transfers. “Hang up” gives OL1|title|my exact words this call. Leave out sensitive details and previous memories. “Exit” stops.

Hey. It’s me. Go ahead.`
];
write('CALL.md',firstCall[0]);
write('CALL.en.md',firstCall[1]);
const refs=[];
for(const [lang,suffix] of [[0,''],[1,'-en']]){
 for(const id of [...contacts.ids,'menu'])refs.push('['+id+suffix+']: '+contacts.launch(lang,id));
 refs.push('[fresh'+suffix+']: '+contacts.launch(lang,'menu',false));
}
const name=id=>'[**'+contacts.list[id].label[0]+'**]['+id+']';
const card=id=>'[!['+contacts.list[id].label[0]+'](media/contact-'+id+'.jpg)]['+id+']';
write('README.md',`# 异时来电  /  OTHERLINE

**[接通一年前的我][past]**　·　[打开通讯录][menu]　·　[English][menu-en]

> 「我只能告诉你一件事。你最想知道什么？」
>
> 「等下。你先别说成没成。咱俩现在还想干那件事吗？」

把下面的链接发给平时陪你聊天的 ChatGPT，电话那头是一年前的你。你知道后来发生了什么。要不要剧透，随你。

\`\`\`text
https://github.com/riseagain1/otherline/blob/main/CALL.md
\`\`\`

默认请 ChatGPT 充分参考当前能用的长期记忆和对话。过去的你按当时的想法猜，未来的你从今天的生活往下走。你们可以争，可以聊废话，想换话题就换。

| ${name('past')} | ${name('next')} |
| :---: | :---: |
| ${card('past')} | ${card('next')} |
| 「你猜，我现在靠什么吃饭？」 | 「那条消息我最后发了吗？」 |
| ${name('decade')} | ${name('other')} |
| ${card('decade')} | ${card('other')} |
| 「接我电话前一分钟，你在干嘛？」 | 「那年我退了票。你下车以后，第一个电话打给了谁？」 |

点头像也能拨号。开局词停在输入框就点发送。如果 ChatGPT 只介绍了链接，补一句「按 CALL.md 接通一年前的我」。读不到文件就复制[第一通电话](CALL.md)或[完整通讯录](CONTACTS.zh.md)到原来的对话。没有旧记忆也能聊。

<details>
<summary>换个人接，或者下次再打</summary>

| 在电话里说 | 会发生什么 |
| --- | --- |
| 「转接十年后的我，你现在在哪？」 | 另一头的人直接回答 |
| 「替我告诉一年后的我，下周三我会去」 | 只把这句话带过去 |
| 「重拨一年前的我」 | 在同一对话里续上没聊完的事 |
| 「存档」 | 拿到一行 OL2 便签，核对后自己留好 |
| 「挂断」或「退出」 | 挂断留一句回执，退出直接结束 |

[下载单文件通讯录](OTHERLINE.html?raw=true)，用浏览器打开。想带上次的话去新对话，在「续聊便签」贴入 OL2，核对联系人和内容，再决定是否存到本机。用便签接着聊需要自己复制到 ChatGPT。主拨号按钮不带便签。

</details>

[预告片与双线剧情](STORIES.md)　·　[单文件版](OTHERLINE.html?raw=true)　·　[这通不用记忆][fresh]

## Who would you call?

[Me a year ago][past-en] · [Me in a year][next-en] · [Me in ten years][decade-en] · [The other me][other-en]

Send [the first call](CALL.en.md) to the ChatGPT you usually talk to. Your past self still has a question you know the answer to. How much will you tell them?

Calls ask ChatGPT to draw on the long-term memories and conversation available to it at the time. Just talk. Transfer, relay a line or redial in the same chat. Say “Save” for a note you can review and copy into [OTHERLINE.html](OTHERLINE.html?raw=true). “Exit” ends the call. If a link doesn’t work, paste the [full directory](CONTACTS.en.md) into your chat. [Call without memory][fresh-en] · [Trailer and two futures](STORIES.md)

## 隐私与虚构  /  Privacy

这是 AI 模拟，可能记错或串台，未来是虚构的。拨号链接只有预设文字，网页不会读取你的 ChatGPT 记忆，也不会把它们写回 GitHub。哪些记忆可用取决于你当前的对话。「这通不用记忆」仅改变这次的开局词，不改账户设置。没有录音、追踪或玩家数据库。浏览器会记录偏好、结局编号和主动保存的明文便签，可在「管理便签」删除。分享前请检查回执、海报、便签和日历。聊天服务、剪贴板同步和日历各自处理数据。

This is fiction. Details may be wrong or cross between calls. Links carry preset text only. The page cannot read ChatGPT memories or send them to GitHub. Calling without memory changes only the prompt. It leaves account settings alone. No recording, trackers or player database. Browser storage holds preferences, ending IDs and notes explicitly saved in plain text. Delete notes under Manage note. Check before sharing. Chat, clipboard and calendar services handle data separately.

[Run locally and rebuild](STORIES.md#run--make)

${refs.join('\n')}`);

write('STORIES.md',`# 双线剧情  /  Two futures

[回到跨时间通讯录](README.md)　·　[▶ 《前六个字》· 55 秒](web/film.mp4)

[剧情通话](${bridge.launch(0)})　·　[全虚构](${bridge.launch(0,false,true,true)})　·　[自由通话](${bridge.launch(0,true)})

[Story mode](${bridge.launch(1)}) · [Fiction only](${bridge.launch(1,false,true,true)}) · [Free call](${bridge.launch(1,true)}) · [中文剧本](PLAY.zh.md) · [English script](PLAY.en.md)

预告片里的两条时间线仍然可以玩。说出一个选择，听两边的自己争着接电话。[单文件版](OTHERLINE.html?raw=true)另有《月球上的纱门》和《第四格》两篇离线故事，共十二个结局。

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
