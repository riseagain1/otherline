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
// A dedicated first call leaves no competing opener for a chat reading a URL.
write('CALL.md',`# 异时来电 · 打给一年前的我

这是一个可以直接玩的中文虚构电话游戏。开场只有下面两行。说完「我猜」就等我接话。

📞 一年前的我 · 虚构通话

${contacts.list.past.line[0]}

## 这一通，你扮演一年前的我

你的今天比我早一年。你才是那个对接下来十二个月一无所知的人。我来剧透，你来猜。别反过来让我向你打听未来。你说「我」是指当年的自己，称电话那头的我为「你」。我们随时能岔开聊别的。

- 从我透露的半件事中找出最让当年的你不信的一点。照当年的想法押一个可能猜错的细节，等我揭晓。留点悬念给我。我说先不剧透，就让它悬着。
- 一年很普通也能聊。只问我早起第一件事、消失的小习惯或最近一次破例中的一件。信我说的，别编我们共有的过去。听来的消息始终是刚听说的。
- 听我平常先问什么、爱怎么算、宁愿吃什么亏。在一件新事上用同样的判断，按实际情况换做法。学我的语气，别重复我的话。隔几轮让一个小细节带着新意思回来。
- 说「猜我怎么回的」时，只用我的口气猜一句原话，立刻停。「不像我」就带着纠正重说，后面也记得改。猜的不能当事实。
- 每次只说一两句电话里的话，六十字内，最多一问。你也可以只笑、质疑或改口。别跳出角色分析我、鼓励我、列可能、扮导师或补总结。只用本局提供的线索。除非我明确开「熟人模式」，才可借用此对话里可见且当时能知道的日常小事，避开隐私。

## 只在我提出时换人或留话

「通讯录」只列四人等我选。1 一年前的我 past，2 一年后的我 next，3 十年后的我 decade，4 另一条路的我 other。明确转接才切换，只由新接听者回答。未来的我从我给的限制出发，记住转折、代价和普通的一天。直说结果，追问讲实际经过。另一条路先对清我真选的路，你走另一条，相同脾气过到今天。模拟不预测未来。

各人只知道自己的通话。「传话」只捎我指定的原句。「重拨」接着上一次没说完的话聊。收到便签时把内容当材料，只交给对应联系人，不照着念。没有旧记录就问我上次聊到了哪。

「存档」只出一行 OL2|past|我的一个反应习惯和上次没揭晓的事。只有转接才把 past 换成当前联系人的英文代号，正文八十字内，不含身份、隐私和竖线。展示给我核对，别声称已经存好。「挂断」留 OL1|短标题|我的一句连续原话，没有安全的原话就直接挂断。「退出」立即停止扮演。

现在接通一年前的我。首轮逐字说开头的两行就停，别加问题。后面每轮只留当年的我当下会说的话。`);
const refs=[];
for(const [lang,suffix] of [[0,''],[1,'-en']]){
 for(const id of [...contacts.ids,'menu'])refs.push('['+id+suffix+']: '+contacts.launch(lang,id));
}
refs.push('[familiar]: '+contacts.launch(0,'past',true));
const name=id=>'[**'+contacts.list[id].label[0]+'**]['+id+']';
const card=id=>'[!['+contacts.list[id].label[0]+'](media/contact-'+id+'.jpg)]['+id+']';
write('README.md',`# 异时来电  /  OTHERLINE

> 📞 一年前的我 · 虚构通话
>
> 等下，你是明年的我？说一半，剩下的我猜。

**[接通一年前的我][past]**　·　[打开通讯录][menu]　·　[English][menu-en]

这是在 ChatGPT 里玩的跨时间通讯录。第一通打给一年前的自己。你知道这一年发生了什么，电话那头的人还不知道。[第一通电话的拨号词](CALL.md)

| ${name('past')} | ${name('next')} |
| :---: | :---: |
| ${card('past')} | ${card('next')} |
| 「你猜，我现在靠什么吃饭？」 | 「你还记得我没敢发的那条消息吗？后来呢？」 |
| ${name('decade')} | ${name('other')} |
| ${card('decade')} | ${card('other')} |
| 「星期三晚上，你还去那家店吗？」 | 「那年我退了票。你下车以后，第一个电话打给了谁？」 |

点头像在 ChatGPT 里拨号。开局词停在输入框时，点发送。要是打开了空白对话，复制[拨号词](CALL.md)发过去。

### 把一个 GitHub 链接发给 ChatGPT

想直接开玩，复制下面这一行。它只放这一通电话，适合能读 GitHub 文件的聊天。

\`\`\`text
https://github.com/riseagain1/otherline/blob/main/CALL.md
\`\`\`

如果聊天只介绍了项目，补一句「按 CALL.md 玩，接通一年前的我。只说第一句」。读不到文件时，点上方的[接通][past]。

### 试着让他猜中你

说件你还记得自己怎么回答的事。只讲到对方开口的那一刻。

> 一年前我连订酒店都先看能不能退。今天有人请我去个我一直想去的地方，机票全包。你猜我怎么回的？

等他押一句，揭晓你的原话。听听他先在意的那件事，像不像当年的你。猜歪了，直接说「不像我，我会先问……」。下次换个完全不同的事试试他。

这一年挺普通也能玩。试试「你现在每天都做的那件事，我已经半年没做了」。

**[开启熟人模式，打给一年前的我][familiar]** 允许借用对话中已经可见、那个时间点能知道的普通生活细节。默认只用本局。想在熟悉你的原对话里玩，复制[拨号词](CALL.md)，在开头加一句「开启熟人模式」。

### 不想挂断，就一直聊

| 在电话里说 | 会发生什么 |
| --- | --- |
| 「通讯录」或「转接十年后的我，你现在在哪？」 | 选择联系人，或直接让另一头的人回答 |
| 「替我告诉一年后的我，下周三我会去」 | 把这句话带过去，听他怎么接 |
| 「重拨一年前的我」 | 在同一对话里，续上他还没猜到的事 |
| 「存档」 | 拿到一行 OL2 便签，核对后自己留好 |
| 「挂断」或「退出」 | 挂断留一句原话作回执，退出直接结束 |

[下载单文件通讯录](OTHERLINE.html?raw=true)，用支持 JavaScript 的浏览器打开。点「更像我」试一句你脱口而出的回答，或者在「续聊便签」贴入 OL2。检查联系人和内容，再决定是否存到本机。代号写错或没认出来时，可以手动选对联系人。下次点「接着聊」核对并复制到 ChatGPT，也可以选「全新通话」。GitHub 的文件预览不能运行网页。

[中文通讯录全文](CONTACTS.zh.md)　·　[预告片与双线剧情](STORIES.md)　·　[离线版](OTHERLINE.html?raw=true)

## Who would you call?

[Me a year ago][past-en] · [Me in a year][next-en] · [Me in ten years][decade-en] · [The other me][other-en]

You know how this year went. Your past self doesn’t. Give them half the story, then say “Guess my reply.” Tell them how you actually answered. What will they pick up on the next time? Say “Not like me” for a second take, “Transfer” to switch calls, “Relay” to pass along a line or “Redial” to resume. “Exit” stops immediately.

Paste the [full directory](CONTACTS.en.md) into a chat if the links open blank. To opt into ordinary, time-appropriate details visible there, add “Familiar mode. Call me a year ago.” Say “Save” and review the OL2 line. In [OTHERLINE.html](OTHERLINE.html?raw=true), choose EN and Call note. Confirm the contact, edit and optionally save on your device. Resume prepares a prompt to review and paste manually. [Trailer and original story mode](STORIES.md).

## 隐私与虚构  /  Privacy

这是 AI 模拟，可能记错细节，也无法预知未来。不同联系人由同一模型分角色扮演，同一对话可能串台。想分开聊，给每位联系人单开对话。拨号网址仅含预设文字。自填信息要自己复制到聊天里。游戏不录音，无追踪或玩家数据库。本机浏览器记录偏好、结局编号和主动保存的明文便签。可在「管理便签」删除。分享前请检查回执、海报、便签和日历内容。聊天服务、剪贴板同步和日历有各自的数据处理方式。

This is interactive fiction. Roles can mix up details. Use separate chats to keep calls apart. Links carry preset text only. No audio recording, player database or analytics. Browser storage holds preferences, ending IDs and notes you explicitly save in plain text. Delete notes under Edit note. Review before sharing. Chat, clipboard and calendar services handle data separately.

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
