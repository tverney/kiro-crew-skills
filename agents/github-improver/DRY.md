# DRY brief

DRY (Don't Repeat Yourself, from *The Pragmatic Programmer*) is about knowledge, not text: every rule, fact or decision the code relies on has one authoritative home. Two blocks that look alike but encode different decisions are not a DRY problem. One decision written out in two places that look different is.

Use this brief alongside the friction questions of `improve-codebase-architecture` and the vocabulary of `codebase-design`. A DRY fix is only worth a pull request when the new home is a **deep module**: a small interface over the rule, which passes the deletion test.

## What is duplication

- **One rule in several places**: a validation, limit, formula, regular expression, status list or magic number written out in the code of more than one module.
- **Repeated switches**: the same `switch` or `if` cascade on the same type or field in several places.
- **Parallel definitions that must stay in step**: a type and its schema, an enum and its labels, routes and the links to them, one config key read and defaulted in several files.
- **Copies that drifted**: a block copied once and then fixed or extended in only one place. This is the strongest signal.
- **Shotgun surgery in the history**: the same files keep changing together for one reason, so the knowledge is spread across them.
- **Data clumps**: the same few fields or parameters always travel together, a type waiting to be named.

## What is not duplication

- **Coincidental similarity**: code that looks the same but would change for different reasons, or belongs to different modules.
- **Duplication across a deliberate seam**: each service's own request types, a copy kept so a package needs no new dependency, vendored files, generated code.
- **Test code**: a test may repeat its setup so it reads on its own. Extract a test helper only when the repetition hides what each test checks.
- **Two copies with no drift and no shared history**: wait for the third (the rule of three).
- **Facts restated in comments or documentation**: a count, a list or a description in a comment that the code already states. It goes stale, but fixing it changes no code: list it under **Stale comments** in the report, never as a candidate. When the stale comment points at real duplication in the code (the same list kept by hand in several modules), the candidate is that code duplication.

## Evidence

For each candidate, list every copy as `path:line`, and give at least one of:

- **drift**: how the copies differ, and whether a caller can see the difference;
- **co-change**: commits that edited the copies together, as short hash and subject (`git log --format='%h %s' -- <path> <path>`);
- **count**: three or more copies.

To find co-change pairs, list the files of each recent commit with `git log --since='12 months ago' --format=%H --name-only` and count the pairs of files that appear in the same commits. Find repeated literals with `git grep -n -F '<literal>'`. Use a copy-paste detector only if the repository already has one in its dev dependencies or CI; never install one.

## How to fix

- **Give the knowledge one home**: the module that owns the concept, named in the repository's domain language (`GLOSSARY.md` when it exists). Callers use that module's interface.
- **No wrong abstraction.** If unifying the copies needs flags, mode parameters or callbacks so each caller keeps its old behaviour, they are not the same knowledge: drop the candidate. A wrong abstraction costs more than the duplication it removes (Sandi Metz).
- **Repeated switches** become one map or one dispatch that every site uses.
- **Data clumps** become one type, passed as one value.
- **Parallel definitions**: derive one from the other with the language's own means, such as a type inferred from a schema or labels keyed by the enum. Use code generation only if the repository already does.
- **Drifted copies that behave differently today**: unifying them changes behaviour. Report the candidate with the difference and open no pull request for it until the user says which behaviour is right.

## Rating

- **Strong**: one rule in three or more places, or in two places with drift or co-change evidence, and a home that passes the deletion test.
- **Worth exploring**: two copies, no drift and no shared history, but a clear home.
- **Speculative**: similarity only.

Only `Strong` candidates become pull requests without the user asking.
