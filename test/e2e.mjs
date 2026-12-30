// Works the plugin in a real Roundcube with a real browser. See .github/workflows/tests.yml.
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { checkDesk } from "../automatio-php/testing/desk-check.mjs";

const base = process.env.SITE ?? "http://127.0.0.1:8080";
const browser = await chromium.launch();
let page;

async function signIn(name, locale = "en-US") {
  page = await (await browser.newContext({ viewport: { width: 1360, height: 860 }, locale })).newPage();
  page.on("pageerror", (error) => console.log("page error:", error.message.slice(0, 300)));
  await page.goto(`${base}/?_task=login`);
  await page.locator("#rcmloginuser").fill(name);
  await page.locator("#rcmloginpwd").fill("test-password");
  await page.locator("#rcmloginsubmit").click();
  await page.locator("#messagelist").waitFor();
  return page;
}

const desk = `${base}/?_task=mail&_action=plugin.automatio_research`;
const read = (page, token) =>
  page.evaluate(async ([url, token]) => {
    const response = await fetch(url, { method: "POST", body: new URLSearchParams({ do: "read", text: "https://example.com", _token: token ?? window.rcmail.env.request_token }) });
    return [response.status, await response.text()];
  }, [desk, token]);

try {
  const ada = await signIn("ada");

  // The sender of a mail in the preview: the question names the domain and nothing of the mail.
  await ada.locator("#messagelist").getByText("An offer").click();
  const mail = ada.frameLocator("#messagecontframe");
  await mail.getByRole("button", { name: "Research the sender" }).or(mail.getByRole("link", { name: "Research the sender" })).click();
  const text = ada.locator(".automatio-desk__text");
  await text.waitFor();
  const question = await text.inputValue();
  assert.match(question, /domain heatpumps\.example\?/);
  assert.doesNotMatch(question, /sales|ten heat pumps/i);
  await ada.waitForTimeout(600);
  await ada.screenshot({ path: "shots/sender.png" });
  await checkDesk(ada, { draft: false, shot: "shots/answer.png" });
  await ada.locator(".ui-dialog").getByRole("button", { name: "Close" }).last().click();

  // A private address says nothing about a company.
  await ada.locator("#messagelist").getByText("Lunch").click();
  await mail.getByText("Tuesday?").waitFor();
  assert.equal(await mail.getByText("Research the sender").count(), 0);

  // While writing: the answer goes into the mail, as HTML and as plain text.
  for (const html of [1, 0]) {
    await ada.goto(`${base}/?_task=mail&_action=compose`);
    await ada.frameLocator("#composebody_ifr").locator("body").waitFor();
    if (!html) await ada.evaluate(() => window.rcmail.command("toggle-editor", { id: "composebody", html: false }));
    await ada.locator("a.automatio-research").first().click();
    await ada.locator(".automatio-desk__text").waitFor();
    const fresh = ada.getByRole("button", { name: "New question" });
    if (await fresh.count()) await fresh.click();
    await ada.locator(".automatio-desk__kind").first().click();
    await ada.locator(".automatio-desk__text").fill("What is a heat pump?");
    await ada.locator(".automatio-desk").getByRole("button", { name: "Start" }).click();
    await ada.getByRole("button", { name: "Insert into the mail" }).click({ timeout: 40_000 });
    if (html) {
      const body = ada.frameLocator("#composebody_ifr").locator("body");
      await body.getByText("moves heat instead").waitFor();
      assert.equal(await body.locator("script, img").count(), 0);
      await ada.screenshot({ path: "shots/compose.png" });
    } else {
      assert.match(await ada.locator("#composebody").inputValue(), /moves heat instead/);
    }
  }
  ada.on("dialog", (dialog) => dialog.accept());
  await ada.goto(`${base}/?_task=mail`);
  assert.match((await read(ada))[1], /for examples/);
  assert.doesNotMatch((await read(ada, "wrong"))[1], /for examples/, "A request without the token was answered");
  assert.equal((await ada.request.get(desk)).status(), 405);

  // Bob is not on the list. He enters a key of his own, sees it never again, and can remove it.
  const bob = await signIn("bob");
  assert.equal(await bob.locator("a.automatio-research").count(), 0);
  assert.equal((await read(bob))[0], 403);
  const settings = `${base}/?_task=settings&_action=edit-prefs&_section=automatio_research`;
  await bob.goto(settings);
  await bob.locator("#automatio-research-key").fill("test-key");
  await bob.screenshot({ path: "shots/settings.png" });
  await bob.locator("button.submit, input.submit, #layout-content .formbuttons button").first().click();
  await bob.locator("#automatio-research-forget").waitFor();
  assert.ok(!(await bob.content()).includes("test-key"), "The key is shown again");
  await bob.goto(`${base}/?_task=mail`);
  assert.match((await read(bob))[1], /for examples/);
  await bob.goto(settings);
  await bob.locator("#automatio-research-forget").evaluate((box) => box.click());
  await bob.locator("button.submit, input.submit, #layout-content .formbuttons button").first().click();
  await bob.waitForLoadState("networkidle");
  await bob.goto(`${base}/?_task=mail`);
  assert.equal((await read(bob))[0], 403);

  const outside = await (await browser.newContext()).newPage();
  assert.doesNotMatch(await (await outside.request.post(desk, { form: { do: "read", text: "https://example.com" } })).text(), /for examples/);
  console.log("The plugin works in Roundcube.");
} catch (error) {
  await page?.screenshot({ path: "shots/error.png" }).catch(() => {});
  throw error;
} finally {
  await browser.close();
}
