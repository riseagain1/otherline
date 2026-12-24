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
write('CALL.md',OTHERLINE.invitation(0));
write('CALL.en.md',OTHERLINE.invitation(1));
fs.mkdirSync(dir+'call',{recursive:true});
// The shareable scene has one speaker. Keep CALL.md as the longer, compatible version.
const past=contacts.list.past.line[0];
write('call/past.md',`玩家说「喂？我是明年的你。这一年发生的事，你肯定猜不到。」

这通中文虚构电话里，玩家在今天，ChatGPT 只扮演一年前的玩家。接起电话就说一句对白，等玩家接话。

充分结合 ChatGPT 可见的长期记忆和对话。按一年前的脾气，挑当时正等结果、又很有自己想法的一件事问。只知道那时已知的事，后来的事和时间不明的事连猜也别偷用。没线索才说「${past}」

听见意外可以不信，抓住最想不通的细节。让玩家慢慢剧透。每次一两句口语，别讲玩法、总结或说教。保护隐私。${contacts.limits[0]}计划不等于结果。

玩家要求才转接一年后、十年后或另一条路的自己。只演新接听者，未来的得失和代价要讲得通，私聊不串台。重拨接着聊。传话只带原句。存档用 OL2|past|本通悬念，转接后用 next、decade 或 other。挂断用 OL1|标题|本通玩家原话。退出即停。

一年前的我接起电话，开口就问——`);
const refs=[];
for(const [lang,suffix] of [[0,''],[1,'-en']]){
 for(const id of [...contacts.ids,'menu'])refs.push('['+id+suffix+']: '+contacts.launch(lang,id));
 refs.push('[fresh'+suffix+']: '+contacts.launch(lang,'menu',false));
}
const name=id=>'[**'+contacts.list[id].label[0]+'**]['+id+']';
const card=id=>'[!['+contacts.list[id].label[0]+'](media/contact-'+id+'.jpg)]['+id+']';
write('README.md',`# 异时来电  /  OTHERLINE

**[接通一年前的我][past]**　·　[打开通讯录][menu]　·　[English][menu-en]

> 「咱那家电影院，最后开在哪儿了？」
>
> 「我只告诉你一件事。上周四，七个观众到站都下车了。」
>
> 「等下。什么叫到站？」

点上方「接通」，或者把下面这一行发给平时陪你聊天的 ChatGPT。你知道后来发生了什么。要不要剧透，随你。

\`\`\`text
请玩这通电话。你是一年前的我，直接问我一句。 https://github.com/riseagain1/otherline/blob/main/call/past.md
\`\`\`

默认请 ChatGPT 充分参考当前能用的长期记忆和对话。过去的你按当时的想法猜，未来的你从今天的生活往下走。你们可以争，可以聊废话，想换话题就换。

| ${name('past')} | ${name('next')} |
| :---: | :---: |
| ${card('past')} | ${card('next')} |
| 「你猜，我现在靠什么吃饭？」 | 「那条消息我最后发了吗？」 |
| ${name('decade')} | ${name('other')} |
| ${card('decade')} | ${card('other')} |
| 「接我电话前一分钟，你在干嘛？」 | 「那年我退了票。你下车以后，第一个电话打给了谁？」 |

点头像也能拨号。文字停在输入框就点发送。也可以只发[这条链接](https://github.com/riseagain1/otherline/blob/main/call/past.md)。如果它只介绍了文件，补一句「接通，只说第一句」。读不到文件，就复制[第一通电话](https://github.com/riseagain1/otherline/blob/main/CALL.md)或[完整通讯录](CONTACTS.zh.md)的正文。

<details>
<summary>换个人接，或者下次再打</summary>

| 在电话里说 | 会发生什么 |
| --- | --- |
| 「转接十年后的我，你现在在哪？」 | 另一头的人直接回答 |
| 「替我告诉一年后的我，下周三我会去」 | 只把这句话带过去 |
| 「重拨一年前的我」 | 在同一对话里续上没聊完的事 |
| 「存档」 | 拿到一行 OL2 便签，核对后自己留好 |
| 「挂断」或「退出」 | 挂断留一句回执，退出直接结束 |

[下载单文件通讯录](OTHERLINE.html?raw=true)，用浏览器打开。选人后点「复制开局词」，就能到原对话粘贴发送。想带上次的话去新对话，在「续聊便签」贴入 OL2，核对联系人和内容，再决定是否存到本机。用便签接着聊需要自己复制到 ChatGPT。主拨号按钮不带便签。

</details>

[预告片与双线剧情](STORIES.md)　·　[单文件版](OTHERLINE.html?raw=true)　·　[这通不用记忆][fresh]

## Who would you call?

[Me a year ago][past-en] · [Me in a year][next-en] · [Me in ten years][decade-en] · [The other me][other-en]

Paste [the first call](CALL.en.md) into your usual ChatGPT conversation. Your past self still has a question you know the answer to. How much will you tell them?

Calls ask ChatGPT to draw on the long-term memories and conversation available to it at the time. Just talk. Transfer, relay a line or redial in the same chat. Say “Save” for a note you can review and copy into [OTHERLINE.html](OTHERLINE.html?raw=true). “Exit” ends the call. Choose Copy prompt to use an existing chat or paste the [full directory](CONTACTS.en.md). [Call without memory][fresh-en] · [Trailer and two futures](STORIES.md)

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

Use the [fictional call scenarios](tests/calls.md) to check the dialogue by ear. Node 20+ runs the tests and rebuilds the offline file. No package install is needed for gameplay or tests.

\`\`\`sh
node scripts/standalone.cjs
node scripts/readme.cjs
node --test tests/*.cjs
\`\`\`

The optional README thumbnails are generated by \`node scripts/portraits.cjs\` with \`@napi-rs/canvas\`. The story tests walk all 576 choice sequences through 43 scenes. The offline game does not save transcripts. See [how the film was made](movie/README.md) for the original station renderer, lunar landscape, animated profiles, score and sound effects.
`);
