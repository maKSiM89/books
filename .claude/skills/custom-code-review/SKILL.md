---
name: custom-code-review
description: >-
  Review of changed code: unit tests, unit tests coverage, security,
  bugs, acceptance criteria corresponding, and quality.
disable-model-invocation: true
---

# Review

Orchestrate a **read-only** multi-tasks review of the current change set.

## Hard rules (MUST FOLLOW)

- **Read-only by default** — report findings; do not edit source, commit or push.
- **Default diff scope:** `uncommitted changes` (staged + unstaged vs HEAD).
  If the user specifies a branch, use `git diff origin/<branch>` instead.
  In case user want to review all the code in the repo (not just the diff), they can specify `--full` flag.
- **Run independent tasks in parallel** when tool limits allow (security +
  bugbot subagents).
- **No fix loop** — do not rerun review or apply patches unless the user asks.

---

## Workflow

Copy this checklist to track progress.
Show review progress step by step in the main output.

```
Review progress:
- [ ] Step 1: Resolve scope and context
- [ ] Step 2: Classify tasks to run
- [ ] Step 3: Security review (run in parallel)
- [ ] Step 4: Bugs review (Bugbot) (run in parallel)
- [ ] Step 5: Acceptance criteria & scope check (run in parallel)
- [ ] Step 6: Optional quality gates (as classified) (run in parallel)
- [ ] Step 7: The unified report

```

### Step 1 — Resolve scope and context

From git and conversation context, capture:

- **Diff mode:** `uncommitted changes` (default) or `branch changes`
- **Changed files** — `git diff --name-only` (+ `--cached` when uncommitted)
- **Task brief** — goal + acceptance criteria (from the implement brief / summary if present)
- **Test covering** — `unit | e2e | both | none` from the implement summary if present

If the diff is empty, stop: "No changes to review."

Repository path: the primary working directory from the environment

### Step 2 — Classify tasks to run

Always run Steps 3–6. Run Step 7 checks only when the trigger column applies:

| Task                | Step | Run when                                                              |
| ------------------- | ---- | --------------------------------------------------------------------- |
| Security            | 3    | Any product or config change                                          |
| Bugs (Bugbot)       | 4    | Any product code change                                               |
| Acceptance criteria | 5a   | Task brief or acceptance criteria available                           |
| Scope alignment     | 5b   | Any non-empty diff (task intent derivable from brief or conversation) |     |
| Firestore rules     | 6    | `firestore.rules`, store layer, or auth-sensitive paths changed       |     |

---

### Step 3 — Security review

Run this step in parallel.

Launch exactly one `security-review` subagent:

- `subagent_type: "security-review"`
- `run_in_background: false`
- `description: "Security Review"`

Prompt (same shape as review-security skill):

```text
Full Repository Path: <absolute workspace path>
Diff: <uncommitted changes | branch changes>
Custom Instructions: Post-implement review. Focus on vulnerabilities introduced by
this change — injection, auth, secrets, unsafe defaults, Firestore exposure, client-side trust boundaries.
```

On subagent failure: retry once with corrected prompt; if still failing, record
`blocked — <error>` and continue other tasks.

Summarize: finding count by severity, or "no issues". Do not paste full subagent
output unless the user asks.

---

### Step 4 — Bugs review (Bugbot)

Run this step in parallel.

Launch exactly one `bugbot` subagent:

- `subagent_type: "bugbot"`
- `run_in_background: false`
- `description: "Bugbot"`

```text
Full Repository Path: <absolute workspace path>
Diff: <uncommitted changes | branch changes>
Custom Instructions: Post-implement review. Focus on correctness regressions, edge cases,
race conditions, and error-handling bugs introduced by this change.
```

Same failure/retry rules as Step 3.

---

### Step 5 — Acceptance criteria & scope check

Run this step in parallel.

