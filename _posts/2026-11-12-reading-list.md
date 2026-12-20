---
title: "An AI Agent for My Reading List"
category: project
topics: [agents, prompting, python]
minutes: 1
---

I save links faster than I read them. I wanted a small program that could look at a list of article titles and suggest three items to read about a particular subject.

### Give the agent two tools

The first tool searches a file of saved titles. The second returns my notes for one title. The model can request a search, inspect a note and decide whether to search again. A Python loop executes each request and passes the result back to the model.

For a first version I would limit the agent to five tool calls. Its final response should contain up to three titles, the original links and one sentence explaining each choice. It should return fewer items if there are fewer relevant articles.

A useful comparison is a simple search of the titles alone. If both methods select the same reading list, the extra calls to the model may have accomplished very little.
