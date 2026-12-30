/* Opens the research panel in a dialog of Roundcube. */
(function () {
  "use strict";
  if (!window.rcmail) return;

  function open(options) {
    var root = document.createElement("div");
    root.className = "automatio-research-panel";
    root.setAttribute("data-automatio-desk", "");
    // The address names what the panel is about, so that each sender keeps its own answer.
    root.setAttribute("data-url", rcmail.url("mail/plugin.automatio_research", { _about: options.about }));
    root.setAttribute("data-fields", JSON.stringify({ _token: rcmail.env.request_token }));
    root.setAttribute("data-labels", JSON.stringify(rcmail.env.automatio_research_labels));
    if (options.insert) root.setAttribute("data-insert", "1");
    window.AutomatioDesk.start(root);

    var dialog = rcmail.simple_dialog(root, "automatio_research.title", null, { cancel_button: "close", width: 760, height: 520 });
    var text = root.querySelector("textarea");
    if (text && !text.value && options.question) text.value = options.question;
    root.addEventListener("automatio:insert", function (event) {
      var editor = rcmail.editor;
      editor.replace({ html: event.detail.html, text: event.detail.markdown });
      dialog.dialog("close");
    });
  }

  window.automatioResearch = open;

  rcmail.addEventListener("init", function () {
    // Commands that are not in this list ask whether to discard the mail.
    if (rcmail.env.compose_commands) rcmail.env.compose_commands.push("plugin.automatio_research");
    rcmail.register_command("plugin.automatio_research", function () {
      if (rcmail.env.action === "compose") {
        open({ about: "compose", insert: true });
        return;
      }
      // A mail in the preview is a frame, the dialog belongs to the page around it.
      var page = window !== window.parent && window.parent.automatioResearch ? window.parent : window;
      page.automatioResearch({ about: rcmail.env.automatio_research_domain, question: rcmail.env.automatio_research_question });
    }, true);
  });
})();
