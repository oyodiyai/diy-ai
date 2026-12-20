---
title: "Turning Meeting Notes into a Task List"
category: project
topics: [agents, prompting]
minutes: 1
---

A meeting summary is useful, but I often want a much shorter document. What did we agree to do, who agreed to do it and when is it due?

> Jordan will send the revised budget by Friday. We should also update the schedule. Priya will check the printer.

Ask a model to produce one row per task with columns for the task, the person responsible and the due date. Instruct it to leave missing information blank and include the sentence supporting each row.

### Check the blank cells

The budget has both an owner and a deadline. The printer has an owner. The schedule has neither. If the model assigns all three tasks to Jordan, it has filled in information that wasn’t in the notes.

I’d have an agent prepare these tasks for review and wait for confirmation before adding them to a shared calendar.
