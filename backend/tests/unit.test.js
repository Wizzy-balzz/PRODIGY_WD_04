import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcryptjs';
import { registerSchema, loginSchema } from '../src/validators/authValidators.js';
import { sendMessageSchema, createRoomSchema } from '../src/validators/chatValidators.js';
import { buildDirectKey } from '../src/services/conversationService.js';

test('buildDirectKey orders user IDs deterministically', () => {
  assert.equal(buildDirectKey(5, 2), '2:5');
  assert.equal(buildDirectKey(2, 5), '2:5');
  assert.equal(buildDirectKey('10', '3'), '3:10');
});

test('bcryptjs hashes and verifies passwords without storing plaintext', async () => {
  const plain = 'MiloSecure99!';
  const hash = await bcrypt.hash(plain, 10);
  assert.notEqual(hash, plain);
  assert.equal(await bcrypt.compare(plain, hash), true);
  assert.equal(await bcrypt.compare('WrongPass1!', hash), false);
});

test('registerSchema validates strong passwords and matching confirmation', () => {
  const bad = registerSchema.safeParse({
    fullName: 'Test User',
    username: 'test_user',
    email: 'test@example.com',
    password: 'short',
    confirmPassword: 'short',
  });
  assert.equal(bad.success, false);

  const mismatch = registerSchema.safeParse({
    fullName: 'Test User',
    username: 'test_user',
    email: 'test@example.com',
    password: 'Password123',
    confirmPassword: 'Password124',
  });
  assert.equal(mismatch.success, false);

  const good = registerSchema.safeParse({
    fullName: 'Test User',
    username: 'test_user',
    email: 'test@example.com',
    password: 'Password123',
    confirmPassword: 'Password123',
  });
  assert.equal(good.success, true);
});

test('loginSchema rejects empty identifier or password', () => {
  assert.equal(loginSchema.safeParse({ identifier: '', password: '123' }).success, false);
  assert.equal(loginSchema.safeParse({ identifier: 'maya', password: '' }).success, false);
  assert.equal(loginSchema.safeParse({ identifier: 'maya', password: 'secret' }).success, true);
});

test('sendMessageSchema enforces target exclusivity and 4000 char limit', () => {
  const both = sendMessageSchema.safeParse({
    conversationId: 1,
    roomId: 2,
    content: 'hello',
  });
  assert.equal(both.success, false);

  const tooLong = sendMessageSchema.safeParse({
    conversationId: 1,
    content: 'a'.repeat(4001),
  });
  assert.equal(tooLong.success, false);

  const valid = sendMessageSchema.safeParse({
    roomId: 3,
    content: 'Hello room!',
    clientMessageId: 'cli-123',
  });
  assert.equal(valid.success, true);
});

test('createRoomSchema validates room name length', () => {
  assert.equal(createRoomSchema.safeParse({ name: 'A' }).success, false);
  assert.equal(createRoomSchema.safeParse({ name: 'Study Group', description: 'Notes' }).success, true);
});
