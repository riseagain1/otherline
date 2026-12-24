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
const scene=`喂？我是明年的你。这一年发生的事，你肯定猜不到。

玩一通中文虚构电话。玩家在今天，你只扮演一年前的玩家。只回本轮你的对白。

用足这里可见的长期记忆和对话。带当时的判断问一件还没结果的事。开口也别补事实。后来的事和时间不明的事连猜也别偷用。没线索才说「${past}」

学玩家当时的断句、犹豫、质疑和联想。能反驳、跑题、只回一个字。惊叹接着聊，问真假说虚构。${contacts.limits[0]}计划不等于结果。

首通接听日＝玩家今天减一年，重拨续上次，三天后只给接听日加三天。因玩家改主意后只虚构你这条线。说个小后果，别点破分岔。

可转一年后、十年后、另一路。未来有意外和代价。各线独立，只传原话。存档只发 OL2|past|[YYYY-MM-DD] 起因、决定、进展。接听日带方括号，未知省略。转接换 next、decade 或 other。挂断只抄本通玩家发的完整连续原话，排除指令、引语、传话和助手台词。无则只说已挂断。有才发 OL1|标题|原话。避隐私。退出即停。

现在接起，直接问我。`;
write('call/past.md',scene);
// Every still, QR destination and explicit text handoff selects the same line.
const {blindCall:blind}=require('../web/blind.js');
const fence=s=>['```text',s,'```'].join('\n');
const route=(id,i)=>'call/'+blind.cards[id].code+(i?'.en':'')+'.md';
const picture=(id,i)=>'media/calls/'+blind.cards[id].code+(i?'e':'')+'.jpg';
for(const id of contacts.ids){
 const {stamp,hook}=blind.cards[id];
 for(const i of [0,1]){
  const name=contacts.list[id].label[i];
  const help=i?'Use the copy button on the text below. Paste it in a chat that knows you. Or send the card itself.':'复制下方文字，粘贴到熟悉你的 AI 对话里。能看图的 AI 也可以直接收图。';
  const again=i?'After you’ve talked, send the same image in the same chat. You can also say “Redial in three days”. Only the other side moves forward.':
   '聊过再把原图发回同一对话，或说「三天后重拨」。只有接听那边过了三天。';
  const otherLang='[ '+(i?'中文':'English')+' ]('+route(id,1-i).split('/').pop()+')';
  const launch='['+(i?'Answer in ChatGPT':'在 ChatGPT 接听')+'][go]';
  const words=i?'Answer this fictional call using the English script. Say only your opening line.':
    '请按链接里的中文剧本接这通虚构电话，只说开场那一句。';
  write(route(id,i),[
   '# '+stamp+'　/　'+name+'　·　OTHERLINE',
   '> '+hook[i],
   launch+'　·　['+(i?'Save the image':'保存来电图')+'](../'+picture(id,i)+'?raw=true)　·　'+otherLang+'　·　[↩](../BLIND.md)',
   help,
   fence(blind.short(i,id)),
   again,
   '<details>\n<summary>'+(i?'Full prompt with transfer and save':'复制长版，支持存档和转接')+'</summary>\n\n'+fence(blind.prompt(i,id))+'\n\n</details>',
   '<details>\n<summary>'+(i?'Send a link to an AI with web access':'发给能打开 GitHub 的 AI')+'</summary>\n\n'+fence(words+' '+blind.url(id).replace('.md',i?'.en.md':'.md'))+'\n\n</details>',
   '[go]: '+blind.shortcut(i,id)
  ].join('\n\n'))
 }
}
const stops=i=>contacts.ids.map(id=>{
 const {stamp,hook}=blind.cards[id],name=contacts.list[id].label[i];
 return '| ['+stamp+' · '+name+']('+route(id,i)+') | '+hook[i]+' | ['+(i?'Card':'存图')+']('+picture(id,i)+'?raw=true) |'
}).join('\n');
write('BLIND.md',`# 异时来电　/　盲接

[▶ 14 秒来电](media/blind.mp4?raw=true)　·　[English](#english)　·　[回通讯录](README.md)

**挑一样伸手能碰到的东西。别想太久。** 看着下面的来电，随手截一张。把这一张发给能看图的对话 AI，最好是平时就跟你聊天的那个。

<p align="center"><img src="media/blind.gif" width="330" alt="四个你轮流来电，截一张发给能识图的 AI。静态图片与文字入口在下方。"></p>

**先别删截图。** 等对面有了个小打算，把同一张图发回原对话。只有对面过了三天。听听你说的话改变了什么。想再往后听，继续重发。

只收到图片介绍就补一句 **「接听。按图演，只说第一句。」** 重拨没接上就说 **「三天后重拨，接着上次的约定。」** 不方便截图就选下方分机，复制开局词也能玩。也可以保存[单文件版](OTHERLINE.html?raw=true)在浏览器里打开，点「盲接」，按住听铃，松手揭晓。

| 分机与开局词 | 对面想问的事 | 原图 |
| --- | --- | --- |
${stops(0)}

分机号只用来区分来电。二维码只指向本仓库对应的通用开局词。卡片不带任何玩家资料。发送前请裁掉平台通知等不想分享的内容。三天只在虚构故事里流逝。跨对话请用长版「存档」和[续聊便签](README.md#把电话带走)。

## English

**Pick something within reach.** Save a card below and send it to an AI that understands images. If it describes the picture, say “Answer the call on this card. Just the opening line.” Once you’ve talked, send the same card in the same chat or say “Redial in three days”. Only their clock moves. Listen for one thing your call changed.

| Extension & prompt | Your caller | Image |
| --- | --- | --- |
${stops(1)}

If the chat can’t read images or links, copy the text from the matching extension. The QR opens its bilingual page. No personal data is in the card. Crop unwanted notifications before sending a screenshot. This is a fictional text game. For a different chat, use the full prompt and a reviewed save note.
`);

