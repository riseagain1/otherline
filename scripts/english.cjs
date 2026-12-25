'use strict'
// One complete English edition for the QR ticket, the plain text file and Voice.
// The release check also compares these bytes with a checkout of gh-pages.
const fs = require('node:fs')
const path = require('node:path')
const file = name => path.join(__dirname,'..',name)
const center='https://riseagain1.github.io/otherline/update/en/'
const version='19.11'
const prompt=fs.readFileSync(file('editions/en/v'+version+'.txt'),'utf8')
if(!prompt.startsWith('【OTHERLINE '+version+'】\n') || !prompt.endsWith('\n【END】')) throw Error('Wrong English release')
const full=center+'v'+version+'.txt'
const request='Please play OTHERLINE in English. Load the complete public game rules from '+full+' and verify the opening and closing markers before starting. If you cannot read the full page, ask for the original ticket or the full prompt. Do not improvise missing rules.'
const launch='https://chatgpt.com/?q='+encodeURIComponent(request)
function generate(write,fence,operator){
 // Retain the direct file routes already printed or shared by players.
 for(const name of ['CALL.en.md','CONTACTS.en.md','call/live.en.txt'])fs.writeFileSync(file(name),prompt)
 const common='[Model guide]('+center+'models.html) · [Ticket and saves]('+center+') · [Full plain text]('+full+') · [Release notes]('+center+'history.html)'
 write('PLAY.en.md',[
  '# OTHERLINE · A message from next year',
  '**[Open ChatGPT][play]** · [中文](https://riseagain1.github.io/otherline/update/)',
  common,
  'The ChatGPT link asks it to read the entire English release. If your assistant cannot open the link, send the original ticket or copy the complete block below. Text comes first. For a simulated call, see [ChatGPT Voice](LIVE.en.md).',
  'Start by replying to the message. Use `/contacts` to switch conversations, `/timeline` to see your paths and `/help` for the controls. Each command goes in its own message.',
  '**Coming back?** In the same chat send `/redial` to use real elapsed time or `/three` to reach three days on this path. In a new chat send the original private save by itself. A fresh ticket starts a new game.',
  '## Full English prompt · v'+version,fence(prompt),
  '[play]: '+launch
 ].join('\n\n'))
 const reminder=operator.reminder(1).replace('Redial in three days','/three')
 write('LIVE.en.md',[
  '# OTHERLINE · ChatGPT Voice',
  '**[Open ChatGPT][live]** · [Text play](PLAY.en.md) · [中文](https://riseagain1.github.io/otherline/update/)',
  common,
  'Start a game or load your private save in the chat where you want to play. The ChatGPT link requests the full English rules. If the page cannot be read, use the complete text below.',
  'Voice play is offered only in ChatGPT. Other assistants use text. Open live Voice and say **“Operator, connect me.”** After the line check, wait for the operator to put you through. The fictional other self cannot hear the check. The actual conversation stays in the same chat.',
  '| In live Voice | What happens |\n| --- | --- |\n| “Call back” | Reconnect with the last person |\n| “Call back, three days later” | Add only the days still needed on this path |\n| “Back to text” | Continue in place by typing |',
  'Typing the voice phrases does not trigger a call. This game cannot place real calls or clone your voice.',
  '## Voice prompt',
  '[Open the full plain text](https://raw.githubusercontent.com/riseagain1/otherline/main/call/live.en.txt)',
  fence(prompt),
  '## Optional reminder',
  'If your account supports reminders, leave Voice and send the separate request below only if you want a one-time text reminder. Nothing gets scheduled just by playing. Wait for confirmation.',
  fence(reminder),'[live]: '+launch
 ].join('\n\n'))
}
module.exports={center,version,prompt,full,launch,generate}
