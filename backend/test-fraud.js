const axios = require('axios');
const prisma = require('./src/config/database');

async function testTransfer() {
  let loginRes;
  try {
    loginRes = await axios.post('http://localhost:3000/api/auth/login', {email: 'abc@gmail.com', password: 'password123'});
  } catch(e) {
    if (e.response && e.response.status === 401) {
       console.log('Login failed: invalid creds, creating abc@gmail.com');
       loginRes = await axios.post('http://localhost:3000/api/auth/register', {email: 'abc@gmail.com', password: 'password123'});
    } else {
       console.log("Error logging in", e.message); return;
    }
  }

  const token = loginRes.data.data.token;
  
  // ensure we have a receiver
  let receiver = await prisma.user.findFirst({ where: { email: { not: 'abc@gmail.com' } } });
  if (!receiver) {
     const regRes = await axios.post('http://localhost:3000/api/auth/register', {email: 'receiver@gmail.com', password: 'password123'});
     receiver = regRes.data.data;
  }
  
  console.log("Initiating $10 transfer to", receiver.email || 'receiver');
  try {
    const res = await axios.post('http://localhost:3000/api/wallet/transfer', 
      { toUserId: receiver.id, amount: 10 }, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log("Success Response:", res.data);
  } catch (err) {
    console.error("Failed Transfer! Error Data:", err.response ? JSON.stringify(err.response.data, null, 2) : err.message);
  }
}

testTransfer().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