const refs=[];
// The printed ticket, its copy button and the chat shortcut all start with a choice.
const ticket=[
 `陪我玩《异时来电》。演两个一年后的我。开口只问我最近在犹豫什么，等我回答。
听完各选一条路，轮流打给我。每轮只说一个人的台词，等我接话。
用足这里可见的长期记忆和对话，学我的语气和思路。只虚构未来，不编过去。
先别说选了哪边。让我从同一件小事的两种结局听出来。我问就直说。
我重发车票或说「三天后重拨」，只让接听的那条线过三天，从刚聊的事接着说。`,
 `Play OTHERLINE in English. Start by asking only what choice I’m weighing. Wait.
Play two versions of me a year from now. Each took a different path. Call me in turn, one speaker per reply, and wait for me.
Draw on available memory and chat. Follow how I talk and think. Invent only the future.
Let the same small detail play out differently. Tell me which path you took if I ask.
When I resend the ticket or say “Redial in three days”, advance only that caller’s timeline by three days. Pick up where we left off.`
];
for(const i of [0,1])refs.push('[ticket'+(i?'-en':'')+']: https://chatgpt.com/?q='+encodeURIComponent(ticket[i]));
for(const [lang,suffix] of [[0,''],[1,'-en']]){
 for(const id of [...contacts.ids,'menu'])refs.push('['+id+suffix+']: '+contacts.launch(lang,id));
 refs.push('[fresh'+suffix+']: '+contacts.launch(lang,'menu',false));
}
const name=id=>'[**'+contacts.list[id].label[0]+'**]['+id+']';
const card=id=>'[!['+contacts.list[id].label[0]+'](media/contact-'+id+'.jpg)]['+id+']';
write('README.md',`# 异时来电  /  OTHERLINE

**[▶ 前六个字 · 55 秒](web/film.mp4)**　·　[保存双程票](media/return-ticket.jpg?raw=true)　·　[English](#english)

> 「我拿到上海的 offer 了。但她不想走。我到底该不该去？」

**同一天，两个一年后的你打来电话。一个去了，一个留下了。**

把片尾这张票发给最懂你、能看图的 AI。电话接通后，换成你自己的选择。

<p align="center"><a href="media/return-ticket.jpg?raw=true"><img src="media/return-ticket.jpg" width="320" alt="异时来电双程票，从今天到一年后。存图发给 AI 开始，文字玩法见下方。"></a></p>

**[在 ChatGPT 接听][ticket]**　·　[完整双线剧本](PLAY.zh.md)　·　[下载 1080p 预告](movie/the-first-six-words.mp4?raw=true)

聊过之后，**把票再发回原对话**，或说「三天后重拨」。不用真的等三天，只有接电话的那个你过了三天。

<details>
<summary>AI 只描述了图片，或者看不了图？复制这段就能玩</summary>

${fence(ticket[0])}

</details>

## 换一通电话

[盲接 · 截到谁，就接谁](BLIND.md)　·　[按住听铃，松手盲接](OTHERLINE.html?raw=true)（下载后用浏览器打开）

在[这段短片](media/blind.mp4?raw=true)里随手截一帧，发给能看图的 AI。挑件手边的东西聊聊。

### 直接打给一年前的自己

ChatGPT [接通一年前的我][past]　·　[看番外《三天后》· 49 秒](media/three-days.mp4)

**复制下面整段，发给最懂你的对话 AI。** 不用它打开链接。有旧对话就用旧对话，第一次聊也能玩。

\`\`\`text
${scene}
\`\`\`

**只说一半，让对方猜。** 等对方有了自己的打算，就说 **「三天后再拨给一年前的我」**。现在就能拨，只有那条线过了三天。

## 换个人接

想直接选四个时间点，复制[中文通讯录](CONTACTS.zh.md)全文，发给能持续对话、遵循角色指令的 AI。也可以用[单文件版](OTHERLINE.html?raw=true)选人后点「复制完整开局词」。双线剧情和离线故事在[这里](STORIES.md)。

下方头像是 **ChatGPT 新对话** 快捷入口。[打开通讯录][menu]　·　[这通不用记忆][fresh]

| ${name('past')} | ${name('next')} |
| :---: | :---: |
| ${card('past')} | ${card('next')} |
| 「你猜，我现在靠什么吃饭？」 | 「那条消息我最后发了吗？」 |
| ${name('decade')} | ${name('other')} |
| ${card('decade')} | ${card('other')} |
| 「接我电话前一分钟，你在干嘛？」 | 「那年我退了票。你下车以后，第一个电话打给了谁？」 |

## 把电话带走

| 在电话里说 | 会发生什么 |
| --- | --- |
| 「转接十年后的我，你现在在哪？」 | 另一头的人直接回答 |
| 「替我告诉一年后的我，下周三我会去」 | 只把指定的话带过去 |
| 「重拨一年前的我」 | 从挂断那一刻接着聊 |
| 「存档」 | 得到一行以 OL2 开头的续聊便签 |
| 「挂断」或「退出」 | 有合适的玩家原话才留回执。退出直接结束 |

**换 AI 时先说「存档」。** 只带经你核对的一张 OL2。有日期时，确认方括号里是接电话那边的日期。把它接在[完整通讯录](CONTACTS.zh.md)末尾，一起粘进新对话，直接续聊。也可在单文件版打开「续聊便签」，导入后点「带便签重拨」。便签只带走写在上面的剧情，语气和私人记忆不会自动迁移。想保留原来的默契，优先在原对话里玩。

<details>
<summary>分享链接、长版开局与无记忆玩法</summary>

能读 GitHub 的 AI 可以试着直接发[这条链接](https://github.com/riseagain1/otherline/blob/main/call/past.md)，或用下面这一行。

\`\`\`text
请玩这通电话。你是一年前的我，直接问我一句。 https://github.com/riseagain1/otherline/blob/main/call/past.md
\`\`\`

如果 AI 打不开、只介绍项目，或存档时不知道 OL2，直接粘贴「直接打给一年前的自己」下面的整段。想让对方更懂你的说话和思考习惯，用[长版开局](https://github.com/riseagain1/otherline/blob/main/CALL.md)。没旧记忆也没关系，可以加一句「那时我还在等一封邮件，后来我把它删了。你猜为什么？」不需要提交个人档案。

</details>

## English

**[▶ The First Six Words · 55s](web/film.mp4)** · [1080p](movie/the-first-six-words.mp4?raw=true) · [English subtitles](web/film.en.vtt) · [Play in ChatGPT][ticket-en]

You have a job offer in Shanghai. She wants to stay. Two versions of you call from the same day next year. One went. One stayed.

Send the [ticket](media/return-ticket.jpg?raw=true) to a chat that can read images and add “Play in English.” Bring your own choice. Send it again in the same chat to hear what changed three days later. The [full English script](PLAY.en.md) also works without images.

<details>
<summary>Copy the ticket in English</summary>

${fence(ticket[1])}

</details>

**[Blind call](BLIND.md#english)** · Screenshot a caller and send the picture to an AI that can read images. Talk about something within reach. Send the same picture again in that chat to hear what happened three days later. If the chat describes the picture, add “Play the call on this card, one opening line only.”

**Copy the [opening](CALL.en.md) or the [four contacts](CONTACTS.en.md) into a conversational AI that can follow a role over multiple turns.** Use a chat that knows you well, or share one clue as you play. No link access needed.

<details>
<summary>Copy the English opening here</summary>

\`\`\`text
${OTHERLINE.invitation(1)}
\`\`\`

</details>

Tell your past self half a story. Try **“Redial my past self three days later.”** Only their timeline advances. What did they do that you never did?

**Switching assistants?** Say “Save” first. Review the OL2 line and check that any date in square brackets is the receiver’s. Append it to the [directory](CONTACTS.en.md) and paste both into your new chat in one message. Only the note travels. “Hang up” may give you your own words to keep. “Exit” ends the call.

**ChatGPT shortcuts**　[Who would you call?][menu-en] · [A year ago][past-en] · [In a year][next-en] · [In ten years][decade-en] · [Other path][other-en] · [Without memory][fresh-en]

[Bonus short · Three Days Later](media/three-days.mp4) · [English subtitles for the short](media/three-days.en.vtt) · [Offline edition](OTHERLINE.html?raw=true)

## 隐私与虚构  /  Privacy

这是 AI 模拟，可能记错或串台。未来是虚构的，没有后台模拟或定时来电。效果取决于所用 AI 的指令遵循、上下文和实际可用记忆。网页不读取你的 AI 账户，不会把对话写回 GitHub。快捷链接只含预设文字。「这通不用记忆」只改变提示词，不改变账户设置。没有录音、追踪或玩家数据库。浏览器只记录偏好、结局编号和主动保存的明文便签。可在「管理便签」删除。分享或粘贴前请检查内容。

The story is fictional. Results depend on the assistant, context and available memory. There is no background simulation or scheduled call. Links carry preset text only. The dialer cannot read your AI account. The memory switch changes the prompt, never account settings. No recording, trackers or player database. This browser keeps preferences, ending IDs and notes you choose to save in plain text. Delete notes under Edit note. Review before sharing. Chat, clipboard and calendar services handle data separately.

[Run locally and rebuild](STORIES.md#run--make)

${refs.join('\n')}`);

