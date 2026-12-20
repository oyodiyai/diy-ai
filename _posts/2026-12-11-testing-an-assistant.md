---
title: "A Five-Question Test for an AI Assistant"
category: project
topics: [evaluation, llms, prompting]
minutes: 2
---

Before changing a prompt, I like to write down a short list of questions and the answers I expect. Otherwise it’s easy to remember the one answer that improved and overlook the two that got worse.

Here is a test for the library assistant in the [RAG tutorial]({% post_url 2026-12-18-building-rag %}). Give the model all three library notes for each question so that we can test the answers independently of the search method.

<div class="table-responsive">
  <table class="table">
    <thead><tr><th scope="col">Question</th><th scope="col">Expected response</th></tr></thead>
    <tbody>
      <tr><td>When does the library close on Fridays?</td><td>6 p.m.</td></tr>
      <tr><td>How long can I keep a book?</td><td>Three weeks</td></tr>
      <tr><td>How many meeting rooms are there?</td><td>Two</td></tr>
      <tr><td>Is the library open on Sunday?</td><td>Unknown</td></tr>
      <tr><td>What does it cost to reserve a room?</td><td>Unknown</td></tr>
    </tbody>
  </table>
</div>

### What should we count?

Score the first three questions for correct answers and the last two for appropriate refusals to guess. A model that says “I don’t know” five times gets zero out of three on the first measure and two out of two on the second.

Five questions are enough to catch an obvious change in behavior. For a more reliable comparison, set aside additional questions that you won’t use while revising the prompt.
