// server.js
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

// ====== Connect to MongoDB ======
mongoose.connect('mongodb://127.0.0.1:27017/bankDB', {
  useNewUrlParser: true,
  useUnifiedTopology: true
})
.then(() => console.log('✅ MongoDB connected'))
.catch(err => console.error('❌ MongoDB connection error:', err));

// ====== Define Account Model ======
const accountSchema = new mongoose.Schema({
  username: { type: String, unique: true, required: true },
  balance: { type: Number, default: 0 }
});

const Account = mongoose.model('Account', accountSchema);

// ====== API Routes ======

// Create sample accounts
app.post('/accounts', async (req, res) => {
  try {
    const { username, balance } = req.body;
    const account = new Account({ username, balance });
    await account.save();
    res.json({ message: '✅ Account created', account });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

// Get all accounts
app.get('/accounts', async (req, res) => {
  const accounts = await Account.find();
  res.json(accounts);
});

// Transfer money endpoint
app.post('/transfer', async (req, res) => {
  const { fromUsername, toUsername, amount } = req.body;

  if (!fromUsername || !toUsername || !amount || amount <= 0) {
    return res.status(400).json({ error: '❌ Invalid request data' });
  }

  if (fromUsername === toUsername) {
    return res.status(400).json({ error: '❌ Cannot transfer to same account' });
  }

  try {
    // Find sender and receiver
    const sender = await Account.findOne({ username: fromUsername });
    const receiver = await Account.findOne({ username: toUsername });

    if (!sender) return res.status(404).json({ error: '🚫 Sender account not found' });
    if (!receiver) return res.status(404).json({ error: '🚫 Receiver account not found' });

    // Check sender balance
    if (sender.balance < amount) {
      return res.status(400).json({ error: '🚫 Insufficient funds' });
    }

    // Sequential updates (without transaction)
    sender.balance -= amount;
    await sender.save();

    receiver.balance += amount;
    await receiver.save();

    res.json({
      message: `✅ Successfully transferred $${amount} from ${fromUsername} to ${toUsername}`,
      senderBalance: sender.balance,
      receiverBalance: receiver.balance
    });
  } catch (err) {
    res.status(500).json({ error: '❌ Server error', details: err.message });
  }
});

// Root route
app.get('/', (req, res) => {
  res.send('🏦 Welcome to the Money Transfer API (No Transactions)');
});

// ====== Start Server ======
const PORT = 5000;
app.listen(PORT, () => console.log(`🚀 Server running on http://localhost:${PORT}`));
