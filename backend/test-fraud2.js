const axios = require('axios');
const jwt = require('jsonwebtoken');
const prisma = require('./src/config/database');
const config = require('./src/config');

async function testTransfer() {
  const sender = await prisma.user.findUnique({ where: { email: 'abc@gmail.com' } });
  if (!sender) return console.log("Sender not found");
  
  // Mint token manually to bypass bcrypt issues dynamically
  const token = jwt.sign({ id: sender.id }, config.jwtSecret, { expiresIn: '1d' });
  
  const receiver = await prisma.user.findFirst({ where: { email: { not: 'abc@gmail.com' } } });
  
  console.log(`Initiating $10 transfer to ${receiver.email}`);
  try {
    const res = await axios.post('http://localhost:3000/api/wallet/transfer', 
      { toUserId: receiver.id, amount: 10 }, 
      { headers: { Authorization: `Bearer ${token}` } }
    );
    console.log("Success:", JSON.stringify(res.data, null, 2));
  } catch (err) {
    if (err.response) {
      console.log("Failed Request Status:", err.response.status);
      console.log("Failed Request Data:", JSON.stringify(err.response.data, null, 2));
    } else {
      console.log("Failed Request Error:", err.message);
    }
  }
}

testTransfer().then(()=>process.exit(0)).catch(e=>{console.log(e); process.exit(1);});
