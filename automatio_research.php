<?php

use Automatio\Client;
use Automatio\Desk;

/**
 * Research with the Automatio agent while you read and write mail.
 *
 * Nothing of a mail is sent on its own. The question about a sender names the domain only, and the
 * person sees every question before it goes out.
 *
 * @license MIT
 */
class automatio_research extends rcube_plugin
{
    public $task = 'mail|settings';

    /** Mail services where the domain says nothing about the sender. */
    private const MAIL_SERVICES = [
        'gmail.com', 'googlemail.com', 'outlook.com', 'hotmail.com', 'live.com', 'msn.com', 'yahoo.com', 'icloud.com', 'me.com', 'mac.com',
        'aol.com', 'gmx.de', 'gmx.net', 'gmx.at', 'gmx.ch', 'gmx.com', 'web.de', 't-online.de', 'freenet.de', 'proton.me', 'protonmail.com',
        'mail.com', 'mail.ru', 'yandex.ru', 'yandex.com', 'orange.fr', 'free.fr', 'laposte.net', 'libero.it', 'seznam.cz', 'wp.pl', 'qq.com', '163.com',
    ];

    private const LABELS = [
        'research', 'draft', 'check', 'read', 'researchHint', 'draftHint', 'checkHint', 'start', 'working', 'starting', 'reading', 'lost',
        'again', 'copy', 'copied', 'insert', 'fresh', 'credits', 'note',
    ];

    /** @var rcmail */
    private $rc;

    public function init()
    {
        $this->rc = rcmail::get_instance();
        $this->load_config();

        if ($this->rc->task === 'settings') {
            if ($this->rc->config->get('automatio_research_own_key', true)) {
                $this->add_hook('preferences_sections_list', [$this, 'settings_section']);
                $this->add_hook('preferences_list', [$this, 'settings_form']);
                $this->add_hook('preferences_save', [$this, 'settings_save']);
            }
            return;
        }

        $this->register_action('plugin.automatio_research', [$this, 'desk']);
        if ($this->rc->output->type === 'html' && $this->key() !== '') {
            $this->show();
        }
    }

    /** The company's key for the people the config names, or the person's own. */
    private function key(): string
    {
        if ($this->rc->config->get('automatio_research_own_key', true)) {
            $saved = (string) $this->rc->config->get('automatio_research_saved_key', '');
            $own = $saved === '' ? '' : (string) $this->rc->decrypt($saved);
            if ($own !== '') {
                return $own;
            }
        }
        $users = (array) $this->rc->config->get('automatio_research_users', []);
        if (in_array('*', $users, true) || in_array($this->rc->get_user_name(), $users, true)) {
            return trim((string) $this->rc->config->get('automatio_research_api_key', ''));
        }
        return '';
    }

    private function show(): void
    {
        $this->add_texts('localization/');
        $labels = [];
        foreach (self::LABELS as $name) {
            $labels[$name] = $this->gettext($name);
        }
        $this->rc->output->set_env('automatio_research_labels', $labels);
        $this->rc->output->add_label('automatio_research.title', 'close');
        $this->include_stylesheet('desk.css');
        $this->include_stylesheet('research.css');
        $this->include_script('desk.js');
        $this->include_script('research.js');

        if ($this->rc->action === 'compose') {
            $this->add_button([
                'type' => 'link', 'command' => 'plugin.automatio_research', 'class' => 'button automatio-research disabled', 'classact' => 'button automatio-research',
                'classsel' => 'button automatio-research pressed', 'label' => 'automatio_research.button', 'title' => 'automatio_research.title', 'innerclass' => 'inner',
            ], 'toolbar');
        } elseif (in_array($this->rc->action, ['show', 'preview'], true)) {
            $this->add_hook('message_load', [$this, 'message_load']);
        }
    }

    public function message_load(array $args): array
    {
        $address = (string) ($args['object']->sender['mailto'] ?? '');
        $domain = strtolower(substr((string) strrchr($address, '@'), 1));
        if (preg_match('/^[a-z0-9.-]+\.[a-z0-9-]{2,}$/', $domain) && !in_array($domain, self::MAIL_SERVICES, true)) {
            $this->rc->output->set_env('automatio_research_domain', $domain);
            $this->rc->output->set_env('automatio_research_question', $this->gettext(['name' => 'senderQuestion', 'vars' => ['domain' => $domain]]));
            $this->add_button([
                'type' => 'link', 'command' => 'plugin.automatio_research', 'class' => 'automatio-research disabled', 'classact' => 'automatio-research',
                'label' => 'automatio_research.sender', 'title' => 'automatio_research.senderTitle',
            ], 'headerlinks');
        }
        return $args;
    }

    /** Answers the panel. The browser asks again every few seconds, no request waits for a task. */
    public function desk(): void
    {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            $this->answer(['ok' => false, 'again' => false, 'message' => 'POST'], 405);
        }
        // Roundcube has checked the token of the POST request already.
        $this->add_texts('localization/');
        $key = $this->key();
        if ($key === '') {
            $this->answer(['ok' => false, 'again' => false, 'message' => $this->gettext('noKey')], 403);
        }
        $input = array_filter($_POST, 'is_string');
        $this->answer((new Desk(new Client($key, null, 'roundcube'), $key, (string) $this->rc->get_user_id()))->handle($input));
    }

    private function answer(array $data, int $status = 200): void
    {
        // A long call to the API must not hold the session of the person.
        http_response_code($status);
        header('Content-Type: application/json; charset=utf-8');
        header('Cache-Control: no-store');
        echo json_encode($data, JSON_INVALID_UTF8_SUBSTITUTE);
        exit;
    }

    public function settings_section(array $args): array
    {
        $this->add_texts('localization/');
        $args['list']['automatio_research'] = ['id' => 'automatio_research', 'section' => $this->gettext('title')];
        return $args;
    }

    public function settings_form(array $args): array
    {
        if ($args['section'] !== 'automatio_research') {
            return $args;
        }
        $this->add_texts('localization/');
        $saved = (string) $this->rc->config->get('automatio_research_saved_key', '') !== '';
        $input = new html_passwordfield([
            'name' => '_automatio_research_key', 'id' => 'automatio-research-key', 'size' => 50, 'autocomplete' => 'off',
            'placeholder' => $saved ? $this->gettext('keySaved') : '',
        ]);
        $options = [
            'key' => ['title' => html::label('automatio-research-key', rcube::Q($this->gettext('key'))), 'content' => $input->show()],
            'help' => ['title' => '', 'content' => rcube::Q($this->gettext('keyHelp'))],
        ];
        if ($saved) {
            $box = new html_checkbox(['name' => '_automatio_research_forget', 'id' => 'automatio-research-forget', 'value' => '1']);
            $options['forget'] = ['title' => html::label('automatio-research-forget', rcube::Q($this->gettext('keyForget'))), 'content' => $box->show('')];
        }
        $args['blocks']['main'] = ['name' => rcube::Q($this->gettext('title')), 'options' => $options];
        return $args;
    }

    public function settings_save(array $args): array
    {
        if ($args['section'] !== 'automatio_research') {
            return $args;
        }
        $key = trim((string) rcube_utils::get_input_string('_automatio_research_key', rcube_utils::INPUT_POST, true));
        if ($key !== '') {
            $args['prefs']['automatio_research_saved_key'] = $this->rc->encrypt($key);
        } elseif (rcube_utils::get_input_string('_automatio_research_forget', rcube_utils::INPUT_POST) === '1') {
            $args['prefs']['automatio_research_saved_key'] = '';
        }
        return $args;
    }
}
