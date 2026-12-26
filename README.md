<p align="center">
  <a href="https://riseagain1.github.io/otherline/"><img src="media/otherline-hero.webp" width="100%" alt="月光下，一座红色电话亭在海港边亮着灯 · OTHERLINE"></a>
</p>

<h1 align="center">异时来电　/　OTHERLINE</h1>
<p align="center"><strong>明年的你，发来了一条消息。</strong></p>
<p align="center">
  <a href="https://riseagain1.github.io/otherline/#play"><b>领取主票原图 ↗</b></a>　·　
  <a href="https://riseagain1.github.io/otherline/update/#receive">拆开朋友的来信</a>　·　
  <a href="https://riseagain1.github.io/otherline/update/#calls">来电与断开</a>　·　
  <a href="https://riseagain1.github.io/otherline/update/">存档与更新</a>　·　
  <a href="#english">English</a>
</p>

> **明年的我**  
> 在吗？  
> 我刚给自己发了条消息，怎么显示一年前就送达了？

《异时来电》是一款在 AI 对话里玩的互动小说。你只扮演今天的自己。聊起一个犹豫了很久的决定，去问问做了不同选择的两个你，后来过得怎么样。

## 第一次玩，接通第一条时间线

1. **[领取中文主票 · v20.0](https://riseagain1.github.io/otherline/#play)**，保存 PNG 原图。
2. 新开一个 AI 对话，只发送这张原图。无需配文。若读不出四个码，请用未压缩的原文件重试。
3. 看到「明年的我」后，像平时聊天一样回一句。想从虚构情境开始，发 `/虚构`。

[选哪个模型？](https://riseagain1.github.io/otherline/update/models.html) · [制作分享卡](https://riseagain1.github.io/otherline/update/#share) · [版本记录](https://riseagain1.github.io/otherline/update/history.html)

## 如果那天，你做了另一个决定

> **我**　那份外地的工作，后来我接了吗？  
> **明年的我**　接了。今天搬家，在大衣口袋里翻到了她家的钥匙。  
> **另一个我**　没去。你还记得那把总卡住的钥匙吗？昨天我们换了把锁。

一个你想找个借口回去，另一个你正忙着配钥匙。两人各有打算，也可以不同意你的建议。你只告诉其中一人的事，另一人不会自动知道。想让消息跨过时间线，试试 `/传话 2 留着钥匙`。下面的指令每次单独发一条。

| 想做什么 | 发给 AI |
| --- | --- |
| 找到做了另一种选择的自己 | `/分岔 如果我当时留下了呢？`，收到邀请后发 `/接入` |
| 看看有几个我，换个人聊 | `/联系人`，再发 `/切换 2` |
| 看分岔从哪一刻开始 | `/时间线` |
| 看看三天后发生了什么 | `/三天后重拨` |
| 在原对话续聊 | 直接回消息或发 `/重拨` |
| 已暂停在游戏大厅 | 发 `/继续游戏` 或 `/001` 回到原处 |
| 换个对话继续玩 | 在原对话发 `/存档`，把私人存档 PNG 原图单独发到新对话 |

## 挂断后，还允许他们找到你吗？

**默认只在游戏里留言。** 第一次 `/挂断` 会问你是否允许来电。忽略提示不会新增通知。挂断保留已有约定，随时发 `/来电` 查状态。

| 你的选择 | 单独发送 | 挂断以后 |
| --- | --- | --- |
| 保持连接 | `/保持连接` 或 `/允许一次` | 有值得告诉你的新进展时，未来七天内最多通知一次。到期不续订，没接不催 |
| 约个时间 | `/约好` | 确认刚谈妥的事、日期、时间和时区，只约这一次 |
| 仅局内 | `/仅局内` | 保留游戏内留言，请求取消本局定时通知 |
| 切断连接 | `/切断连接` 或 `/切断连接 2` | 让本局所有人或仅 2 号停止主动联系，请求取消对应任务。保留进度和未读 |
| 暂停游戏 | `/退出` | 停止本局主动联系，请求取消本局任务 |
| 重新连接 | `/重新连接` 或 `/重新连接 2` | 仅恢复局内联系。现实通知需要重新允许 |

**收到来电**　通知只提示你回来。原局只有一通有效来电时，直接回复就能接着聊。也可以发 `/接听`。若通知打开了新对话，回原局接听，或先发最近的私人存档图。读档不会自动新建任务。

**确认是否已停止**　也可以直接说“以后别联系我了”。只有平台确认后才算已取消。如果没有确认，请到 ChatGPT 的 [Scheduled](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt) 查看并暂停或删除对应任务。

现实通知需要 ChatGPT 文字对话支持定时任务，每局同时最多一个任务。任务创建以平台回执为准，送达可能延迟。没有任务功能也能在游戏里收到留言。[了解免打扰和来电设置](https://riseagain1.github.io/otherline/update/#calls)

## 存档和分享

**读档不用先开机，也不用先发主票。** 长局存档把空间留给进度，AI 按存档版本读取公开游戏规则。只有读取失败时，才在刚发存档图的新对话里补发同版《异时来电》主票原图。

若一张图仍装不下或 AI 无法制图，`/存档` 会改用 JSON 备份，也可主动发 `/导出`。把**完整 JSON 和同版游戏主票原图放在同一条消息里**发到新对话。手里只有 TXT？到[存档页](https://riseagain1.github.io/otherline/update/#pick)在本机核验是否含有完整私档。

**想把故事寄给朋友？** 发 `/分享全部 @小满`，把小满换成你的网名，也可以选 `/匿名`。预览后发 `/确认制作`。朋友把分享卡原图发给 AI，没自动打开就补一句「拆信」。用 `/1` 读原文，`/4` 看短片，`/5` 开始自己的故事。短片需要当前 AI 能制作并验播 MP4。

**私人存档未加密，别当作分享卡转发。** 游戏中的未来是虚构的。想只用本次对话，发 `/只用本局`。语音接线限 ChatGPT 实时语音，进入语音后说「帮我接通」。

## English

**[Play OTHERLINE in English · v20.0](https://riseagain1.github.io/otherline/#play-en)** · [Open a letter](https://riseagain1.github.io/otherline/update/en/#receive) · [Saves and updates](https://riseagain1.github.io/otherline/update/en/) · [Model guide](https://riseagain1.github.io/otherline/update/en/models.html)

> **Me next year**  
> Hey, you there?  
> I just sent myself a text. Why does it say it got delivered a year ago?

Play as yourself, today. Ask a future you about a decision you are facing. Meet the one who chose differently. Pass a message between the two and call back three days later to find out what changed.

Each of you has plans of your own. One might ask whether to return the key. The other might have already changed the lock. Neither can hear what you tell the other in private.

Save the **[English ticket](https://riseagain1.github.io/otherline/#play-en)** as a PNG. Send the original image by itself in a new AI chat. Reply to “Me next year” by typing or switch to [ChatGPT Voice](LIVE.en.md). Try `/contacts`, `/fork`, `/timeline` or `/three`.

### Can they reach you after you hang up?

**Calls stay in the game by default.** The first `/hangup` offers a choice. Skipping it adds no notifications. Hanging up keeps any existing arrangements. Check with `/calls`.

- `/connect` or `/once` allows up to one surprise notification over the next seven days, only if someone has a reason to call. No automatic renewal or repeat nudges. For a specific one-time appointment, agree on the date, time and time zone, then send `/book`.
- `/local` keeps in-game messages and requests cancellation of this game’s notifications. `/exit` pauses the game and requests cancellation too.
- `/disconnect` stops incoming messages from everyone in this game and requests cancellation of their tasks. `/disconnect 2` applies only to contact 2. Progress and unread messages stay intact. `/reconnect` or `/reconnect 2` restores in-game contact only.

ChatGPT text chats with task support can schedule one notification at a time per game. Wait for confirmation. If there’s one incoming call in the original game, reply directly or send `/answer`. If cancellation is unconfirmed, check [Scheduled](https://help.openai.com/en/articles/10291617-scheduled-tasks-in-chatgpt) and pause or delete the matching task. [Full call guide](https://riseagain1.github.io/otherline/update/en/#calls)

### Saves and sharing

**Coming back?** Keep chatting or send `/redial`. If paused in the arcade, use `/return` or `/001`. To switch chats, send `/save` in the original chat, then send the private save PNG by itself in a new one. Skip the lobby and ticket.

For long games, the AI fetches the public rules for the saved version. Send the matching ticket PNG in the same chat only if that fails. If the save still won’t fit or the AI can’t make a PNG, `/save` falls back to JSON. You can also request it with `/export`. Send the **complete JSON and matching game ticket PNG in one message** in a new chat. The [save tool](https://riseagain1.github.io/otherline/update/en/#pick) can check a TXT file for a complete save on your device.

Saves are unencrypted. To share your story with a friend, preview it with `/shareall @June`, then use `/confirm` and send the public card. [More controls](PLAY.en.md). The future in the story is fictional.

---

**[Classic](classic/README.md)**　旧双程票、盲接、旧通讯录、离线故事与原版预告片 · [Classic in English](classic/README.md#english)

[MUYAN LABS](https://riseagain1.github.io/otherline/)　·　[001 in Muyan Arcade ↗](https://riseagain1.github.io/MUYAN-ARCADE/)
