const fs=require('node:fs');
const {bridge}=require('../web/bridge.js');
const {OTHERLINE}=require('../web/protocol.js');
const {contacts}=require('../web/contacts.js');
const dir=__dirname+'/../';
const english=require('./english.cjs');
const path=require('node:path');
const home=require('./home.cjs');
const save=(file,body)=>{
 fs.mkdirSync(path.dirname(dir+file),{recursive:true});
 fs.writeFileSync(dir+file,body.trim()+'\n');
};

// All dialer scripts are built in Classic. Old QR codes point at PLAY.zh.md
// and call/*.md, so those exact routes must still deliver the full prompts.
const write=(file,body)=>{
 save('classic/'+file,body);
 if(file==='PLAY.zh.md'){
  save(file,body.replace('](PLAY.en.md)','](classic/PLAY.en.md)')
                .replace('](README.md)','](classic/README.md)'));
 } else if(/^call\/\d{4}(?:\.en)?\.md$/.test(file)){
  save(file,body.replace('](../../media/','](../media/')
                .replace('](../BLIND.md','](../classic/BLIND.md'));
 } else if(['CALL.md','CONTACTS.zh.md','call/past.md','call/live.zh.txt'].includes(file)){
  // Plain-text links are pasted into chat. Even a navigation label alters play.
  save(file,body);
 }
};
const fence=s=>['```text',s,'```'].join('\n');
// Printed tickets and trailer screenshots already point to PLAY.zh.md.
// Keep that address stable and expose a single, complete script on both paths.
for(const [lang,i] of [['zh',0],['en',1]]){
 write('PLAY.'+lang+'.md',[
  i?'# OTHERLINE Classic · Two futures':'# 异时来电 Classic · 双程票',
  i?'**[Start a new ChatGPT call by text][play]** · [中文](PLAY.zh.md)':
    '**[在 ChatGPT 新对话里文字接听][play]**　·　[English](PLAY.en.md)',
  i?'If you see the script in the message box, tap Send. Tell the caller about a choice you’re weighing.':
    '如果剧本还在输入框里，点发送。电话接通后，聊一件你最近拿不准的事。',
  i?'**Calling back?** In the **original chat**, resend the ticket or type “Redial in three days”. Only the active caller moves forward three days.':
    '**想重拨？** 回到**原对话**，重发双程票或说「三天后重拨」。只有接电话的那个你过了三天。',
  i?'## Full script':'## 完整双线剧本',
  i?'For another assistant or if the chat opens blank, send the text below in a chat you choose.':
    '想用其他 AI，或链接打开后是空白，就把下方整段发到你选的对话里。',
  fence(OTHERLINE.prompt(i)),
  i?'[More ways to play](README.md#english)':'[更多玩法](README.md)',
  '[play]: '+bridge.launch(i)
 ].join('\n\n'));
 write('CONTACTS.'+lang+'.md',OTHERLINE.book(i,'menu'));
}
write('CALL.md',OTHERLINE.invitation(0));
write('CALL.en.md',OTHERLINE.invitation(1));
// Keep existing links valid. They use the same full script as direct dial.
const scene=OTHERLINE.invitation(0);
write('call/past.md',scene);
// Every still, QR destination and explicit text handoff selects the same line.
const {blindCall:blind}=require('../web/blind.js');
// The optional reminder is a separate request. Never include it in a game link.
const {operatorLine}=require('../web/operator.js');
for(const [i,lang] of ['zh','en'].entries()){
 write('call/live.'+lang+'.txt',operatorLine.prompt(i));
}
const liveFile=lang=>'https://raw.githubusercontent.com/riseagain1/otherline/main/classic/call/live.'+lang+'.txt';
write('LIVE.zh.md',`# 异时通讯局 Classic · ChatGPT 语音

**[新开一通][live]**　·　[文字版](README.md)　·　[English](LIVE.en.md)

点「新开一通」会把完整开局词带到 ChatGPT。若文字还在输入框里，点发送。想接着上次聊，或页面打开后是空白，就复制下方全文，发到**要玩的那条对话**里。

点消息栏的 **[语音](https://help.openai.com/en/articles/20001274-chatgpt-voice)**，说 **「喂，帮我接通」**。接线员会让你试一下线。你可以先说一句一直没说出口的话。听到「接通了」再决定要不要原样说给对方听。

> 试线时那句，游戏里的另一个你不知道。整段仍在同一个 ChatGPT 对话里，按你的账户设置处理。游戏本身不采集声纹，也不会克隆声音。

| 想做什么 | 在原对话里 |
| --- | --- |
| 先打字 | 直接发消息。另一个你接话，跳过接线员 |
| 从上次继续 | 打开语音说「帮我回拨」 |
| 让对面过三天 | 打字「三天后重拨」，或在语音里说「帮我回拨，接三天后那通」 |
| 想改用文字 | 退出语音后发「继续打字」。时间不再往前跳 |

本版的语音玩法仅支持 ChatGPT。其他 AI 请用[文字通讯录](CONTACTS.zh.md)。快捷链接只带预设文字，不会替你打开麦克风。游戏无法可靠检测语音按钮，靠口令和对话上下文区分。没接上就检查是否开启了实时语音，再说一次口令。打字时若误接，说「继续打字」。

## 语音开局词

[查看完整纯文本](${liveFile('zh')})。如果让 ChatGPT 通过链接读取，请明确要求读完全文再开场。读不到就直接复制下面的内容。

${fence(operatorLine.prompt(0))}

## 三天后提醒

想在现实里等三天，就在聊过之后退出语音，**另行复制并发送下方请求**。直接玩、查看此页或说「三天后重拨」均不预约。需账户支持定时任务，等 ChatGPT 明确确认创建，并开启通知。可在 ChatGPT 的[定时任务](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt)里管理或取消。

提醒只有一条文字消息，不包含故事细节，不会拨号。收到后回到原游戏对话，打字或语音选一种就行。

<details>
<summary>查看单次提醒请求</summary>

${fence(operatorLine.reminder(0))}

</details>

[live]: ${operatorLine.launch(0)}`);
write('LIVE.en.md',`# Time Exchange Classic · ChatGPT Voice

**[Start a new call][live]** · [Play by text](README.md#english) · [中文](LIVE.zh.md)

“Start a new call” opens ChatGPT with the full prompt. If it appears in the composer, tap Send. To continue a game or if the chat opens blank, copy the full prompt below and send it in **the chat you want to play in**.

Tap **[Voice](https://help.openai.com/en/articles/20001274-chatgpt-voice)** in the message bar and say **“Operator, connect me.”** Try out a sentence you’ve been keeping to yourself. When you hear “You’re through”, decide whether to say it again.

> The other self in the story doesn’t hear the line check. The whole exchange is still in one ChatGPT chat and subject to your account settings. The game collects no voiceprint and doesn’t clone your voice.

| To | In the original game chat |
| --- | --- |
| Text your other self | Type directly. No operator |
| Pick up where you left off | Open Voice and say “Call back” |
| Give the caller three days | Type “Redial in three days” or say “Call back, three days later” in Voice |
| Continue typing | Leave Voice and type “Back to text”. No extra days pass |

This edition offers voice play only in ChatGPT. For other assistants, use [text contacts](CONTACTS.en.md). The game cannot turn on your microphone or reliably detect a tap on Voice. It relies on the phrase and context. Check that live Voice is on and repeat the phrase if needed. Type “Back to text” to dismiss the operator.

## Voice prompt

[Open the full plain text](${liveFile('en')}). If you share this link with ChatGPT, ask it to read the whole file before starting. If it can’t, paste the text below.

${fence(operatorLine.prompt(1))}

## Optional reminder

After playing, exit Voice. **Copy and send the separate request below only if you want a reminder in three real days.** Reading this page, playing and skipping story time schedule nothing. Scheduled tasks must be available on your account. Wait for ChatGPT to confirm creation, then check your notification settings. Manage or cancel the task in [Scheduled](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt).

The reminder is a single text notification with no story details. It won’t dial you. Go back to your original game and choose either text or Voice to continue.

<details>
<summary>Read the one-time reminder request</summary>

${fence(operatorLine.reminder(1))}

</details>

[live]: ${operatorLine.launch(1)}`);

