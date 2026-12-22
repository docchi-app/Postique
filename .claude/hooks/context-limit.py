#!/usr/bin/env python3
"""Context limit for team sessions (docs/team/START.md "Rotation").

A child session (its first message has "Report to:") is warned at 180K tokens and, from 200K, may only commit, push, write its
handoff note and message its lead. Any other session (the lead, the owner's own) is only warned, past 250K. Sizes are read from the
session's own log, so nobody guesses. Any error lets the call through: a broken hook must never stop work.
Test: python3 .claude/hooks/test-context-limit.py
"""
import json
import os
import re
import sys
import tempfile

WARN, STOP, LEAD = 180_000, 200_000, 250_000
STEP = 10_000  # warn again after this many more tokens
GIT = re.compile(r"^\s*(cd\s+[^;&|]+&&\s*)?git\s+(add|commit|push|status|log|diff|fetch|branch|rev-parse|show)\b")


def rows(lines):
    for line in lines:
        try:
            yield json.loads(line)
        except ValueError:
            pass


def used(path):
    """Tokens in the context at the last reply (the newest usage record in the log)."""
    with open(path, "rb") as f:
        f.seek(0, 2)
        size = f.tell()
        for back in (1 << 19, 1 << 23, size):
            f.seek(max(0, size - back))
            last = 0
            for d in rows(f.read().decode("utf-8", "replace").splitlines()):
                u = (d.get("message") or {}).get("usage") if d.get("type") == "assistant" and not d.get("isSidechain") else None
                if u:
                    last = sum(u.get(k) or 0 for k in ("input_tokens", "cache_creation_input_tokens", "cache_read_input_tokens"))
            if last or back >= size:
                return last
    return 0


def is_child(path):
    with open(path, encoding="utf-8", errors="replace") as f:
        for d in rows(f):
            if d.get("type") == "user" and not d.get("isSidechain") and not d.get("isMeta"):
                return "Report to:" in json.dumps(d.get("message"))
    return False


def allowed(tool, inp):
    if tool == "Bash":
        return bool(GIT.match(inp.get("command", "")))
    if tool in ("Write", "Edit", "Read"):
        return "handoff" in inp.get("file_path", "")
    return tool == "ToolSearch" or tool.lower().endswith("send_message") or tool == "SendMessage"


def main():
    e = json.load(sys.stdin)
    path = e.get("transcript_path") or ""
    if e.get("agent_id") or not os.path.exists(path):
        return  # a subagent has its own context
    n = used(path)
    if n < WARN:
        return
    child = is_child(path)
    event = e.get("hook_event_name")
    if event == "PreToolUse":
        if child and n >= STOP and not allowed(e.get("tool_name", ""), e.get("tool_input") or {}):
            print(json.dumps({"hookSpecificOutput": {"hookEventName": event, "permissionDecision": "deny", "permissionDecisionReason":
                f"This session holds {n:,} tokens; the child limit is {STOP:,}. No new work. Still allowed: git commands (one per call, starting with git), "
                "a file with 'handoff' in its path, and send_message. Commit, push, tell your lead (branch, sha, what is left, how to verify), then stop."}}))
        return
    if not child and n < LEAD:
        return
    mark = os.path.join(tempfile.gettempdir(), "context-limit-" + re.sub(r"\W", "", str(e.get("session_id", ""))))
    try:
        seen = int(open(mark).read())
    except (OSError, ValueError):
        seen = 0
    if seen <= n < seen + STEP:
        return
    with open(mark, "w") as f:
        f.write(str(n))
    text = (f"Context: {n:,} tokens. Child limit {STOP:,}: finish the current step, commit, push and hand off to your lead. New work is blocked at the limit."
            if child else f"Context: {n:,} tokens, past the lead limit of {LEAD:,}: tell the owner, bring NOW.md up to date, then hand off or compact.")
    print(json.dumps({"hookSpecificOutput": {"hookEventName": event, "additionalContext": text}}))


try:
    main()
except Exception as err:  # never block work because of the hook itself
    print(f"context-limit hook skipped: {err}", file=sys.stderr)
