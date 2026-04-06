# LINE OA Webhook on Vercel

Serverless webhook สำหรับ LINE OA ที่รันบน Vercel — ไม่ต้องมี server ตลอดเวลา, deploy ง่าย, ฟรี

## 📁 โครงสร้างโปรเจกต์

```
line-webhook-vercel/
├── api/
│   └── webhook.js       ← Serverless function (webhook endpoint)
├── vercel.json          ← Vercel config
├── package.json
├── .env.example         ← ตัวอย่าง environment variables
├── .gitignore
└── README.md
```

## 🚀 ขั้นตอนการ Deploy

### ขั้นที่ 1: เตรียม LINE Developers Console

1. ไปที่ [LINE Developers Console](https://developers.line.biz/console/)
2. สร้าง **Provider** (ถ้ายังไม่มี)
3. สร้าง **Messaging API Channel**
4. จดค่าเหล่านี้:
   - **Channel Secret** → อยู่ใน Basic Settings
   - **Channel Access Token** → อยู่ใน Messaging API tab → กด Issue

### ขั้นที่ 2: Deploy ขึ้น Vercel

#### วิธี A: ผ่าน Vercel CLI

```bash
# 1. ติดตั้ง Vercel CLI
npm i -g vercel

# 2. เข้าโฟลเดอร์โปรเจกต์
cd line-webhook-vercel

# 3. Login
vercel login

# 4. Deploy
vercel --prod
```

#### วิธี B: ผ่าน GitHub + Vercel Dashboard

1. Push โค้ดขึ้น GitHub repository
2. ไปที่ [vercel.com](https://vercel.com) → **Add New Project**
3. Import จาก GitHub repo
4. กด **Deploy**

### ขั้นที่ 3: ตั้งค่า Environment Variables

ไปที่ **Vercel Dashboard → Project → Settings → Environment Variables**

| Name                       | Value                        |
|----------------------------|------------------------------|
| `LINE_CHANNEL_SECRET`      | ค่า Channel Secret ของคุณ     |
| `LINE_CHANNEL_ACCESS_TOKEN`| ค่า Access Token ของคุณ       |

> ⚠️ หลังเพิ่ม env แล้ว ต้อง **Redeploy** อีกครั้ง

### ขั้นที่ 4: ตั้งค่า Webhook URL ใน LINE

1. ไปที่ LINE Developers Console → Channel ของคุณ → **Messaging API** tab
2. ใส่ **Webhook URL**:
   ```
   https://your-project-name.vercel.app/api/webhook
   ```
3. กด **Verify** — ต้องขึ้น ✅ Success
4. เปิด **Use webhook** → ON
5. ปิด **Auto-reply messages** → OFF (ถ้าต้องการให้ bot ตอบแทน)

## 🔧 ฟีเจอร์ที่มีให้

| Event         | การทำงาน                                      |
|---------------|------------------------------------------------|
| ข้อความ text  | ตอบกลับตามคำสั่ง: สวัสดี, help, เวลา, echo     |
| รูปภาพ        | ตอบรับว่าได้รับรูป                              |
| Sticker       | ตอบกลับด้วย sticker                            |
| Follow        | ส่งข้อความต้อนรับ                               |
| Unfollow      | Log ลง console                                 |
| Postback      | แสดง data ที่ได้รับ                             |

## ✏️ วิธีปรับแต่ง

แก้ไขไฟล์ `api/webhook.js` ในส่วน `handleMessageEvent()`:

```javascript
// เพิ่มคำสั่งใหม่
if (userText === 'เมนู') {
  await replyMessage(replyToken, [
    {
      type: 'flex',
      altText: 'เมนูอาหาร',
      contents: {
        // Flex Message JSON ใส่ตรงนี้
      }
    }
  ]);
}
```

## 🏥 สำหรับหลาย LINE OA Channel

ถ้าต้องการรองรับหลาย channel สามารถสร้างไฟล์แยกได้:

```
api/
├── webhook.js              ← Channel A (default)
├── webhook-hospital-b.js   ← Channel B
└── webhook-clinic-c.js     ← Channel C
```

แต่ละไฟล์ใช้ env คนละชุด เช่น `LINE_CHANNEL_SECRET_B`, `LINE_CHANNEL_ACCESS_TOKEN_B`

## 📝 ทดสอบในเครื่อง

```bash
# 1. คัดลอก env
cp .env.example .env.local

# 2. ใส่ค่าจริงใน .env.local

# 3. รัน dev server
npx vercel dev

# 4. ใช้ ngrok เปิด tunnel
ngrok http 3000
```

แล้วนำ URL จาก ngrok ไปใส่เป็น Webhook URL ชั่วคราว

## 📌 หมายเหตุ

- **Vercel Free Plan**: timeout 10 วินาที / function (เพียงพอสำหรับ LINE webhook ทั่วไป)
- **Vercel Pro Plan**: timeout 60 วินาที (สำหรับงาน AI / query ที่ซับซ้อน)
- ใช้ `export default` (ESM) ถ้า Vercel Node 18+
- Signature verification ใช้ raw body → สำคัญมากเพื่อความปลอดภัย