const route=(id,i)=>'call/'+blind.cards[id].code+(i?'.en':'')+'.md';
const picture=(id,i)=>'media/calls/'+blind.cards[id].code+(i?'e':'')+'.jpg';
for(const id of contacts.ids){
 const {stamp,hook}=blind.cards[id];
 for(const i of [0,1]){
  const name=contacts.list[id].label[i];
  const help=i?'The button above opens ChatGPT with the full prompt. If a screenshot is compressed or the AI can’t read it, send the original card or paste the full prompt below. You can also paste it into an existing chat or a new chat that opened blank.':
   '上面的按钮会把完整开局词带到 ChatGPT。截图被压缩或 AI 读不清时，改发高清原图，或复制下方全文发送。想在旧对话里接听，或新对话没带上文字，也可以直接粘贴全文。';
  const again=i?'After you’ve talked, send the same image in the same chat. You can also say “Redial in three days”. Only the other side moves forward.':
   '聊过再把原图发回同一对话，或说「三天后重拨」。只有接听那边过了三天。';
  const otherLang='[ '+(i?'中文':'English')+' ]('+route(id,1-i).split('/').pop()+')';
  const launch='['+(i?'Answer in ChatGPT':'在 ChatGPT 接听')+'][go]';
  write(route(id,i),[
   '# '+stamp+'　/　'+name+'　·　OTHERLINE',
   '> '+hook[i],
   launch+'　·　['+(i?'Save original card':'保存高清原图')+'](../../'+picture(id,i)+'?raw=true)　·　'+otherLang+'　·　[↩](../BLIND.md'+(i?'#english':'')+')',
   help,
   fence(blind.prompt(i,id)),
   again,
   '[go]: '+blind.shortcut(i,id)
  ].join('\n\n'))
 }
}
const stops=i=>contacts.ids.map(id=>{
 const {stamp,hook}=blind.cards[id],name=contacts.list[id].label[i];
 return '| ['+stamp+' · '+name+']('+route(id,i)+') | '+hook[i]+' | ['+(i?'Card':'存图')+'](../'+picture(id,i)+'?raw=true) |'
}).join('\n');
write('BLIND.md',`# 异时来电 Classic　/　盲接

[▶ 14.4 秒来电](../media/blind.mp4?raw=true)　·　[English](#english)　·　[回通讯录](README.md)

**挑一样伸手能碰到的东西。别想太久。** 随手截一张来电，发给能看图的 AI。每张卡都印着这个分机的完整开局词。

<p align="center"><img src="../media/blind.gif" width="330" alt="四个你轮流来电，截一张发给能识图的 AI。静态图片与文字入口在下方。"></p>

截图被压缩或 AI 没认出卡片时，按分机号在下表找一找。可以改发高清原图，也可以点开分机，把完整开局词复制到对话里发送。扫卡上的二维码也能打开对应分机。

**先别删图。** 等对面有了个小打算，把同一张图发回原对话，或说「三天后重拨」。只有对面过了三天。听听你说的话改变了什么。

| 分机与完整开局词 | 对面想问的事 | 高清原图 |
| --- | --- | --- |
${stops(0)}

想听铃再选，保存[单文件版](OTHERLINE.html?raw=true)，在浏览器里打开，点「盲接」，按住听铃，松手揭晓。

分机号只用来区分来电。卡片不带任何玩家资料。发送前请裁掉平台通知等不想分享的内容。三天只在虚构故事里流逝。换对话前先说「存档」，再带上[续聊便签](README.md#把电话带走)。

## English

**Pick something within reach.** Send an English card below to an AI that reads images. Each card carries the full prompt for its extension.

If the screenshot is compressed or the AI can’t read it, send the original card or open the extension and copy the full prompt into your chat. The QR code opens the matching extension. Select **English** at the top.

Once you’ve talked, resend the same card in the same chat or say “Redial in three days”. Only their clock moves. Listen for one thing your call changed.

| Extension & full prompt | Your caller | Original image |
| --- | --- | --- |
${stops(1)}

No personal data is in the card. Crop unwanted notifications before sending a screenshot. This is a fictional text game. For a different chat, use the full prompt and a reviewed save note.
`);

