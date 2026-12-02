import "dotenv/config";
import dns from "node:dns";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import User from "./models/User.js";

dns.setServers(["1.1.1.1", "8.8.8.8"]);

const rl = readline.createInterface({ input, output });
try {
  const emailInput =
    process.env.OWNER_EMAIL ?? (await rl.question("Owner email: "));
  const password =
    process.env.OWNER_PASSWORD ??
    (await rl.question("Owner password (minimum 12 characters): "));
  rl.close();
  const email = emailInput.trim().toLowerCase();
  if (!/^\S+@\S+\.\S+$/.test(email))
    throw new Error("Enter a valid email address.");
  if (password.length < 12)
    throw new Error("Password must be at least 12 characters.");
  await mongoose.connect(process.env.MONGODB_URI);
  const passwordHash = await bcrypt.hash(password, 12);
  await User.findOneAndUpdate(
    { email },
    { email, passwordHash, role: "owner" },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  );
  console.log(`Owner account created/updated for ${email}`);
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
} finally {
  rl.close();
  await mongoose.disconnect();
}
