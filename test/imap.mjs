// A mail server for the test, with one mail of a company, one of a private person, and three people.
import { createRequire } from "node:module";
const hoodiecrow = createRequire(process.cwd() + "/")("hoodiecrow-imap");
const mail = (from, subject, text) => ({ raw: `From: ${from}\r\nTo: Ada <ada@example.org>\r\nSubject: ${subject}\r\nMessage-ID: <${subject.length}@example.org>\r\nDate: Mon, 28 Dec 2026 10:00:00 +0000\r\nContent-Type: text/plain; charset=utf-8\r\n\r\n${text}\r\n` });
const people = ["ada", "bob", "eve"];
const server = hoodiecrow({
  plugins: ["ID", "SASL-IR", "NAMESPACE", "IDLE", "UIDPLUS", "ENABLE"],
  users: Object.fromEntries(people.map((name) => [name, { password: "test-password" }])),
  storage: {
    INBOX: { messages: [mail("Heat Pump Sales <sales@heatpumps.example>", "An offer", "Buy ten heat pumps today."), mail("Carol <carol@gmail.com>", "Lunch", "Tuesday?")] },
    "": { separator: "/", folders: { Drafts: {}, Sent: {}, Trash: {}, Junk: {} } },
  },
});
server.listen(Number(process.argv[2] ?? 1143), "127.0.0.1");
