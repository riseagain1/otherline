'use strict'
// Keep the three historical machine-readable addresses working. Only the
// illustrated ticket is offered on the current player-facing guides.
const fs = require('node:fs')
const path = require('node:path')
const file = name => path.join(__dirname,'..',name)
const home='https://riseagain1.github.io/otherline/'
const center=home+'update/en/'
const ticket=home+'#play-en'
const version='19.12'
const prompt=fs.readFileSync(file('editions/en/v'+version+'.txt'),'utf8')
if(!prompt.startsWith('【OTHERLINE '+version+'】\n') || !prompt.endsWith('\n【END】')) throw Error('Wrong English release')

function generate(write){
 for(const name of ['CALL.en.md','CONTACTS.en.md','call/live.en.txt'])fs.writeFileSync(file(name),prompt)
 const start='**[Get the English ticket · v'+version+']('+ticket+')** · [中文主票]('+home+'#play)'
 const links='[Model guide]('+center+'models.html) · [Saves and updates]('+center+') · [Release notes]('+center+'history.html)'
 write('PLAY.en.md',[
  '# OTHERLINE · A message from next year',
  start,
  '> **Me next year**  \n> Hey, you there?  \n> I just sent myself a text. Why does it say it got delivered a year ago?',
  'Save the original PNG and send it by itself in a new AI chat. If the four codes won’t scan, try the original file without cropping or compression. When “Me next year” appears, answer in your own words or switch to [ChatGPT Voice](LIVE.en.md).',
  '## Two paths, one conversation',
  'Ask about a choice you almost made. Send each command as its own message.',
  '| To do this | Send |\n| --- | --- |\n| Meet the you who stayed | `/fork What if I had stayed?` then `/accept` when invited |\n| Switch between two lives | `/contacts` then `/switch 2` |\n| See where the paths split | `/timeline` |\n| Pick up where you left off | `/redial` |\n| Hear what changed after three days | `/three` |\n| See more controls | `/help` |',
  '**Continuing elsewhere?** Use `/save` and send the private save image by itself in a new chat. If it won’t fit, use `/export` and send the private JSON together with the original ticket from the same version. Keep both kinds of save private. They are unencrypted.',
  '**[Received a letter?]('+center+'#receive)** Send the original story card by itself. If needed, follow up with “Open letter”. Use `/1` to read it, `/4` to watch a short film if available, or `/5` to begin your own story.',
  links
 ].join('\n\n'))
 write('LIVE.en.md',[
  '# OTHERLINE · ChatGPT Voice',
  start+' · [Play by text](PLAY.en.md)',
  'Send the original ticket PNG by itself in a new ChatGPT chat. To continue a game, open the existing chat or send your private save image instead.',
  'When the first message arrives, open live Voice and say **“Operator, connect me.”** After the line check, wait for the operator to put you through. The other self in the story cannot hear the check. The whole exchange stays in the same chat.',
  '| In live Voice | What happens |\n| --- | --- |\n| “Call back” | Reconnect with the last person |\n| “Call back, three days later” | Advance this path to the third day since your last exchange |\n| “Back to text” | Continue in place by typing |',
  'Typing these phrases does not trigger a call. Use text with other assistants. The game cannot place real calls or clone your voice.',
  '## Optional reminder',
  'A story jump with `/three` schedules nothing. If reminders are available and you want one, leave Voice and ask ChatGPT separately for a one-time reminder to return to this chat in three days. Wait for confirmation.',
  links
 ].join('\n\n'))
}
module.exports={center,version,prompt,ticket,generate}
