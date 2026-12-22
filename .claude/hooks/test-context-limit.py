#!/usr/bin/env python3
"""Checks context-limit.py with made-up session logs. Exit 1 on any failure."""
import json
import os
import subprocess
import sys
import tempfile
import uuid

HOOK = os.path.join(os.path.dirname(os.path.abspath(__file__)), "context-limit.py")


def run(tokens, first, event="PreToolUse", tool="Bash", inp=None, sid=None, **extra):
    with tempfile.NamedTemporaryFile("w", suffix=".jsonl", delete=False) as f:
        f.write(json.dumps({"type": "user", "message": {"content": first}}) + "\n")
        f.write(json.dumps({"type": "assistant", "message": {"usage": {"input_tokens": 5, "cache_creation_input_tokens": 0, "cache_read_input_tokens": tokens - 5}}}) + "\n")
        f.write(json.dumps({"type": "assistant", "isSidechain": True, "message": {"usage": {"input_tokens": 1}}}) + "\nnot json\n")
    r = subprocess.run([sys.executable, HOOK], input=json.dumps({"transcript_path": f.name, "session_id": sid or uuid.uuid4().hex, "hook_event_name": event, "tool_name": tool, "tool_input": inp or {}, **extra}), capture_output=True, text=True)
    os.unlink(f.name)
    return "deny" if '"deny"' in r.stdout else "warn" if "additionalContext" in r.stdout else "error" if r.returncode or r.stderr else "pass"


C, L = "Report to: session_x. Build it.", "Read START.md, then NOW.md"
BUILD = {"command": "npm run build"}
same = uuid.uuid4().hex
cases = [
    ("child under the limit works", run(199_999, C, inp=BUILD), "pass"),
    ("child at the limit: new work blocked", run(200_000, C, inp=BUILD), "deny"),
    ("child at the limit: edit blocked", run(210_000, C, tool="Edit", inp={"file_path": "src/a.ts"}), "deny"),
    ("child at the limit: git push allowed", run(210_000, C, inp={"command": "git push -u origin feat/x"}), "pass"),
    ("child at the limit: cd && git commit allowed", run(210_000, C, inp={"command": "cd /repo && git commit -m x"}), "pass"),
    ("child at the limit: handoff note allowed", run(210_000, C, tool="Write", inp={"file_path": "docs/team/handoff/x.md"}), "pass"),
    ("child at the limit: message to the lead allowed", run(210_000, C, tool="mcp__claude-code-remote__send_message"), "pass"),
    ("child at 180K is warned", run(180_000, C, "PostToolUse", sid=same), "warn"),
    ("and not again straight away", run(181_000, C, "PostToolUse", sid=same), "pass"),
    ("and again 10K later", run(190_000, C, "PostToolUse", sid=same), "warn"),
    ("lead at 240K is left alone", run(240_000, L, "PostToolUse"), "pass"),
    ("lead past 250K is warned", run(251_000, L, "PostToolUse"), "warn"),
    ("lead is never blocked", run(400_000, L, inp=BUILD), "pass"),
    ("subagent is skipped", run(400_000, C, inp=BUILD, agent_id="a1"), "pass"),
]
bad = [c for c in cases if c[1] != c[2]]
for name, got, want in cases:
    print(("ok   " if got == want else "FAIL ") + name + ("" if got == want else f" (got {got}, want {want})"))
print(f"\n{len(cases) - len(bad)}/{len(cases)}")
sys.exit(bool(bad))