const refs=[];
// The ticket uses the same full story as the default dialer and PLAY files.
const ticket=[OTHERLINE.prompt(0),OTHERLINE.prompt(1)];
for(const i of [0,1])refs.push('[ticket'+(i?'-en':'')+']: '+bridge.launch(i));
for(const [lang,suffix] of [[0,''],[1,'-en']]){
 for(const id of [...contacts.ids,'menu'])refs.push('['+id+suffix+']: '+contacts.launch(lang,id));
 refs.push('[fresh'+suffix+']: '+contacts.launch(lang,'menu',false));
}
const name=id=>'[**'+contacts.list[id].label[0]+'**]['+id+']';
// Repeating long references on every avatar exhausts GitHub's Markdown
// reference expansion budget. Inline the avatar URLs so later links render.
const card=id=>'[!['+contacts.list[id].label[0]+'](../media/contact-'+id+'.jpg)]('+contacts.launch(0,id)+')';
write('README.md',`# 异时来电　/　OTHERLINE Classic

**[▶ 前六个字 · 55 秒](../web/film.mp4)**　·　[保存双程票](../media/return-ticket.jpg?raw=true)　·　[English](#english)　·　[回到新版](../README.md)

> 「我拿到上海的 offer 了。但她不想走。我到底该不该去？」

**同一天，两个一年后的你打来电话。一个去了，一个留下了。**

| 你手里有什么 | 从这里开始 |
| --- | --- |
| 一张红色双程票 | [接听两条人生](PLAY.zh.md) |
| 一张有四位分机号的截图 | [找到这通盲接来电](BLIND.md) |
| 一张 OL2 续聊便签 | [把电话带走](#把电话带走) |
| 想重玩《月球上的纱门》和《第四格》 | [下载离线版](OTHERLINE.html?raw=true)，用浏览器打开 |

**经典版的红色双程票上印着完整的中文双线剧本。** 点开下方的票，保存原图，发给能看图的 AI。

如果图片被压缩，或 AI 没有接起电话，扫票上的二维码打开[双程票页](PLAY.zh.md)，把「完整双线剧本」整段复制到对话里发送。用 ChatGPT 也可以直接点下方「ChatGPT 文字接听」。

<p align="center"><a href="../media/return-ticket.jpg?raw=true"><img src="../media/return-ticket.jpg" width="320" alt="异时来电红色双程票，印有完整中文双线剧本。点开保存原图。"></a></p>

**[ChatGPT 文字接听][ticket]**　·　**[ChatGPT 语音接线](LIVE.zh.md)**　·　[完整文字剧本](PLAY.zh.md)

本版的语音玩法仅支持 ChatGPT，其他 AI 用文字。想听到接线员，先发[语音开局词](LIVE.zh.md#语音开局词)，再点语音说「喂，帮我接通」。打字直接和另一个自己聊。

聊过之后，**把票再发回原对话**，或说「三天后重拨」。不用真的等三天，只有接电话的那个你过了三天。

[可选 · 三天后提醒我](LIVE.zh.md#三天后提醒)　·　[下载 1080p 预告](../movie/the-first-six-words.mp4?raw=true)

<details>
<summary>复制完整双线剧本 · 也适用于链接打开后没有文字的情况</summary>

${fence(ticket[0])}

</details>

## 换一通电话

[盲接 · 截到谁，就接谁](BLIND.md)　·　[按住听铃，松手盲接](OTHERLINE.html?raw=true)（下载后用浏览器打开）

在[这段短片](../media/blind.mp4?raw=true)里随手截一张来电，发给能看图的 AI。挑件手边的东西聊聊。每张卡都印着对应分机的完整开局词。截图被压缩或 AI 没认出来，就按[分机号](BLIND.md)改发高清原图或复制完整开局词发送。

### 直接打给一年前的自己

ChatGPT [接通一年前的我][past]　·　[看番外《三天后》· 49 秒](../media/three-days.mp4)

<details>
<summary>复制完整开局词 · 一年前的我</summary>

**复制下面整段，发给最懂你的对话 AI。** 不用它打开链接。有旧对话就用旧对话，第一次聊也能玩。

\`\`\`text
${scene}
\`\`\`

</details>

**只说一半，让对方猜。** 等对方有了自己的打算，就说 **「三天后再拨给一年前的我」**。现在就能拨，只有那条线过了三天。

## 换个人接

想直接选四个时间点，复制[中文通讯录](CONTACTS.zh.md)全文，发给能持续对话、遵循角色指令的 AI。也可以用[单文件版](OTHERLINE.html?raw=true)选人后点「复制完整开局词」。双线剧情和离线故事在[这里](STORIES.md)。

下方头像是 **ChatGPT 新对话** 快捷入口，每位联系人都带完整开局词。[打开通讯录][menu]　·　[这通不用记忆][fresh]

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
<summary>分享完整开局词与无记忆玩法</summary>

想分享给朋友，可以把[一年前的我](https://github.com/riseagain1/otherline/blob/main/classic/call/past.md)这页发给对方。玩的时候，把页面全文复制到 AI 对话里发送。[CALL.md](CALL.md) 也有同一份完整开局词。

没旧记忆也没关系。接通后可以给个线索，比如「那时我还在等一封邮件，后来我把它删了。你猜为什么？」不需要提交个人档案。

</details>

## English

[Current edition](../README.md#english) · [Two futures](PLAY.en.md) · [Blind calls](BLIND.md#english) · [Contacts](CONTACTS.en.md) · [Offline stories](OTHERLINE.html?raw=true)

**[▶ The First Six Words · 55s](../web/film.mp4)** · [1080p](../movie/the-first-six-words.mp4?raw=true) · [English subtitles](../web/film.en.vtt)

You have a job offer in Shanghai. She wants to stay. Two versions of you call from the same day next year. One went. One stayed.

The [red ticket](../media/return-ticket.jpg?raw=true) carries the full Chinese script. Choose [the English script](PLAY.en.md) to play the same story in English.

If the image is compressed, copy the full script from [Classic](PLAY.en.md) and send it in your chat. To call back, resend the ticket in the same chat or say “Redial in three days”.

**[ChatGPT text][ticket-en]** · **[ChatGPT Voice](LIVE.en.md)** · [Optional reminder in three days](LIVE.en.md#optional-reminder)

This edition offers voice play only in ChatGPT. Other assistants use text. For the operator, send the [voice prompt](LIVE.en.md#voice-prompt), open Voice and say “Operator, connect me.” Text goes straight to your other self.

<details>
<summary>Copy the full story in English</summary>

${fence(ticket[1])}

</details>

**[Blind call](BLIND.md#english)** · Send an English card to an AI that reads images. Talk about something within reach. If a screenshot is compressed or hard to read, send the original card or copy the full prompt for that extension. Resend the card in the same chat to hear what happened three days later.

**Copy the [opening](CALL.en.md) or the [four contacts](CONTACTS.en.md) into a conversational AI that can follow a role over multiple turns.** Use a chat that knows you well, or share one clue as you play. No link access needed.

<details>
<summary>Copy the English opening here</summary>

\`\`\`text
${OTHERLINE.invitation(1)}
\`\`\`

</details>

Tell your past self half a story. Try **“Redial my past self three days later.”** Only their timeline advances. What did they do that you never did?

**Switching assistants?** Say “Save” first. Review the OL2 line and check that any date in square brackets is the receiver’s. Append it to the [directory](CONTACTS.en.md) and paste both into your new chat in one message. Only the note travels. “Hang up” may give you your own words to keep. “Exit” ends the call.

**ChatGPT shortcuts with the full prompt**　[Who would you call?][menu-en] · [A year ago][past-en] · [In a year][next-en] · [In ten years][decade-en] · [Other path][other-en] · [Without memory][fresh-en]

[Bonus short · Three Days Later](../media/three-days.mp4) · [English subtitles for the short](../media/three-days.en.vtt) · [Offline edition](OTHERLINE.html?raw=true)

## 隐私与虚构  /  Privacy

这是 AI 模拟，可能记错或串台。未来是虚构的，没有后台模拟或定时来电。效果取决于所用 AI 的指令遵循、上下文和实际可用记忆。网页不读取你的 AI 账户，不会把对话写回 GitHub。快捷链接只含预设文字。「这通不用记忆」只改变提示词，不改变账户设置。通讯录本身不录音、不追踪，没有玩家数据库。语音和可选提醒由 ChatGPT 按你的设置处理。浏览器只记录偏好、结局编号和主动保存的明文便签。可在「管理便签」删除。分享或粘贴前请检查内容。

The story is fictional. Results depend on the assistant, context and available memory. There is no background simulation or scheduled call. Links carry preset text only. The dialer cannot read your AI account. The memory switch changes the prompt, never account settings. The dialer has no recording, trackers or player database. ChatGPT handles Voice and optional reminders under your settings. This browser keeps preferences, ending IDs and notes you choose to save in plain text. Delete notes under Edit note. Review before sharing. Chat, clipboard and calendar services handle data separately.

[Run locally and rebuild](STORIES.md#run--make)

${refs.join('\n')}`);

