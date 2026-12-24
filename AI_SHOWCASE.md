# How DraftRoom was built, tool by tool

An honest account for the Cloud9 x JetBrains "Sky's the Limit" Hackathon 2026 bonus prize. It says what was used, and what was not.

## JetBrains Air

Air was the first JetBrains tool I set up. I signed in with the free Basic plan, installed the GitHub app for this repository only, and used Air to open the repository, read the file tree and keep the GitHub side of the work in one place while I built. Connecting a repository to an account through Air, rather than pushing from a terminal, is the part of this workflow I would keep: the repo and the files sit in one window, and the connection stays scoped to the one repository.

Air's AI tasks were not usable during the submission window. Opening the AI panel returned "No active AI license found for ORG_USER": the hackathon's JetBrains licence codes arrive by email within five business days of registration and had not arrived yet. So Air did the repository work, not the AI work.

## IntelliJ IDEA

IntelliJ IDEA 2025.3 opened the project, indexed the TypeScript sources, and saved the project files that are committed in `.idea/` as evidence: `modules.xml`, `draftroom.iml`, `misc.xml` and `vcs.xml`. That was the point of opening it: the rules ask for the project files as proof the IDE was really used, and those files are IDEA's own output, not something written by hand.

The IDE ran on a 1-core, 2 GB Linux box, which cost most of a day. IDEA was killed by the kernel's OOM killer four times before it could flush its project files. What finally worked: a 450 MB heap, the AI promo tab and markdown preview disabled, C2 JIT off, and closing the window the moment the project finished loading so IDEA writes `.idea/` on exit.

## Junie and the AI coding agent

Not used, and nothing in this submission claims otherwise. The Junie checkbox on the submission form is answered No, because the AI licence codes had not arrived by the time I submitted.

## What wrote the code

The feature work was written with an AI assistant outside JetBrains, working from my specifications, and then reviewed, tested and shipped here. That is the truthful description, and it is the one the submission uses.

## What I would do differently

Get the licence codes before starting the build, so the AI agent and Air are available while the code is being written rather than only at the end. Keep the project small enough for the IDE to open on a weak machine, or do the IDE work on a machine with memory to spare. And run the tests inside the IDE from the start, so the IDE's own test runner is part of the record, not just the terminal's.
