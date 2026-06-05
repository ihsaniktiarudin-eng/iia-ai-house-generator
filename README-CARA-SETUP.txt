IIA AI HOUSE GENERATOR VERSION 2
================================

Folder ini mengandungi:
1. public/index.html  = frontend website
2. server.js          = backend API OpenAI + PDF
3. package.json       = dependency Node.js
4. .env.example       = contoh tempat letak OpenAI API key

CARA SETUP LOCAL
----------------
1. Install Node.js
2. Buka terminal dalam folder ini
3. Run:
   npm install

4. Rename .env.example kepada .env

5. Masukkan API key:
   OPENAI_API_KEY=sk-proj-xxxxx

6. Run:
   npm start

7. Buka:
   http://localhost:3000

CARA DEPLOY MUDAH
-----------------
Frontend + Backend ini sesuai deploy ke:
- Vercel
- Render
- Railway
- VPS Node.js

Hosting biasa DirectAdmin/Exabytes static hosting biasanya tidak boleh run server.js.
Kalau hosting awak tiada Node.js, letak frontend di iiaglobalengineering.my
dan backend di Vercel/Render.

STRUKTUR URL CADANGAN
---------------------
https://iiaglobalengineering.my/ai-house-generator/

NOTA PENTING
------------
- Jangan letak OpenAI API key dalam index.html.
- API key mesti duduk di server.js / environment variable.
- PDF ini proposal awal sahaja.
- 3D preview akan guna OpenAI Images API.
