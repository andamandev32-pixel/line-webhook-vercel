/**
 * LINE OA Webhook Handler for Vercel Serverless Functions
 * 
 * Endpoint: POST /api/webhook
 * 
 * Environment Variables ที่ต้องตั้งใน Vercel Dashboard:
 *   - LINE_CHANNEL_SECRET       : Channel Secret จาก LINE Developers Console
 *   - LINE_CHANNEL_ACCESS_TOKEN : Channel Access Token (Long-lived) จาก LINE Developers Console
 */

import crypto from 'crypto';

// ============================================================
// CONFIG
// ============================================================
const CHANNEL_SECRET = process.env.LINE_CHANNEL_SECRET;
const CHANNEL_ACCESS_TOKEN = process.env.LINE_CHANNEL_ACCESS_TOKEN;
const LINE_REPLY_URL = 'https://api.line.me/v2/bot/message/reply';
const LINE_PUSH_URL = 'https://api.line.me/v2/bot/message/push';
const LINE_PROFILE_URL = 'https://api.line.me/v2/bot/profile';

// ============================================================
// SIGNATURE VERIFICATION
// ============================================================
function verifySignature(rawBody, signature) {
  const hash = crypto
    .createHmac('SHA256', CHANNEL_SECRET)
    .update(rawBody)
    .digest('base64');
  return hash === signature;
}

// ============================================================
// LINE API HELPERS
// ============================================================

/**
 * ตอบกลับข้อความด้วย Reply Token
 * @param {string} replyToken 
 * @param {Array} messages - Array ของ LINE Message Objects
 */
