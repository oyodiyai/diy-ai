---
title: "How Many Examples Does a Prompt Need?"
category: note
topics: [prompting, llms, evaluation]
minutes: 1
---

Suppose we want to sort reader questions into three categories. One concerns installing software, another concerns writing code and the third concerns interpreting the results.

Try giving a model the names of the categories and asking it to label this question.

> My Python script runs, but why does it return the same answer for every input?

“Writing code” and “interpreting the results” both sound reasonable. The categories overlap. Adding examples can help tell the model what we meant.

### Try one example at the boundary

Add the example “My loop always prints zero” with the label “writing code.” Then repeat the original question. Keep a few other questions aside to see what else changes.

When an example changes the result, it may be worth rewriting the instructions. In this case a short rule might be sufficient. Classify questions about unexpected program behavior as “writing code.”
