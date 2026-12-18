(() => {
  'use strict';

  const authApi = window.ZeroixAuth;
  const workerBase = (authApi && typeof authApi.getWorkerUrl === 'function' ? authApi.getWorkerUrl() : '') ||
    'https://websitetopup.benak211.workers.dev';

  const envBlock = document.getElementById('docs-env-block');
  const copyEnvBtn = document.getElementById('docs-copy-env-btn');
  const pkgBlock = document.getElementById('docs-pkg-block');
  const copyPkgBtn = document.getElementById('docs-copy-pkg-btn');
  const baseUrlInput = document.getElementById('docs-base-url-input');
  const copyBaseBtn = document.getElementById('docs-copy-base-btn');
  const resCreateBlock = document.getElementById('docs-res-create');

  const codeWa = document.getElementById('docs-code-wa');
  const codeTg = document.getElementById('docs-code-tg');
  const codeDc = document.getElementById('docs-code-dc');

  const docsTabs = document.querySelectorAll('[data-docs-tab]');
  const panelWa = document.getElementById('docs-panel-wa');
  const panelTg = document.getElementById('docs-panel-tg');
  const panelDc = document.getElementById('docs-panel-dc');

  async function copyText(text, btn) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      if (btn) {
        const prev = btn.textContent;
        btn.textContent = 'Tersalin!';
        window.setTimeout(() => {
          btn.textContent = prev;
        }, 1200);
      }
    } catch {
      // Abaikan jika izin clipboard dibatasi browser
    }
  }

  function renderEnvExample(apiKeyPlaceholder) {
    if (!envBlock) return;
    const safeKey = apiKeyPlaceholder && apiKeyPlaceholder.startsWith('zix_bot_')
      ? apiKeyPlaceholder
      : 'zix_bot_tempel_api_key_bot_dari_dashboard';
    envBlock.textContent = [
      `ZEROIX_GATEWAY_URL=${workerBase}`,
      `ZEROIX_API_KEY=${safeKey}`,
      'ZEROIX_MODE=live',
      '# Isi BOT_TOKEN hanya jika memakai Telegram (@BotFather) atau Discord Developer Portal:',
      'BOT_TOKEN=tempel_token_bot_disini'
    ].join('\n');
  }

  if (baseUrlInput) baseUrlInput.value = workerBase;

  if (resCreateBlock) {
    resCreateBlock.textContent = JSON.stringify({
      ok: true,
      mode: 'live',
      invoice: {
        id: 'BOT-WA-991',
        gatewayOrderId: 'ord_abc123',
        provider: 'zeroix',
        baseAmount: 15000,
        fee: 1000,
        uniqueCode: 37,
        totalAmount: 16037,
        dynamicQris: '000201010212...',
        status: 'PENDING',
        expiresAt: 1765645500000
      }
    }, null, 2);
  }

  if (codeWa) {
    codeWa.textContent = `import 'dotenv/config';
import makeWASocket, { useMultiFileAuthState } from '@whiskeysockets/baileys';
import QRCode from 'qrcode';
import pino from 'pino';

const API_URL = process.env.ZEROIX_GATEWAY_URL;
const API_KEY = process.env.ZEROIX_API_KEY;
const MODE = process.env.ZEROIX_MODE || 'live';

async function buatTagihanQris(nominal, catatan) {
  const res = await fetch(\`\${API_URL}/gateway/orders\`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-API-Key': API_KEY
    },
    body: JSON.stringify({
      amount: nominal,
      reference_id: 'WA-' + Date.now(),
      description: catatan,
      mode: MODE
    })
  });
  const data = await res.json();
  if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal membuat QRIS');
  return data.invoice;
}

async function pantauSampaiLunas(sock, chatId, invoice) {
  for (let i = 0; i < 45; i++) {
    await new Promise((r) => setTimeout(r, 4000));
    const cek = await fetch(\`\${API_URL}/gateway/orders/\${invoice.gatewayOrderId}?mode=\${MODE}\`, {
      headers: { 'X-API-Key': API_KEY }
    });
    const hasil = await cek.json();
    const status = hasil?.invoice?.status;
    if (status === 'PAID') {
      await sock.sendMessage(chatId, {
        text: \`Pembayaran LUNAS!\\nOrder: \${invoice.id}\\nTotal: Rp\${invoice.totalAmount.toLocaleString('id-ID')}\`
      });
      return;
    }
    if (status === 'EXPIRED' || status === 'CANCELLED') {
      await sock.sendMessage(chatId, { text: \`Tagihan \${invoice.id} sudah \${status}.\` });
      return;
    }
  }
}

const { state, saveCreds } = await useMultiFileAuthState('sesi_wa');
const sock = makeWASocket({ auth: state, logger: pino({ level: 'silent' }), printQRInTerminal: true });
sock.ev.on('creds.update', saveCreds);

sock.ev.on('messages.upsert', async ({ messages }) => {
  const msg = messages[0];
  if (!msg?.message || msg.key.fromMe) return;
  const teks = (msg.message.conversation || msg.message.extendedTextMessage?.text || '').trim();
  if (!teks.startsWith('!bayar')) return;

  const nominal = parseInt(teks.split(' ')[1] || '0', 10);
  if (nominal < 100) {
    await sock.sendMessage(msg.key.remoteJid, { text: 'Format salah. Ketik contoh: !bayar 15000' });
    return;
  }

  try {
    const inv = await buatTagihanQris(nominal, 'Order WhatsApp');
    const gambarQr = await QRCode.toBuffer(inv.dynamicQris, { width: 420 });
    await sock.sendMessage(msg.key.remoteJid, {
      image: gambarQr,
      caption: \`Scan QRIS tepat: Rp\${inv.totalAmount.toLocaleString('id-ID')}\\nRef: \${inv.id}\`
    });
    pantauSampaiLunas(sock, msg.key.remoteJid, inv);
  } catch (err) {
    await sock.sendMessage(msg.key.remoteJid, { text: 'Gagal: ' + err.message });
  }
});`;
  }

  if (codeTg) {
    codeTg.textContent = `import 'dotenv/config';
import { Telegraf } from 'telegraf';
import QRCode from 'qrcode';

const API_URL = process.env.ZEROIX_GATEWAY_URL;
const API_KEY = process.env.ZEROIX_API_KEY;
const MODE = process.env.ZEROIX_MODE || 'live';
const bot = new Telegraf(process.env.BOT_TOKEN);

bot.command('bayar', async (ctx) => {
  const nominal = parseInt((ctx.message.text.split(' ')[1] || '0'), 10);
  if (nominal < 100) {
    return ctx.reply('Ketik nominal minimal Rp100. Contoh: /bayar 15000');
  }

  try {
    const res = await fetch(\`\${API_URL}/gateway/orders\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': API_KEY },
      body: JSON.stringify({
        amount: nominal,
        reference_id: 'TG-' + Date.now(),
        description: 'Order Telegram',
        customer_name: ctx.from.first_name || 'Pembeli Telegram',
        mode: MODE
      })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal membuat QRIS');

    const inv = data.invoice;
    const gambarQr = await QRCode.toBuffer(inv.dynamicQris, { width: 420 });
    await ctx.replyWithPhoto(
      { source: gambarQr },
      { caption: \`Bayar Tepat: Rp\${inv.totalAmount.toLocaleString('id-ID')}\\nInvoice: \${inv.id}\\nStatus dicek otomatis.\` }
    );

    const timer = setInterval(async () => {
      try {
        const cek = await fetch(\`\${API_URL}/gateway/orders/\${inv.gatewayOrderId}?mode=\${MODE}\`, {
          headers: { 'X-API-Key': API_KEY }
        });
        const hasil = await cek.json();
        const st = hasil?.invoice?.status;
        if (st === 'PAID') {
          clearInterval(timer);
          await ctx.reply(\`LUNAS! Pembayaran \${inv.id} sebesar Rp\${inv.totalAmount.toLocaleString('id-ID')} sudah masuk.\`);
        } else if (st === 'EXPIRED' || st === 'CANCELLED') {
          clearInterval(timer);
          await ctx.reply(\`Tagihan \${inv.id} berakhir dengan status: \${st}.\`);
        }
      } catch {}
    }, 4000);
  } catch (err) {
    await ctx.reply('Terjadi kendala: ' + err.message);
  }
});

bot.launch();
console.log('Bot Telegram Zeroix Gateway berjalan...');`;
  }

  if (codeDc) {
    codeDc.textContent = `import 'dotenv/config';
import { Client, GatewayIntentBits, AttachmentBuilder } from 'discord.js';
import QRCode from 'qrcode';

const API_URL = process.env.ZEROIX_GATEWAY_URL;
const API_KEY = process.env.ZEROIX_API_KEY;
const MODE = process.env.ZEROIX_MODE || 'live';

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.content.startsWith('!bayar')) return;
  const nominal = parseInt((message.content.split(' ')[1] || '0'), 10);
  if (nominal < 100) {
    return message.reply('Format salah. Ketik contoh: !bayar 15000');
  }

  try {
    const res = await fetch(\`\${API_URL}/gateway/orders\`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-API-Key': API_KEY },
      body: JSON.stringify({
        amount: nominal,
        reference_id: 'DC-' + Date.now(),
        description: 'Order Discord',
        customer_name: message.author.username,
        mode: MODE
      })
    });
    const data = await res.json();
    if (!res.ok || !data.ok) throw new Error(data.error || 'Gagal membuat QRIS');

    const inv = data.invoice;
    const buffer = await QRCode.toBuffer(inv.dynamicQris, { width: 420 });
    const file = new AttachmentBuilder(buffer, { name: 'qris-zeroix.png' });

    await message.reply({
      content: \`**QRIS Siap Dibayar**\\nTotal: **Rp\${inv.totalAmount.toLocaleString('id-ID')}**\\nInvoice: \${inv.id}\`,
      files: [file]
    });

    const timer = setInterval(async () => {
      try {
        const cek = await fetch(\`\${API_URL}/gateway/orders/\${inv.gatewayOrderId}?mode=\${MODE}\`, {
          headers: { 'X-API-Key': API_KEY }
        });
        const hasil = await cek.json();
        const st = hasil?.invoice?.status;
        if (st === 'PAID') {
          clearInterval(timer);
          await message.channel.send(\`<@\${message.author.id}> Pembayaran **\${inv.id}** LUNAS! Terima kasih.\`);
        } else if (st === 'EXPIRED' || st === 'CANCELLED') {
          clearInterval(timer);
        }
      } catch {}
    }, 4000);
  } catch (err) {
    await message.reply('Gagal membuat tagihan: ' + err.message);
  }
});

client.login(process.env.BOT_TOKEN);`;
  }

  function renderPackageJson(platformKey) {
    if (!pkgBlock) return;
    const extraDeps = platformKey === 'tg'
      ? { telegraf: '^4.16.3' }
      : platformKey === 'dc'
        ? { 'discord.js': '^14.16.3' }
        : { '@whiskeysockets/baileys': '^6.7.9', pino: '^9.5.0' };
    pkgBlock.textContent = JSON.stringify({
      name: 'zeroix-qris-bot',
      version: '1.0.0',
      description: 'Bot QRIS Otomatis Zeroix Gateway untuk Panel Pterodactyl',
      main: 'index.js',
      type: 'module',
      scripts: {
        start: 'node index.js'
      },
      dependencies: {
        dotenv: '^16.4.7',
        qrcode: '^1.5.4',
        ...extraDeps
      }
    }, null, 2);
  }

  function switchDocsTab(key) {
    const valid = ['wa', 'tg', 'dc'].includes(key) ? key : 'wa';
    docsTabs.forEach((btn) => {
      const active = btn.dataset.docsTab === valid;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
    if (panelWa) panelWa.hidden = valid !== 'wa';
    if (panelTg) panelTg.hidden = valid !== 'tg';
    if (panelDc) panelDc.hidden = valid !== 'dc';
    renderPackageJson(valid);
  }

  docsTabs.forEach((btn, idx) => {
    btn.addEventListener('click', () => switchDocsTab(btn.dataset.docsTab));
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        const nextBtn = docsTabs[(idx + dir + docsTabs.length) % docsTabs.length];
        nextBtn.focus();
        switchDocsTab(nextBtn.dataset.docsTab);
      }
    });
  });

  if (copyEnvBtn && envBlock) {
    copyEnvBtn.addEventListener('click', () => copyText(envBlock.textContent, copyEnvBtn));
  }
  if (copyPkgBtn && pkgBlock) {
    copyPkgBtn.addEventListener('click', () => copyText(pkgBlock.textContent, copyPkgBtn));
  }
  if (copyBaseBtn && baseUrlInput) {
    copyBaseBtn.addEventListener('click', () => copyText(baseUrlInput.value, copyBaseBtn));
  }
  document.querySelectorAll('[data-copy-target]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.getAttribute('data-copy-target'));
      if (target) copyText(target.textContent, btn);
    });
  });

  renderPackageJson('wa');
  renderEnvExample('');
  if (authApi && typeof authApi.subscribe === 'function') {
    authApi.subscribe((user) => {
      if (!user) {
        renderPackageJson('wa');
  renderEnvExample('');
        return;
      }
      try {
        const raw = window.localStorage.getItem(`zeroix_gw_settings_${user.uid}`);
        const parsed = raw ? JSON.parse(raw) : {};
        renderEnvExample(parsed.botApiKey || '');
      } catch {
        renderPackageJson('wa');
  renderEnvExample('');
      }
    });
  }
})();
