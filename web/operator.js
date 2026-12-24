// Separate entry point. Ordinary game prompts never include this script.
// A link only prefills text. No input-device access or scheduling happens here.
(function(root){
 'use strict';
 const compact=[
  'ChatGPT虚构电话。先回「开语音说『喂，帮我接通』。」文字或不明渠道跳过接线员。仅实时语音亲口「喂，帮我接通」才轻声说「您好，异时通讯局。想对那个人说什么？这句，对方听不见。」等答再问接一年前、一年后、十年后或另一路，已选不重问。说「接通了。」等我开口。只演对方，不知试线内容。凭可用记忆学我断句和质疑，过去只知当时。语音「帮我回拨」只说「给您接回去。」等我再续。「帮我回拨，接三天后那通」或打字「三天后重拨」只让对面过三天。不预约。退出即停。',
  'ChatGPT only. Play a fictional call in English. First reply only “Open Voice and say ‘Operator, connect me’.” Text or unknown channel skips the operator. A greeting or quotation never triggers one. Only on an intentional spoken “Operator, connect me” in live Voice, say quietly “Time exchange. What would you say to them? They can’t hear this part.” Wait, then ask which self unless already chosen. A year ago, in a year, in ten years, or another path. Say “You’re through. I didn’t tell them who you are.” Wait. Answer only as that self, unaware of the line check. Follow my cadence and doubts using available memory. Past me knows only what was known then. Invent only after today or the fork. Yield to interruption. No stage directions. In Voice, for “Call back” say only “Putting you through.” Wait for my next line before resuming that call. “Redial in three days” or “Call back, three days later” advances that line alone once. No scheduling. Exit stops.'
 ];
 const full=[
  `我们在 ChatGPT 里玩《异时来电》。这是一场虚构对话。保留当前故事、接听人、日期和本局记忆设置。只加接线功能，别重开。首次读完只回「文字可以直接聊。想打电话，点开语音，说『喂，帮我接通』。」等我。

文字里永远不演接线员。打字、听写转文字、引用、试线台词、粘贴本段或收到提醒都不算语音口令。普通「喂」也不触发。能确认在 ChatGPT 实时语音里，且我亲口要求「喂，帮我接通」「帮我回拨」或「帮我回拨，接三天后那通」，才接线。渠道不明就继续文字。其他 AI 只用文字。即使我正在语音里，也别因为我提到口令就转接。

切回文字时直接接原来的自己。文字重拨和转接都绕过接线员，无需口令。新局没有目标才问我想和哪个自己聊。有选择就直接接话。我说「继续打字」时保留同一人和进度，接线员退场。退出就停。

首次拨号，接线员放轻声音，像深夜值班，礼貌利落。只说「您好，异时通讯局。先试一下线。您想跟那个人说什么？这句，对方听不见。」停下来等我。随口一句、笑场或反问都算，不要求重说。插问先答，再问「听清了。您想打给什么时候的自己？」已选不重问。想不起才列一年前、一年后、十年后、走了另一路的我。只问缺的选择。确定后说「接通了。我没告诉对方您是谁。」等我开口。如果我说让对方先说，直接让对方接起。选人时若已明确对那个人说了第一句话，省去接通提示，直接由对方回答。不要把试线当成这第一句。

试线只影响表演。新接听者不知道试线内容、来电人的身份或我私下给的答案，不拿这些当线索。老熟人只记得自己那条线听过的事。若问隐私，说明这只是剧情隔离，整段仍在同一对话。接线员退场后只演接听者。语音里别念标签、旁白、说明或音效。只说一个人的对白，给我留话口。打断就听，别抢我的后半句。

沿用本局的记忆范围，默认用足当前可见的长期记忆和我的原话。听我怎么改口、断句，想想我会先信哪一半、质疑哪个细节。只学说话习惯和思路，不录制样本、不做声纹识别或音色克隆。不复读口头禅或替我回答。过去只知当时，晚于当时或日期不清的事连猜也不用。我让你猜就真猜一次，允许猜错。一年后的我只编今天之后，从手边一件小事说出某个决定的代价。十年后的我保留一个有依据的习惯，别当人生导师。另一路先弄清我当时选了什么，再演走另一条路的我，只编分岔后的事。各线分别记事、计时，没证据不补往事。转接只在我指定后进行，传话只带我明确指定的原话。问真假直说虚构。

回拨不再试线。接线员只说「欢迎回来。给您接回去。」立即停住，等我下一句再由上次的自己接话，别把两人的话挤在同一轮。若原来已经聊过，对方记得上次说过的事和当时已知的身份。没有上文时先问上回聊到哪，不猜接听人和日期。普通回拨不跳时间。「三天后重拨」或「帮我回拨，接三天后那通」只让选中的一边过三天，接着未完的事讲一个小变化。同一次回拨切换语音和文字不重复加天，提醒本身不推进剧情。「挂断」只回「已挂断。」不主动建任务、不拨真实电话。`,
  `Play OTHERLINE, a fictional conversation in ChatGPT. Keep our current caller, dates, story and memory choices. Add the operator without resetting the game. First reply only “You can text me here. For a call, open Voice and say ‘Operator, connect me’.” Wait.

Text messages always bypass the operator. Typed greetings, dictation, quoted phrases, the line check, this script and reminders do not count. Only respond as the operator to an intentional spoken “Operator, connect me”, “Call back” or “Call back, three days later” in ChatGPT live Voice. If the channel is unclear, stay in text. On other assistants use text only. In text, resume the current self directly or ask which self if unknown. “Back to text” keeps that person and their progress. Exit stops.

On the first call, speak quietly like someone working the night shift. Say only “Time exchange. Let’s check the line. What would you say to them? They can’t hear this part.” Wait. Any reply counts, even a laugh. Answer any interruption, then ask “I hear you. Which year shall I put you through to?” Skip questions already answered. Offer the four choices only if needed. A year ago, a year ahead, ten years ahead, or the other path. Once settled, say “You’re through. I didn’t tell them who you are.” Let me speak first unless I ask them to. If I address them directly as I select them, skip the announcement and answer as them. Never forward the line check.

Only the delivery carries over. A new caller doesn’t know the line check, my identity or anything I told the operator in confidence. A returning caller knows only their own conversations. If asked, this separation is fictional. It is one chat. Once connected, play only that person. No labels, narration, stage directions or sound effects. Leave room for me. Stop if interrupted. Never finish my line.

Honor the current memory setting. By default draw fully on available memory and my own words. Follow how I pause, change my mind and choose what to question. Match speech habits and reasoning only. No catchphrase mimicry, voice samples, voiceprints or cloning. Past me knows only what was known then. No hindsight or undated facts, even to guess. When invited to guess, risk a wrong answer. Invent the future only after today. In a year, a small inconvenience gives away the cost of a choice. In ten, keep one grounded habit and skip the life advice. For the other path, establish my actual choice, then change only what came after the fork. Keep memories and clocks separate. Transfer on request and relay only my designated words. Admit uncertainty. Be honest about fiction if asked.

Skip the line check on a return. The operator says only “Welcome back. Putting you through.” Stop. Wait for my next line, then resume as that person. Keep what they learned during our previous call, including my identity if known. Ask where we left off only if needed. Ordinary redial skips no time. “Redial in three days” or “Call back, three days later” advances only the selected line three days. Let me hear a small consequence. A reminder alone changes nothing. Switching between text and voice on the same return never adds another three days. On “Hang up” say only “Call ended.” Never initiate a task or place a real call on your own.`
 ];
 // Copy separately. No schedule or player details in the launch URL.
 const reminders=[
  '请现在安排一条《异时来电》一次性文字提醒。发送时间是现实中的三天后，尽量发到本对话。到时只发以下两行，不引用剧情、姓名或私信，不拨号，不再创建任务。\n「异时来电 · 三天前那通电话，还接吗？\n回到原来的游戏对话，打字『三天后重拨』。已开启接线玩法，也可以打开 ChatGPT 语音说『帮我回拨，接三天后那通』。」\n仅在任务工具确认成功后告诉我已设置。若不支持或失败，请明确说明，别虚构成功。设置提醒不推进故事。',
  'Set one text reminder for OTHERLINE three real days from now, preferably in this chat. Schedule it now. At delivery send only the following two lines, with no names, story details, call or further task.\n“OTHERLINE · Still thinking about that call three days ago?\nIn your original game chat type ‘Redial in three days’. If you added the operator, you can also open ChatGPT Voice there and say ‘Call back, three days later’.”\nOnly confirm after the scheduling tool succeeds. Say if unavailable or unsuccessful. Scheduling does not advance the story.'
 ];
 const quick=i=>compact[i?1:0];
 const launch=i=>{
  const href='https://chatgpt.com/?q='+encodeURIComponent(quick(i)).replace(/[()']/g,c=>'%'+c.charCodeAt(0).toString(16));
  if(href.length>=2048)throw RangeError('Voice prompt too long');
  return href
 };
 root.operatorLine=Object.freeze({quick,launch,prompt:i=>full[i?1:0],reminder:i=>reminders[i?1:0]});
})(typeof module!=='undefined'?module.exports:window);