write('STORIES.md',`# 双线剧情  /  Two futures · Classic

[回到跨时间通讯录](README.md)　·　[▶ 《前六个字》· 55 秒](../web/film.mp4)　·　[保存片尾双程票](../media/return-ticket.jpg?raw=true)

红色双程票上印着完整的中文双线剧本。保存原图，发给能看图的 AI。如果图片被压缩或未能开局，扫票上的二维码打开[中文剧本](PLAY.zh.md)，复制全文发送。也可以选择 [English script](PLAY.en.md)。

**ChatGPT 快捷入口 · 每个玩法都带完整剧本**

[剧情通话](${bridge.launch(0)})　·　[全虚构](${bridge.launch(0,false,true,true)})　·　[自由通话](${bridge.launch(0,true)})

[Story mode](${bridge.launch(1)}) · [Fiction only](${bridge.launch(1,false,true,true)}) · [Free call](${bridge.launch(1,true)})

说出一个选择，听两个一年后的自己接电话。聊过再把票发回原对话，或说「三天后重拨」。只有接听的那条线过了三天。

想像[番外《三天后》](../media/three-days.mp4)那样打给过去，用[跨时间通讯录](CONTACTS.zh.md)。[单文件版](OTHERLINE.html?raw=true)另有《月球上的纱门》和《第四格》两篇离线故事，共十二个结局。

## Publish the English edition

From the repository root use the matching numbered full text from the Pages checkout in \`editions/en/\`. Set the release number in \`scripts/english.cjs\` and regenerate with \`node scripts/readme.cjs\`. Run \`node tools/check-release.cjs /path/to/main\` from the Pages checkout to compare both languages and these generated entry points before publishing. Old phone presets stay under \`classic/\`.

## Run & make

From the repository root open \`web/index.html\` locally or serve the folder over HTTP to see the trailer with its optional English subtitles. The standalone build embeds the art, sounds and both stories. It omits the video.

\`\`\`sh
python3 -m http.server 8080 --directory web
\`\`\`

Use the [fictional call scenarios](../tests/calls.md) to check the dialogue by ear. Node 20+ runs the tests and rebuilds the offline file. No package install is needed for gameplay or tests.

\`\`\`sh
node scripts/standalone.cjs
node scripts/readme.cjs
node --test tests/*.cjs
\`\`\`

The optional README thumbnails are generated by \`node scripts/portraits.cjs\` with \`@napi-rs/canvas\`. The story tests walk all 576 choice sequences through 43 scenes. The offline game does not save transcripts. The [early trailer experiments](../movie/README.md) are separate from the current short.
`);

// Existing bookmarks retain their old anchors. Link to one maintained guide.
save('BLIND.md',`# 异时来电 · 盲接

[用分机号找回原图和剧本](classic/BLIND.md)　·　[Classic](classic/README.md)

## English

[Find the original card and prompt by extension](classic/BLIND.md#english)`);
save('LIVE.zh.md',`# 异时来电 · ChatGPT 语音

[经典版语音接线](classic/LIVE.zh.md)　·　[新版游戏](README.md)

## 语音开局词

[查看并复制经典版开局词](classic/LIVE.zh.md#语音开局词)

## 三天后提醒

[查看单次提醒说明](classic/LIVE.zh.md#三天后提醒)`);
save('STORIES.md',`# 异时来电 · 双线剧情

[经典双线剧本与离线故事](classic/STORIES.md)　·　[Classic](classic/README.md)　·　[Current English edition](${english.center})

## Publish the English edition

[Release instructions](classic/STORIES.md#publish-the-english-edition)

## Run & make

[Run and rebuild the original game](classic/STORIES.md#run--make)`);

// The current game has a separate homepage and separate English play guides.
english.generate(save,fence,operatorLine);
save('README.md',home(english.version));
