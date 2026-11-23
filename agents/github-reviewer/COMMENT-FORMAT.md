# GitHub reviewer comment format

The review file and the pending review comments use this format.

## Rules

- Number every comment (`#1`, `#2`, ...) so the user can refer to it.
- Every comment points at code: a file and the lines on the new side of the diff. An overall design comment still names the lines that show the problem.
- Each comment says which `code-review` axis it came from (Standards or Spec) and, for Standards, the documented rule or the smell it names.
- Each comment gives the issue, a suggested fix with code when one helps, and why the change is better.
- A baseline smell is a judgement call: say "possible", as the `code-review` skill does.

## Comment template (review file)

````text
--------------
Comment #<n> (<Standards | Spec>): File: <path> (Lines <x>-<y>)
```<language>
<the code as it is in the pull request>
```
**Issue**: <what is wrong or could be better>
**Suggestion**: <the fix>
```<language>
<the improved code>
```
**Rationale**: <why the change improves the code>
--------------
````

## Pending review comment body

An inline comment's `body` leaves out the `File:` line, because `path` and `line` anchor it:

````text
#<n> (<Standards | Spec>) **Issue**: ...

**Suggestion**: ...

**Rationale**: ...
````

When the fix replaces exactly the commented lines, put it in a `suggestion` block so the author can apply it with one click:

````text
```suggestion
<the replacement lines>
```
````

## Review body

The pending review's `body` holds:

1. One line: "Reviewed with the code-review skill: <N> comments (<S> Standards, <P> Spec)."
2. The follow-up on an earlier review, if there is one: one line per earlier comment.
3. Every comment whose lines are outside the diff, in the comment template above.
4. The two one-line axis summaries from the `code-review` report.

## Review file layout

````text
PR Review: <owner>/<repo>#<number>
Title: <pull request title>
URL: <pull request URL>
Head reviewed: <headRefOid>
Base: <baseRefName>
Reviewed at: <YYYY-MM-DD HH:MM:SS>
Earlier review: <file name of the earlier review, or "none">
Linked issues: <#n title, or "none">

Follow-up on the earlier review
<one line per earlier comment: "#<n> addressed", "#<n> partly addressed: <what is left>" or "#<n> not addressed">
<leave this section out when there is no earlier review>

## Standards
<the code-review Standards report>

## Spec
<the code-review Spec report>

## Comments
<the numbered comments, each in the comment template>

Pending review: <C> inline comments, <B> in the body
````

`Head reviewed` is the line a later follow-up review reads to find what changed since this one.
