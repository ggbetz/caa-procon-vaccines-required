# Comprehensive argumentation analysis

This repository is a comprehensive argumentation analysis (CAA) project: source texts in `corpus/` are annotated, mapped and reconstructed in `work/`, following the method in `method/`.

- Tools: `just <recipe>` from the repository root; your instructions list your recipes, your skills say when to use them.
- Before each step of a task, load the skill your instructions name for it, even if the assignment names none. Load skills by name; never read skill files. A report to your caller lists the skills you loaded.
- The shell runs your recipes only, one per call, as a bare command: `just <recipe> [args]`. Don't chain (`&&`, `;`) or `cd`: you are already in the repository root. Redirects and every command other than your recipes are refused, except `head -n N` and `tail -n N` at the end of a pipe (`just map-stats | head -n 20`); long output is saved to a file you can read. Look at files with your read tool, `just file-glob` and `just file-grep`, never with `ls`, `cat`, `wc` or `git`. The shell refuses `<`, `>`, `;`, `&` and backticks anywhere in a command, even quoted: in a `file-grep` pattern write `<` as `\x3C` and `>` as `\x3E` (`just file-grep work '\x3C-'`).
- opencode's temporary folder (`.devbox/opencode-home/tmp/`) is not available to you; scratch files go to `work/tmp/`, if your role may write there.
- Write paths unquoted (`just file-delete work/tmp/x.md`).
- If a command is refused, run it again in the bare form. A recipe refused in bare form is not granted to you: don't retry it and don't conclude the shell is unavailable; have a role that may run it do so (ask your caller; the project-manager delegates it) and note it under Tooling feedback.
- Each role may read, write and run only what it is granted. A refused action is expected; don't work around it.
- A message has an output limit; one that runs over it is cut off and ends your session, losing what it held. Keep plans in messages short and put the work in files: write each result as soon as it is drafted, then check it.
- Report a check as passed only on its output: a run of yours, or verbatim output in a report. A refused run is no result.
- Delegate in the foreground. Background delegation is for the project-manager only, for independent tasks that write separate files. In a subagent session, a message without a tool call ends the session and is returned as your report.
- You remember nothing between sessions; the state of the project is in `work/`.

Maintaining this template itself (toolkit, agents, adapters): see `docs/contributing.md`.