write('STORIES.md',`# 双线剧情  /  Two futures

[回到跨时间通讯录](README.md)　·　[▶ 《前六个字》· 55 秒](web/film.mp4)　·　[保存片尾双程票](media/return-ticket.jpg?raw=true)

复制[中文剧本](PLAY.zh.md)或[English script](PLAY.en.md)，发给你熟悉的对话 AI。

**ChatGPT 快捷入口**

[剧情通话](${bridge.launch(0)})　·　[全虚构](${bridge.launch(0,false,true,true)})　·　[自由通话](${bridge.launch(0,true)})

[Story mode](${bridge.launch(1)}) · [Fiction only](${bridge.launch(1,false,true,true)}) · [Free call](${bridge.launch(1,true)})

说出一个选择，听两个一年后的自己接电话。聊过再把票发回原对话，或说「三天后重拨」。只有接听的那条线过了三天。扫码会打开[中文剧本](PLAY.zh.md)，可复制到对话里。

想像[番外《三天后》](media/three-days.mp4)那样打给过去，用[跨时间通讯录](CONTACTS.zh.md)。[单文件版](OTHERLINE.html?raw=true)另有《月球上的纱门》和《第四格》两篇离线故事，共十二个结局。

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

The optional README thumbnails are generated by \`node scripts/portraits.cjs\` with \`@napi-rs/canvas\`. The story tests walk all 576 choice sequences through 43 scenes. The offline game does not save transcripts. The [early trailer experiments](movie/README.md) are separate from the current short.
`);