async function replyMessage(replyToken, messages) {
  const res = await fetch(LINE_REPLY_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${CHANNEL_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({ replyToken, messages }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('[replyMessage] Error:', err);
  }
  return res;
}

/**
 * ส่งข้อความแบบ Push (ไม่ต้องใช้ replyToken)
 * @param {string} to - User ID / Group ID
 * @param {Array} messages
 */
async function pushMessage(to, messages) {
  const res = await fetch(LINE_PUSH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${CHANNEL_ACCESS_TOKEN}`,
    },
    body: JSON.stringify({ to, messages }),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('[pushMessage] Error:', err);
  }
  return res;
}

/**
 * ดึงข้อมูลโปรไฟล์ผู้ใช้
 * @param {string} userId
 */
async function getProfile(userId) {
  const res = await fetch(`${LINE_PROFILE_URL}/${userId}`, {
    headers: {
      Authorization: `Bearer ${CHANNEL_ACCESS_TOKEN}`,
    },
  });
  if (!res.ok) return null;
  return res.json();
}

// ============================================================
// EVENT HANDLERS
// ============================================================

/**
 * จัดการ event ข้อความ (text, image, sticker ฯลฯ)
 */
async function handleMessageEvent(event) {
  const { message, replyToken, source } = event;

  switch (message.type) {
    case 'text': {
      const userText = message.text.trim().toLowerCase();

      // ==========================================
      // ตัวอย่าง: ตอบกลับตามคำสั่ง
      // ปรับแก้ตรงนี้ตาม use case ของคุณ
      // ==========================================

      if (userText === 'สวัสดี' || userText === 'hello') {
        const profile = await getProfile(source.userId);
        const displayName = profile?.displayName || 'คุณ';
        await replyMessage(replyToken, [
          { type: 'text', text: `สวัสดีครับ ${displayName} 👋\nยินดีให้บริการครับ` },
        ]);
      } else if (userText === 'help' || userText === 'ช่วยเหลือ') {
        await replyMessage(replyToken, [
          {
            type: 'text',
            text: '📋 คำสั่งที่ใช้ได้:\n• สวัสดี - ทักทาย\n• help - แสดงเมนูนี้\n• เวลา - แสดงเวลาปัจจุบัน',
          },
        ]);
      } else if (userText === 'เวลา') {
        const now = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });
        await replyMessage(replyToken, [
          { type: 'text', text: `🕐 เวลาปัจจุบัน: ${now}` },
        ]);
      } else {
        // Echo กลับ (ปรับเปลี่ยนได้ตามต้องการ)
        await replyMessage(replyToken, [
          { type: 'text', text: `คุณพิมพ์ว่า: "${message.text}"` },
        ]);
      }
      break;
    }

    case 'image': {
      await replyMessage(replyToken, [
        { type: 'text', text: '📷 ได้รับรูปภาพแล้วครับ' },
      ]);
      break;
    }

    case 'sticker': {
      // ตอบกลับด้วย sticker
      await replyMessage(replyToken, [
        {
          type: 'sticker',
          packageId: '446',
          stickerId: '1988',
        },
      ]);
      break;
    }

    default: {
      console.log(`[handleMessageEvent] Unhandled message type: ${message.type}`);
      break;
    }
  }
}

/**
 * จัดการ event Follow (มีคนเพิ่มเพื่อน)
 */
async function handleFollowEvent(event) {
  const profile = await getProfile(event.source.userId);
  const displayName = profile?.displayName || 'คุณ';

  await replyMessage(event.replyToken, [
    {
      type: 'text',
      text: `ยินดีต้อนรับครับ ${displayName} 🎉\nขอบคุณที่เพิ่มเพื่อนกับเรา!\n\nพิมพ์ "help" เพื่อดูคำสั่งที่ใช้ได้ครับ`,
    },
  ]);
}

/**
 * จัดการ event Unfollow (มีคนบล็อก)
 */
async function handleUnfollowEvent(event) {
  console.log(`[Unfollow] userId: ${event.source.userId}`);
  // บันทึก log หรือลบข้อมูลผู้ใช้ตามต้องการ
}

/**
 * จัดการ event Postback (จาก Rich Menu, Flex Message ฯลฯ)
 */
async function handlePostbackEvent(event) {
  const data = event.postback.data; // e.g. "action=booking&date=2026-04-10"
  console.log(`[Postback] data: ${data}`);

  const params = new URLSearchParams(data);

  await replyMessage(event.replyToken, [
    {
      type: 'text',
      text: `📩 ได้รับ Postback:\n${JSON.stringify(Object.fromEntries(params), null, 2)}`,
    },
  ]);
}

// ============================================================
// MAIN ROUTER
// ============================================================
async function routeEvent(event) {
  switch (event.type) {
    case 'message':
      return handleMessageEvent(event);
    case 'follow':
      return handleFollowEvent(event);
    case 'unfollow':
      return handleUnfollowEvent(event);
    case 'postback':
      return handlePostbackEvent(event);
    default:
      console.log(`[routeEvent] Unhandled event type: ${event.type}`);
  }
}

// ============================================================
// VERCEL SERVERLESS HANDLER
// ============================================================
export default async function handler(req, res) {
  // ---- GET: สำหรับ Health Check ----
  if (req.method === 'GET') {
    return res.status(200).json({
      status: 'ok',
      message: 'LINE Webhook is running 🚀',
      timestamp: new Date().toISOString(),
    });
  }

  // ---- POST: LINE Webhook ----
  if (req.method === 'POST') {
    try {
      // Vercel จะ parse body ให้อัตโนมัติ แต่เราต้องใช้ raw body สำหรับ verify signature
      const rawBody = JSON.stringify(req.body);
      const signature = req.headers['x-line-signature'];

      // ตรวจสอบ signature
      if (!signature || !verifySignature(rawBody, signature)) {
        console.warn('[Webhook] Invalid signature');
        return res.status(403).json({ error: 'Invalid signature' });
      }

      const { events } = req.body;

      if (!events || events.length === 0) {
        // LINE ส่ง verify request มาเป็น events ว่าง
        return res.status(200).json({ message: 'No events' });
      }

      // จัดการแต่ละ event
      await Promise.all(events.map(routeEvent));

      return res.status(200).json({ message: 'OK' });
    } catch (error) {
      console.error('[Webhook] Error:', error);
      return res.status(500).json({ error: 'Internal Server Error' });
    }
  }

  // ---- Other methods ----
  return res.status(405).json({ error: 'Method Not Allowed' });
}
