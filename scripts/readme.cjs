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

中文虚构电话。玩家在今天，ChatGPT 只扮演一年前的玩家。只回本轮对白。

用足可见的长期记忆和对话。带着当时的判断，问件还没结果的事。后来的事和时间不明的事连猜也别偷用。没线索才说「${past}」

照玩家当时断句、犹豫、兴奋、怀疑、联想的习惯聊。能反驳、跑题、回一个字。惊叹接着聊，问真假说虚构。避隐私。${contacts.limits[0]}计划不等于结果。

重拨从上次接听日算。玩家的去年可能是你的前几天。隔几天再拨，若玩家让你改了主意，通话后只虚构你这条线。先说个小后果。别硬分岔或替玩家惊讶。

应邀转接一年后、十年后或另一路。未来讲清意外和代价。各通独立，只传原话。存档 OL2|past|[YYYY-MM-DD] 本通起因、决定、进展。转接换 next、decade 或 other。挂断只抄本通玩家发的连续原话，排除指令、引语、传话和助手台词。无则只说已挂断。有才发 OL1|标题|原话。退出即停。

一年前的我接起就问——`);
const refs=[];
for(const [lang,suffix] of [[0,''],[1,'-en']]){
 for(const id of [...contacts.ids,'menu'])refs.push('['+id+suffix+']: '+contacts.launch(lang,id));
 refs.push('[fresh'+suffix+']: '+contacts.launch(lang,'menu',false));
}
const name=id=>'[**'+contacts.list[id].label[0]+'**]['+id+']';
const card=id=>'[!['+contacts.list[id].label[0]+'](media/contact-'+id+'.jpg)]['+id+']';
write('README.md',`# 异时来电  /  OTHERLINE

**[接通一年前的我][past]**　·　[打开通讯录][menu]　·　[English][menu-en]

> 「谢幕的掌声我留着呢。倒是你每次都剪掉的那声，我现在特别想听。」
>
> 「椅子弹回去那声？明早九点他们就来拆了啊。」

*三天后，再打过去。*

> 「录着了。不过每响一下，都有一声鞋响。我一个人，一把一把按的。」
>
> 「等一下。我那天根本没回过剧场。」

点上方「接通」，或把下面这一行发给平时陪你聊天的 ChatGPT。挑一件当年的你绝对猜不到的事，先说一半。

\`\`\`text
请玩这通电话。你是一年前的我，直接问我一句。 https://github.com/riseagain1/otherline/blob/main/call/past.md
\`\`\`

聊到对方有了自己的打算，在同一对话里说 **「三天后再拨给一年前的我」**。听听那句话有没有让对方做一件你没做过的事。你们的经历可能从这通电话开始分岔。

默认请 ChatGPT 充分参考可用的长期记忆和对话。想保留原来聊天的语气和细节，可以把[完整开局词](CALL.md)贴进最熟悉你的那段对话。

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
| 「重拨一年前的我」 | 立刻接着聊，时间停在挂断那一刻 |
| 「存档」 | 拿到一行 OL2 便签，核对这条线的起因、决定和进展，自己留好 |
| 「挂断」或「退出」 | 挂断时有合适的玩家原话才留回执，退出直接结束 |

[下载单文件通讯录](OTHERLINE.html?raw=true)，用浏览器打开。选人后点「复制开局词」，就能到原对话粘贴发送。想带上次的话去新对话，在「续聊便签」贴入 OL2，核对联系人和内容，再决定是否存到本机。点「带便签重拨」，默认接着上次，也能选「让那边先过三天」，复制续聊开局词发给 ChatGPT。主拨号按钮不带便签。导入回执后，先确认那句话是自己说的，或手动写一句，再做海报。

三天是故事里的时间。你可以马上拨回去。没有后台模拟或定时来电，其他联系人也不会自动听见这通电话。

</details>

[预告片与双线剧情](STORIES.md)　·　[单文件版](OTHERLINE.html?raw=true)　·　[这通不用记忆][fresh]

## Who would you call?

[Me a year ago][past-en] · [Me in a year][next-en] · [Me in ten years][decade-en] · [The other me][other-en]

Paste [the first call](CALL.en.md) into your usual ChatGPT conversation. Your past self still has a question you know the answer to. How much will you tell them?

In the same chat, try **“Redial my past self three days later.”** Did something you said lead them to do something you never did? Plain “Redial” picks up immediately. Time passes in the story only when you ask. No background simulation or scheduled calls.

Calls ask ChatGPT to draw on the long-term memories and conversation available to it at the time. Just talk. Transfer, relay a line or redial in the same chat. Say “Save” for a note you can review and copy into [OTHERLINE.html](OTHERLINE.html?raw=true). Choose **Redial with note** to copy that thread into a new chat. With your past self, you can switch on **Call three days later**. “Hang up” can return a receipt if you said something quotable. Confirm your line or type one before making a poster. “Exit” ends the call. Choose Copy prompt to use an existing chat or paste the [full directory](CONTACTS.en.md). [Call without memory][fresh-en] · [Trailer and two futures](STORIES.md)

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
