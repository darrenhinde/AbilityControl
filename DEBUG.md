# Debugging Guardrails Control

## Log Files

All plugin activity is logged to `.tmp/guardrails-control/` in your project directory.

### View Logs

```bash
# View the latest log file
cat .tmp/guardrails-control/*.log

# Watch logs in real-time
tail -f .tmp/guardrails-control/*.log

# View last 50 lines
tail -50 .tmp/guardrails-control/*.log
```

### What Gets Logged

The logger tracks:

- ✅ **Plugin initialization** - When the plugin loads
- ✅ **Abilities loaded** - Which abilities were found and loaded
- ✅ **All events** - Every event that fires (session.created, message.updated, etc.)
- ✅ **Message detection** - When user messages are received
- ✅ **Ability matches** - When patterns are detected
- ✅ **Errors** - Any errors that occur

### Log Levels

- `[INFO]` - Important events (ability detection, loading)
- `[DEBUG]` - Detailed flow information (events, message processing)
- `[ERROR]` - Errors and exceptions
- `[WARN]` - Warnings

### Example Log Output

```
[2026-01-25T12:34:56.789Z] [INFO] Guardrails Control Logger initialized
[2026-01-25T12:34:56.790Z] [INFO] ✅ Loaded 2 abilities
{
  "count": 2,
  "abilities": ["cookie-helper", "explore-codebase"]
}
[2026-01-25T12:34:57.123Z] [DEBUG] 📡 EVENT: session.created
[2026-01-25T12:35:10.456Z] [DEBUG] 💬 Message received from user
{
  "role": "user",
  "preview": "explore the codebase"
}
[2026-01-25T12:35:10.457Z] [INFO] 🎯 ABILITY DETECTED: explore-codebase
{
  "ability": "explore-codebase",
  "confidence": "100%",
  "userMessage": "explore the codebase"
}
```

## Troubleshooting

### No logs appearing?

1. Check if the plugin is loaded:
   ```bash
   ls .opencode/node_modules/guardrails-control/
   ```

2. Check if log directory exists:
   ```bash
   ls -la .tmp/guardrails-control/
   ```

3. Check console output for errors:
   - Look for `[guardrails-control]` messages in the OpenCode console

### Plugin not detecting abilities?

Check the logs for:
- `message.updated event received` - Is the event firing?
- `Skipping non-user message` - Are we filtering correctly?
- `No ability matched` - Is the pattern matching working?

### Quick Debug Commands

```bash
# Check if plugin is installed
ls -la .opencode/node_modules/guardrails-control/dist/

# View all log files
ls -la .tmp/guardrails-control/

# Search logs for ability detections
grep "ABILITY DETECTED" .tmp/guardrails-control/*.log

# Search logs for errors
grep "ERROR" .tmp/guardrails-control/*.log

# Count events
grep "EVENT:" .tmp/guardrails-control/*.log | wc -l
```

## Testing

To test the plugin:

1. **Start a new session** - You should see a green toast
2. **Type "cookies"** - Should trigger cookie-helper ability
3. **Type "explore the codebase"** - Should trigger explore-codebase ability
4. **Check logs** - `tail -f .tmp/guardrails-control/*.log`

If nothing happens, check the logs to see what events are firing and where the flow stops.
