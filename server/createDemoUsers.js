const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const path = require('path');

require('dotenv').config({ path: path.join(__dirname, '.env') });

const User = require('./models/User');

async function createDemoUsers() {
  await mongoose.connect(process.env.MONGO_URI);

  const accounts = [
    {
      name: 'Malaika Owner',
      email: 'malaika-owner-demo@dishdive.invalid',
      password: 'OwnerDemo!2026',
      role: 'owner'
    },
    {
      name: 'Malaika Admin',
      email: 'malaika-admin-demo@dishdive.invalid',
      password: 'AdminDemo!2026',
      role: 'admin'
    }
  ];

  for (const account of accounts) {
    const hashedPassword = await bcrypt.hash(account.password, 10);

    await User.findOneAndUpdate(
      { email: account.email },
      {
        $set: {
          name: account.name,
          password: hashedPassword,
          role: account.role,
          isBanned: false
        }
      },
      { upsert: true, new: true, runValidators: true }
    );

    console.log(`${account.role} account created: ${account.email}`);
  }

  await mongoose.disconnect();
  console.log('Demo accounts ready!');
}

createDemoUsers().catch(async error => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});