Two complementary directions: **5a** confirms the task's intended behavior is
present (forward map); **5b** confirms nothing _extra_ rode along (reverse map).

#### 5a — Criteria coverage (forward map)

When a task brief exists, verify each criterion against the diff and tests:

| Criterion | Status                               | Evidence                |
| --------- | ------------------------------------ | ----------------------- |
| …         | met / partial / missing / untestable | file, test, or gap note |

#### 5b — Scope alignment (reverse map)

Map every changed **file** (and any notable part inside an otherwise-relevant
file) back to the task. Flag anything that does not trace to a criterion, the
stated goal, or an allowed package. This is the independent counterpart to the
executors' own `no unrelated changes were made` self-check — verify it, don't
trust it. Categorize each finding:

- **Unrelated file** — a changed/added/deleted file with no link to the task.
- **Out-of-scope part** — an in-scope file that also carries edits unrelated to
  the task: **drive-by refactor** outside the scope sketch, formatting changes,
  stray `console.log` / commented-out code, unrelated dependency bumps.
- **Scope creep / constraint breach** — related area but beyond the acceptance
  criteria, or touching something a Step-1 **Constraint** explicitly ruled out.

| Change     | Relation to task                       | Verdict                             | Recommendation                  |
| ---------- | -------------------------------------- | ----------------------------------- | ------------------------------- |
| path:LX-LY | none / criterion N / constraint breach | in scope / out of scope / uncertain | keep / split / revert / confirm |

Record every `out of scope` change; `uncertain` means the relation could not be
determined from available context — surface it for the user to confirm.

#### Intent source

Both sub-checks need the task intent. Derive it from the task brief **or** clear
conversation / implement context if present. Only when intent is genuinely unknown, ask the
user to provide it via the `AskUserQuestion` tool and wait for the answer — do not
block the scope pass on a formal brief when intent is otherwise clear.

---

### Step 6 — Optional quality gates

Run this step in parallel.

Read the linked skill and run **report-only** phases (never refactor without
user approval):

| Check           | Skill / action                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Firestore rules | [firebase-security-rules-auditor](../firebase/firebase-security-rules-auditor/SKILL.md) when rules or data access changed |

Keep optional sections brief — top findings only, not full duplicate skill output.

---

### Step 7 — Unified report

Return this structure to the user:

```markdown
## Review summary

**Scope:** <diff mode>, <N> files, packages: …
**Overall:** ready / needs work / blocked

### Security — <N findings | none>

| Severity | Location | Finding |
| … | … | … |

### Defects — <N findings | none>

| Severity | Location | Finding |
| … | … | … |

### Acceptance criteria

| Criterion | Status | Notes |
| … | … | … |

### Scope alignment — <all changes in scope | N out-of-scope>

| Change | Verdict | Recommendation |
| … | … | … |

<omit the table when all changes are in scope; state "all changes in scope">

### Optional checks

- Firestore / ELEKS UI / error-handling: <summary or skipped>

### Recommended next steps

1. …
```

Sort finding tables by severity (highest first). Merge duplicate findings across
dimensions when the same root cause appears in security and Bugbot.

Unexplained **out of scope** changes push **Overall** toward **needs work** — call
them out even when every other dimension is clean, since they usually belong in a
separate change.

---

## Integration with implement

Typical sequence:

1. User runs **implement-flow** → product code + test writers → summary.
2. User runs **review** (or parent auto-suggests it in follow-ups).
3. User fixes findings → optional second review pass if requested.

When launching review from implement, pass in the implement summary block as task
context (goal, acceptance criteria, test classification, key paths).

---

## Examples

### After simple UI label change

- Coverage: **skipped** — implement classified `tests: none`; verify justified.
- Security / Bugbot: run; clean.

### After functions API + client UI

- Coverage: map handler tests + client specs.
- Security + Bugbot: simultaneous.
- Optional: Firestore rules if store touched.

### Empty diff

Stop at Step 1: "No changes to review."
