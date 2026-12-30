# Automatio for Roundcube

Research while you read and write mail. The [Automatio](https://automatio.ai) agent searches the web, opens public pages, compares them, and answers with its sources.

- **Research the sender.** Under a mail from a company, one click asks who is behind the domain: what the company does, where it is registered, since when it exists, and whether there are public warnings about it.
- **Look something up while you write.** Ask a question, have a text drafted or checked, or read one public page, and insert the answer into your mail, as HTML or plain text.
- **Nothing of your mail is sent on its own.** The question about a sender names the domain only. You read every question before it goes out.

It needs an API key of an Automatio account; each question spends credits of that account. English and German.

![The question about a sender](https://raw.githubusercontent.com/automatio-co/roundcube-automatio/main/docs/sender.png)

![An answer in a mail](https://raw.githubusercontent.com/automatio-co/roundcube-automatio/main/docs/compose.png)

## Install

In the folder of Roundcube:

```bash
composer require automatio/automatio_research
```

The installer asks whether to switch the plugin on. If you say no, add `'automatio_research'` to `$config['plugins']` in `config/config.inc.php` later.

Tested in a browser with Roundcube 1.7 on PHP 8.4 and Roundcube 1.6 on PHP 8.1, with the Elastic skin.

## Whose key

Make a key at [automatio.ai/integrations](https://automatio.ai/integrations?tab=api-keys), switch on agent runs for it and give it a credit limit. New accounts start with 1,000 free credits, without a card.

There are two ways, and you can use both. The settings are in `plugins/automatio_research/config.inc.php`.

- **People enter their own key** under Settings, Preferences, Research with Automatio. It is saved encrypted with the `des_key` of Roundcube and is not shown again. Switch this off with `$config['automatio_research_own_key'] = false;`
- **One key for a team.** Name the people who may spend its credits. Nobody may until you do.

```php
$config['automatio_research_api_key'] = '...';
$config['automatio_research_users'] = ['ada@example.org', 'bob@example.org'];   // or ['*'] for everybody
```

People without a key see no buttons. The key never reaches the browser.

## Good to know

- A task takes from ten seconds to several minutes. The browser asks for the result every few seconds, so no request waits, and you can close the window and come back. A person can read only the tasks they started.
- The button under a mail is not shown for addresses of mail services such as Gmail, where the domain says nothing about the sender.
- Only the text of the form goes to automatio.ai. See the [privacy policy](https://automatio.ai/privacy). An AI writes the answers. Check the sources before you use them.

MIT licence. Questions: support@automatio.ai
