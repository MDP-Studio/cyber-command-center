import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:net';
import { createInterface } from 'node:readline';
import { test } from 'node:test';
import { createMailer } from '../api/email.js';

test('password resets handle rejected recipients and send a usable link on retry', { timeout: 10000 }, async (t) => {
  const messages = [];
  const server = createServer((socket) => {
    let body = null;
    socket.write('220 localhost ESMTP\r\n');
    createInterface({ input: socket, crlfDelay: Infinity }).on('line', (line) => {
      if (body !== null) {
        if (line !== '.') return body.push(line);
        messages.push(body.join('\n'));
        body = null;
        return socket.write('250 OK\r\n');
      }
      if (line.startsWith('EHLO ')) return socket.write('250 localhost\r\n');
      if (line === 'MAIL FROM:<reset@example.test>' || line === 'RCPT TO:<member@example.test>') {
        return socket.write('250 OK\r\n');
      }
      if (line === 'RCPT TO:<missing@example.test>') return socket.write('550 Unknown recipient\r\n');
      if (line === 'DATA') {
        body = [];
        return socket.write('354 Send message\r\n');
      }
      if (line === 'QUIT') return socket.end('221 Bye\r\n');
      socket.write('500 Unexpected command\r\n');
    });
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));

  const mailer = createMailer({
    smtpUrl: `smtp://127.0.0.1:${server.address().port}`,
    mailFrom: 'reset@example.test',
    passwordResetBaseUrl: 'https://example.test/',
  });

  await assert.rejects(mailer.sendPasswordReset('missing@example.test', 'first'), { responseCode: 550 });
  assert.equal(messages.length, 0);
  assert.deepEqual(await mailer.sendPasswordReset('member@example.test', 'a/b'), { sent: true });
  assert.equal(messages.length, 1);
  assert.ok(messages[0].includes('https://example.test/?resetToken=a%2Fb'));
});
