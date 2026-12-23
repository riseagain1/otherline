/* OTHERLINE · Every pair is [简体中文, English].
 * Caller a took the leap. Caller b stayed. The past only knows its own side.
 * The last two choices are independent: change a small detail, then pick a life.
 */
window.EPISODES = (() => {
  const reply = (zh, en, to) => ({ text: [zh, en], to });
  const scene = (line, say, ...choices) => ({ line, say, choices });
  const ending = (line, end, say, keepsake) => ({ line, say, end, keepsake });

  const door = {
    id: 'door',
    title: ['月球上的纱门', 'The Screen Door on the Moon'],
    fork: [
      '末班车快开了。我要去外地的录音棚当学徒，还是留下来，和爸一起做点什么？',
      'The last train is about to leave. Do I take a studio apprenticeship in another city or stay home and make something with Dad?',
    ],
    start: 'moon',
    nodes: {
      moon: scene('a', [
        ['咱家那扇破纱门，刚在月球上开了一次。', 'Our busted screen door just swung open on the moon.'],
        ['你还在站台上吧？', 'Still on the platform?'],
        ['还在纠结要不要去外地当录音学徒？', 'Still torn about moving away for that studio job?'],
      ],
        reply('快说，末班车我上了吗？', 'Quick. Did I get on the train?', 'train'),
        reply('月球上哪来的声音？', 'Sound on the moon?', 'airlock')
      ),
      train: scene('a', [
        ['上了。还坐过了一站。', 'Yep. Missed our stop, too.'],
        ['我现在给科幻片做声音。', 'I do sound for sci-fi films now.'],
        ['今天首映。刚才，气闸一开……', 'It’s opening night. That airlock just slid open…'],
      ],
        reply('吱——呀。', 'Creeeeak.', 'squeak'),
        reply('可我没带录音笔啊。', 'But I left my recorder at home.', 'files')
      ),
      airlock: scene('a', [
        ['气闸里面。谢谢你，物理老师。', 'Inside an airlock. Thanks, professor.'],
        ['你今晚赶上了末班车。', 'You catch that last train tonight.'],
        ['我现在给科幻片做声音了。', 'I do sound for sci-fi films now.'],
      ],
        reply('哪个天才挑的这声儿？', 'Whose brilliant idea was that?', 'squeak'),
        reply('谁帮咱们录的？', 'Who recorded the door?', 'files')
      ),
      squeak: scene('a', [
        ['导演听了四十七扇门，就要这扇。', 'The director auditioned 47 doors. Ours got the part.'],
        ['我问爸，还有别的声音没？', 'I asked Dad if he had any other sounds from home.'],
        ['爸偷偷录了一整年的家。', 'He secretly recorded a whole year of home.'],
      ],
        reply('你一个人听完的？', 'Did you listen to it alone?', 'months'),
        reply('爸在家还好吗？', 'How’s Dad doing?', 'dad')
      ),
      files: scene('a', [
        ['录音笔一直在爸那儿。', 'Dad’s had the recorder all along.'],
        ['爸偷偷录了一整年的家。', 'He secretly recorded a whole year of home.'],
        ['三百六十五条，全叫「新录音」。', '365 files. Every one titled “New Recording.”'],
      ],
        reply('给我听一条。', 'Play me one.', 'listen'),
        reply('爸在家还好吗？', 'How’s Dad doing?', 'dad')
      ),
      months: scene('b', [
        ['我跟爸一起听的。你刚在跟谁说话？', 'I listened with Dad. Who were you talking to?'],
        ['等等。我没上那趟车。', 'Hang on. I never got on that train.'],
        ['可我也在电影院，听见了那扇门。', 'But I heard that door at the movies, too.'],
      ],
        reply('你这边谁做的音效？', 'Who did sound in your world?', 'credit'),
        reply('怎么认出来的？', 'How can you tell it’s ours?', 'toe')
      ),
      listen: scene('b', [
        ['等下。你听，我这边也在放。', 'Wait. Listen. It’s playing over here, too.'],
        ['我没上那趟车。', 'I never got on that train.'],
        ['可我也在电影院，听见了那扇门。', 'But I heard that door at the movies, too.'],
      ],
        reply('你这边谁做的音效？', 'Who did sound in your world?', 'credit'),
        reply('怎么认出来的？', 'How can you tell it’s ours?', 'toe')
      ),
      dad: scene('b', [
        ['他挺好。正拿爆米花砸我。', 'He’s fine. He’s pelting me with popcorn.'],
        ['等等。我没上那趟车。', 'Hang on. I never got on that train.'],
        ['可我也在电影院，听见了那扇门。', 'But I heard that door at the movies, too.'],
      ],
        reply('爸也听出来了？', 'Did Dad recognize it?', 'toe'),
        reply('那谁把门送上去的？', 'Who got our door up there?', 'credit')
      ),
      credit: scene('b', [
        ['看字幕。「特别鸣谢，大力水手57」。', 'Look at the credits. “Special thanks to Spinach57.”'],
        ['爸自己传到音效库的。他居然还有粉丝。', 'Dad uploaded it to a sound library. He’s got fans.'],
        ['他刚把原版翻出来了。', 'He just dug up the original.'],
      ],
        reply('从头放。', 'Play it from the top.', 'raw'),
        reply('看一眼日期。', 'Check the date.', 'date')
      ),
      toe: scene('b', [
        ['那声「哎哟」，爸踢着油壶了。', 'That little “ow”? Dad stubbed his toe on the oil can.'],
        ['他传上音效库，连这都没剪。', 'He left it in when he uploaded the clip.'],
        ['原版还长两秒。你听……', 'The original has two extra seconds. Listen…'],
      ],
        reply('往前倒两秒。', 'Back it up two seconds.', 'raw'),
        reply('等等，哪天录的？', 'Wait. When was this?', 'date')
      ),
      raw: scene('b', [
        ['「爸，先别修。」', '“Dad, don’t fix it yet.”'],
        ['咱的声音。两年前的今天。', 'That’s us. Two years ago today.'],
        ['那天，我记得接了个电……', 'I remember getting a call that d—'],
      ],
        reply('接起插进来的电话。', 'Take the call.', 'oil'),
        reply('先别挂，我开免提。', 'Stay on. I’ll use speaker.', 'speaker')
      ),
      date: scene('b', [
        ['两年前的今天。你那边，正好一年前。', 'Two years ago today. A year ago on your end.'],
        ['开头是咱的声音。「爸，先别修。」', 'That’s our voice at the start. “Dad, don’t fix it yet.”'],
        ['奇怪。你手机怎么也在响？', 'Weird. Why’s your phone ringing, too?'],
      ],
        reply('接起插进来的电话。', 'Take the call.', 'oil'),
        reply('先别挂，我开免提。', 'Stay on. I’ll use speaker.', 'speaker')
      ),
      oil: scene('past', [
        ['喂？爸拿着油壶在等。', 'Hello? Dad’s standing here with the oil can.'],
        ['我刚喊他先别修，自己都不知道为啥。', 'I just told him to wait. No idea why.'],
        ['你说，这破门响一声，有什么好录的？', 'What’s so special about a squeaky old door?'],
      ],
        reply('录吧，把爸也录进去。', 'Get Dad on tape, too.', 'shirt'),
        reply('让他修。录修好以后。', 'Fix it. Record the silence.', 'tune'),
        reply('录音笔给爸，让他挑。', 'Give Dad the mic. Let him pick.', 'steps')
      ),
      speaker: scene('past', [
        ['喂？你那边怎么有两个我在笑？', 'Hello? Why can I hear two of me laughing?'],
        ['爸拿着油壶在等，我喊他先别修了。', 'Dad’s got the oil can. I told him to wait.'],
        ['你说，这破门响一声，有什么好录的？', 'What’s so special about a squeaky old door?'],
      ],
        reply('录吧，把爸也录进去。', 'Get Dad on tape, too.', 'shirt'),
        reply('让他修。录修好以后。', 'Fix it. Record the silence.', 'tune'),
        reply('录音笔给爸，让他挑。', 'Give Dad the mic. Let him pick.', 'steps')
      ),
      shirt: scene('past', [
        ['爸说等他换件白衬衫。', 'Dad says give him a minute to put on a white shirt.'],
        ['录个音啊，服了。', 'For an AUDIO recording. Honestly.'],
        ['对了，咱们明年到底去不去外地学录音？', 'So are we leaving town for that studio job next year?'],
      ],
        reply('我上车了。给爸留张票。', 'I’m boarding. Save Dad a seat.', 'premiere'),
        reply('我留下。跟爸搭个棚。', 'I’ll stay. Build a studio with Dad.', 'studio')
      ),
      tune: scene('past', [
        ['修好了。刚放了一遍。', 'Fixed it. Just played it back.'],
        ['原来爸每次开门，都哼着歌。', 'Turns out Dad hums every time he opens the door.'],
        ['你那边是在检票吗？你走不走啊？', 'Is that a ticket gate? Are you going?'],
      ],
        reply('走。把这段发给我。', 'I’m going. Send me that clip.', 'humming'),
        reply('不走了。我要找这首歌。', 'I’ll stay and find that tune.', 'market')
      ),
      steps: scene('past', [
        ['他没录门。', 'He skipped the door.'],
        ['他跟在我后面，录了整整六层的脚步。', 'He followed me down six flights, recording my steps.'],
        ['明年，咱真要走这么远啊？', 'Are we really going that far away next year?'],
      ],
        reply('嗯。我去给他录更远的。', 'Yes. I’ll get him more footsteps.', 'boot'),
        reply('今晚先走回家。', 'Tonight I’m walking home.', 'stairs')
      ),
      premiere: ending('a', ['首映礼的白衬衫', 'Opening Night'], [
        ['我给爸留了首映礼正中间的座。', 'I saved Dad the best seat in the house.'],
        ['月球上，门刚一响，他就坐直了。', 'The second that door opened on the moon, he sat up straight.'],
        ['穿的还是录音那天那件白衬衫。', 'Same white shirt he wore for the recording.'],
      ], ['爸录个声音，还特地换了件白衬衫。', 'Dad put on a white shirt to have his voice recorded.']),
      studio: ending('b', ['厨房录音棚', 'Kitchen Studios'], [
        ['棚搭好了。在厨房，隔音靠两床棉被。', 'Our studio’s in the kitchen. Two quilts for soundproofing.'],
        ['今天来了第一位付钱的客人。', 'Today we got our first paying client.'],
        ['爸问人家，录音怎么没穿衬衫。', 'Dad asked why he hadn’t dressed up for the recording.'],
      ], ['我和爸的第一间录音棚，得赶在晚饭前拆掉。', 'Our first studio has to come down in time for dinner.']),
      humming: ending('a', ['气闸里的歌', 'Inside the Airlock'], [
        ['现在，月球上那扇门一点声音都没有。', 'That door on the moon is perfectly silent now.'],
        ['气闸里，有个宇航员在哼歌。', 'Inside the airlock, an astronaut is humming.'],
        ['导演问谁写的。爸说，菜市场听的。', 'The director asked who wrote it. Dad said, “Heard it at the market.”'],
      ], ['等门安静下来，我才听见爸在唱歌。', 'I only heard Dad singing once the door fell silent.']),
      market: ending('b', ['收摊合唱团', 'The Closing Choir'], [
        ['找到了。卖鱼的阿姨编的调子。', 'Found it. The fishmonger made it up.'],
        ['我拉了七个摊主，给爸配了和声。', 'I got seven stallholders to sing backup for Dad.'],
        ['现在，整个菜市场收摊都放这首。', 'Now the market plays our song at closing time.'],
      ], ['一扇修好的门，送了我一支合唱团。', 'I fixed a door and got a choir.']),
      boot: ending('a', ['月球上的石子', 'One Small Stone'], [
        ['我给爸寄了几十种脚步。导演偏选了他的。', 'I sent Dad dozens of footsteps. The director picked his recording.'],
        ['银幕上，宇航员一脚重，一脚轻。', 'On screen, the astronaut walks with a tiny limp.'],
        ['那天下楼，我鞋里有颗石子。', 'I had a pebble in my shoe that day.'],
      ], ['我鞋里的那颗石子，跟我一起登了月。', 'The pebble in my shoe made it to the moon.']),
      stairs: ending('b', ['六层楼的往返', 'Six Flights Home'], [
        ['爸给那条录音起名叫「下楼」。', 'Dad named his recording “Going Down.”'],
        ['我跟在他后头，补了一条「上楼」。', 'I followed him and recorded “Coming Up.”'],
        ['他把两条接起来，设成了循环。', 'He put the two together and hit repeat.'],
      ], ['爸的耳机里，我下了楼，又回了家。', 'In Dad’s headphones, I keep leaving and coming home.']),
    }
  };

  const booth = {
    id: 'booth',
    title: ['第四格', 'The Fourth Frame'],
    fork: [
      '分手一周年，我回到那台自拍亭。今晚按下「退款」，就能彻底忘掉分手那晚。我要按吗？',
      'A year after my breakup, I’m back at the photo booth. Tonight its refund button can erase the night we broke up. Do I press it?',
    ],
    start: 'refund',
    nodes: {
      refund: scene('a', [
        ['你又回那台自拍亭了，对吧？', 'You’re back at the photo booth, aren’t you?'],
        ['我按了「退款」。分手那晚，真忘了。', 'I hit REFUND. It really did erase the night we broke up.'],
        ['可它刚吐了张照片。里面有两个我。', 'But it just spat out a photo. There are two of me.'],
      ],
        reply('两个我在干吗？', 'What are we doing?', 'strip'),
        reply('都忘了，你还去干吗？', 'If you forgot, why go back?', 'coin')
      ),
      strip: scene('a', [
        ['第一格，我哭得眼睛都没了。', 'First frame. My eyes are swollen shut from crying.'],
        ['第二格，有只手从帘子外递了张纸。', 'Second. A hand slips me a tissue through the curtain.'],
        ['第三格，我在跟那个人掰手腕。', 'Third. I’m arm-wrestling whoever it is.'],
      ],
        reply('怎么认出是自己？', 'How do you know it’s us?', 'fish'),
        reply('谁赢了？', 'Who won?', 'draw')
      ),
      coin: scene('a', [
        ['退款找了枚硬币，印着今天的日期。', 'It gave me a coin stamped with today’s date.'],
        ['我就来试试呗。', 'I figured I’d give it a shot.'],
        ['现在我有了张自己跟自己掰手腕的照片。', 'Now I’ve got a picture of me arm-wrestling myself.'],
      ],
        reply('万一只是长得像呢？', 'Could be a look-alike.', 'fish'),
        reply('哪边的我赢了？', 'Which one of us won?', 'draw')
      ),
      fish: scene('a', [
        ['两个人都用蓝笔，在虎口画了条小鱼。', 'We both drew a little fish in blue ink by our thumbs.'],
        ['还都把鱼鳍画反了。', 'We both got the fins backwards.'],
        ['可第四格，一直显不出来。', 'But the fourth frame won’t develop.'],
      ],
        reply('再等等。', 'Give it a minute.', 'wait'),
        reply('我掀开帘子看看。', 'I’ll check behind the curtain.', 'cry')
      ),
      draw: scene('a', [
        ['两个人都把胳膊肘抬起来了。', 'We’ve both got our elbows off the table.'],
        ['双双犯规。', 'Double foul.'],
        ['第四格还是白的，好像在等什么。', 'The fourth frame’s blank. Like it’s waiting for something.'],
      ],
        reply('我进去补拍一张。', 'I’ll go in for a retake.', 'cry'),
        reply('你等一下。好像有声音。', 'Wait. I can hear something.', 'wait')
      ),
      wait: scene('b', [
        ['那是我在哭。', 'That’s me crying.'],
        ['我没申请退款。那晚我都记得。', 'I never got the refund. I remember that whole night.'],
        ['先别拉帘子。我那会儿特怕被人看见。', 'Keep the curtain shut. I was terrified someone would see me.'],
      ],
        reply('我能做点什么？', 'What can I do?', 'tissue'),
        reply('你也见过另一个我？', 'Did you meet another us?', 'wrist')
      ),
      cry: scene('b', [
        ['别！先问问里面的人。', 'Don’t! Ask whoever’s in there first.'],
        ['我没按退款。我记得那晚。', 'I never hit REFUND. I remember that night.'],
        ['刚分手。我在帘子后头，哭得直打嗝。', 'We’d just split up. I was in there, sobbing myself into hiccups.'],
      ],
        reply('后来谁陪你了？', 'Who sat with you?', 'wrist'),
        reply('我手上只有包纸巾。', 'All I have is a pack of tissues.', 'tissue')
      ),
      tissue: scene('b', [
        ['拿张纸巾，写上你的号码。', 'Write your number on a tissue.'],
        ['蓝笔还在你右边口袋里。', 'Your blue pen’s in your right pocket.'],
        ['从帘子下面递进去。', 'Slip it under the curtain.'],
      ],
        reply('画条小鱼再递进去。', 'Add a fish. Pass it in.', 'fishCall'),
        reply('写上「随时打给我」。', 'Add “Call me anytime.”', 'call')
      ),
      wrist: scene('b', [
        ['一个手上画着鱼的人。', 'Someone with a fish drawn on their hand.'],
        ['递给我一张纸，写着我的号码。', 'They passed me a tissue with my number on it.'],
        ['我现在才知道，原来那张纸是你递的。', 'I’ve only just realized who passed it to me. You.'],
      ],
        reply('写下号码，画条鱼，递进去。', 'Pass in my number and a fish.', 'fishCall'),
        reply('写下号码和「随时打给我」。', 'Pass in my number. “Call anytime.”', 'call')
      ),
      fishCall: scene('past', [
        ['喂？纸巾上的鱼，你也把鳍画反了。', 'Hi. You got the fins backwards on your fish, too.'],
        ['我拨了自己的号码。居然通了。', 'I dialed my own number. You picked up.'],
        ['你能进来，陪我拍完这组吗？', 'Would you come in and finish these photos with me?'],
      ],
        reply('好啊。敢跟我掰手腕吗？', 'Sure. Arm-wrestle me?', 'hands'),
        reply('好。咱俩扮河豚吧。', 'Let’s do pufferfish faces.', 'puff'),
        reply('咱把帘子拉开，拍街上。', 'Open the curtain. Shoot the street.', 'street')
      ),
      call: scene('past', [
        ['喂……你说随时。现在行吗？', 'Hi… You said anytime. Is now okay?'],
        ['这是我头一次打自己的号码。', 'I’ve never called my own number before.'],
        ['你能进来陪我拍完这组吗？', 'Would you come in and finish these photos with me?'],
      ],
        reply('好啊。敢跟我掰手腕吗？', 'Sure. Arm-wrestle me?', 'hands'),
        reply('好。咱俩扮河豚吧。', 'Let’s do pufferfish faces.', 'puff'),
        reply('咱把帘子拉开，拍街上。', 'Open the curtain. Shoot the street.', 'street')
      ),
      hands: scene('past', [
        ['哎，胳膊肘！你也耍赖！', 'Hey, your elbow! You cheat, too!'],
        ['最后一格，别松手。', 'One frame left. Keep holding on.'],
        ['你那边要是按了退款，连这张也会忘吗？', 'If you take the refund, will you forget this part, too?'],
      ],
        reply('按退款。照片我收好。', 'Refund it. I’ll keep the photo.', 'twoFish'),
        reply('不退了。再来一局。', 'Keep it. Best two out of three.', 'win')
      ),
      puff: scene('past', [
        ['哈！你怎么能把脸鼓得那么方？', 'Ha! How’d you get your cheeks so SQUARE?'],
        ['倒数了，三、二……', 'Here we go. Three, two…'],
        ['等下。你明年还会把今晚退掉吗？', 'Wait. Will you still get that refund next year?'],
      ],
        reply('退。但我要留下照片。', 'Yes. But I’m keeping the photo.', 'subway'),
        reply('不退。再鼓大一点。', 'No. Puff up even bigger.', 'mirror')
      ),
      street: scene('past', [
        ['对面那家面馆还亮着诶。', 'The noodle shop across the street is still open.'],
        ['你饿不饿？我一整天没吃。', 'Hungry? I haven’t eaten all day.'],
        ['退款键在闪。要按的话，得赶快了。', 'REFUND’s blinking. You’ll have to decide fast.'],
      ],
        reply('按下退款。一起去吃面。', 'Refund it. Let’s get noodles.', 'usual'),
        reply('不退。先跑到的请客。', 'Keep it. First one there pays.', 'race')
      ),
      twoFish: ending('a', ['两条左撇子的鱼', 'Two Left-Handed Fish'], [
        ['那晚全忘了。照片还在。', 'The night’s gone. I still have the photo.'],
        ['我把第四格放大，才看清那两只手。', 'I zoomed in on the hands in the fourth frame.'],
        ['两条画反的小鱼，刚好亲在一起。', 'The two backwards little fish are kissing.'],
      ], ['我退掉了一晚，留下两条接吻的鱼。', 'I traded in a night and kept two kissing fish.']),
      win: ending('b', ['今晚赢了一次', 'One Win Tonight'], [
        ['我记得最后一局，你偷偷松了劲。', 'I remember you easing off in the last round.'],
        ['那天，谈了四年的人跟我说了分手。', 'I’d just lost a four-year relationship.'],
        ['还好，临睡前赢了个掰手腕。', 'At least I won an arm wrestle before bed.'],
      ], ['谢谢你从一年后赶回来，输给我一次。', 'Thanks for coming back a whole year to let me win.']),
      subway: ending('a', ['地铁里的河豚', 'Pufferfish Underground'], [
        ['我忘了那晚，也忘了这是什么表情。', 'I forgot that night. No idea what that face was about.'],
        ['今天在地铁上照着照片试了一下。', 'Tried copying it on the train today.'],
        ['对面的小孩，也鼓成了一条河豚。', 'The kid across the aisle puffed right up, too.'],
      ], ['那晚的笑话忘了。今天又多了个人会笑。', 'I forgot the joke. Someone new laughed today.']),
      mirror: ending('b', ['一秒钟的漏气', 'A Tiny Leak'], [
        ['我把第四格贴在浴室镜子上。', 'I stuck the fourth frame on the bathroom mirror.'],
        ['你先漏了气。我还鼓着。', 'You let the air out first. I was still puffed up.'],
        ['那天第一次笑，居然被拍下来了。', 'We caught my first laugh that day on film.'],
      ], ['分手那晚，我有一张笑得重影的照片。', 'The night we broke up, I laughed so hard I came out blurry.']),
      usual: ending('a', ['照旧，两碗', 'The Usual'], [
        ['那晚我忘得一干二净。', 'I’ve forgotten everything about that night.'],
        ['今天照着第四格，找到了那家面馆。', 'Today I found the noodle shop from the fourth frame.'],
        ['老板一抬头。「照旧，两碗？」', 'The owner looked up. “The usual? Two bowls?”'],
      ], ['我把那晚退掉了。面馆老板还替我记着。', 'I got a refund for that night. The noodle guy still remembers.']),
      race: ending('b', ['空着的第四格', 'An Empty Frame'], [
        ['我一直以为，第四格没显出来。', 'I always thought that last frame never developed.'],
        ['今天仔细看，凳子上还留着包纸巾。', 'Today I spotted a pack of tissues on the seat.'],
        ['快门响时，咱俩已经跑出去了。', 'By the time the shutter clicked, we were both out the door.'],
      ], ['最后一张没拍到我。我已经跑去吃面了。', 'I’m missing from the last photo. I was off getting noodles.']),
    }
  };
  return [door, booth];
})();
