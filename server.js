const { Client, GatewayIntentBits } = require('discord.js');
const mineflayer = require('mineflayer');

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const bots = new Map();
const afkIntervals = new Map();
const MAX_BOTS = 2;

client.once('ready', () => {
  console.log(`✅ تم تشغيل بوت ديسكورد بنجاح باسم: ${client.user.tag}`);
});

client.on('messageCreate', (message) => {
  if (message.author.bot || !message.content.startsWith('!')) return;

  const args = message.content.slice(1).trim().split(/\s+/);
  const command = args.shift().toLowerCase();

  // أمر المساعدة
  if (command === 'help') {
    return message.reply(
      "**قائمة الأوامر:**\n" +
      "`!join <الاسم> <الآيبي> <البورت> <الإصدار>` : إدخال بوت\n" +
      "`!leave <الاسم>` : إخراج بوت\n" +
      "`!say <الاسم> <الرسالة>` : إرسال رسالة في شات السيرفر\n" +
      "`!afk <الاسم>` : تشغيل/إيقاف القفز لمنع الطرد\n" +
      "`!status` : معرفة البوتات المتصلة حالياً"
    );
  }

  // أمر عرض الحالة
  if (command === 'status') {
    if (bots.size === 0) return message.reply("لا يوجد أي بوت متصل حالياً.");
    const list = Array.from(bots.keys()).map(name => `🟢 **${name}**`).join('\n');
    return message.reply(`**البوتات المتصلة (${bots.size}/${MAX_BOTS}):**\n${list}`);
  }

  // أمر إدخال بوت
  if (command === 'join') {
    const [username, host, portStr, version] = args;
    if (!username || !host) {
      return message.reply("❌ الصيغة الصحيحة: `!join Bot1 play.server.com 25565 1.21.4`");
    }
    if (bots.has(username)) {
      return message.reply(`⚠️ البوت **${username}** متصل بالفعل!`);
    }
    if (bots.size >= MAX_BOTS) {
      return message.reply(`❌ وصلتِ للحد الأقصى (${MAX_BOTS} بوتات). أخرجي بوتاً أولاً بأمر \`!leave\`.`);
    }

    const port = parseInt(portStr) || 25565;
    message.reply(`⏳ جاري محاولة إدخال **${username}** إلى \`${host}:${port}\`...`);

    const bot = mineflayer.createBot({
      host: host,
      port: port,
      username: username,
      version: version || false,
      auth: 'offline'
    });

    bots.set(username, bot);

    bot.once('spawn', () => {
      message.channel.send(`✅ دخل البوت **${username}** إلى السيرفر بنجاح!`);
    });

    bot.on('kicked', (reason) => {
      message.channel.send(`⚠️ تم طرد **${username}** من السيرفر. السبب: \`${reason}\``);
      cleanupBot(username);
    });

    bot.on('error', (err) => {
      message.channel.send(`❌ خطأ في اتصال **${username}**: \`${err.message}\``);
      cleanupBot(username);
    });

    bot.on('end', () => {
      if (bots.has(username)) {
        message.channel.send(`🔴 خرج البوت **${username}** من السيرفر.`);
        cleanupBot(username);
      }
    });
  }

  // أمر إخراج بوت
  if (command === 'leave') {
    const username = args[0];
    if (!username || !bots.has(username)) {
      return message.reply("❌ لم أجد بوتاً متصلاً بهذا الاسم.");
    }
    const bot = bots.get(username);
    cleanupBot(username);
    bot.quit();
    message.reply(`👋 تم إخراج البوت **${username}** بنجاح.`);
  }

  // أمر الكلام في الشات
  if (command === 'say') {
    const username = args.shift();
    const text = args.join(' ');
    if (!username || !text || !bots.has(username)) {
      return message.reply("❌ الصيغة: `!say Bot1 مرحبا` (تأكدي أن البوت متصل).");
    }
    bots.get(username).chat(text);
    message.reply(`💬 أرسل **${username}**: \`${text}\``);
  }

  // أمر منع الطرد AFK
  if (command === 'afk') {
    const username = args[0];
    if (!username || !bots.has(username)) {
      return message.reply("❌ لم أجد بوتاً متصلاً بهذا الاسم.");
    }
    if (afkIntervals.has(username)) {
      clearInterval(afkIntervals.get(username));
      afkIntervals.delete(username);
      return message.reply(`⏸️ تم إيقاف وضع AFK للبوت **${username}**.`);
    } else {
      const interval = setInterval(() => {
        const b = bots.get(username);
        if (b) {
          b.setControlState('jump', true);
          setTimeout(() => b.setControlState('jump', false), 500);
        }
      }, 15000);
      afkIntervals.set(username, interval);
      return message.reply(`🏃 تم تفعيل وضع AFK (القفز كل 15 ثانية) للبوت **${username}**.`);
    }
  }
});

function cleanupBot(username) {
  if (afkIntervals.has(username)) {
    clearInterval(afkIntervals.get(username));
    afkIntervals.delete(username);
  }
  bots.delete(username);
}

client.login('MTU3OTE4MjYxMDY2NjQ4Nzk3MQ.Gzegsu.7QB21ZSseCVZ1Ltzwa_yPUzP-fwY37bEnZc-YY');
