---
title: "Building a RAG System from Scratch"
category: tutorial
topics: [retrieval, llms, python]
minutes: 3
cover: /assets/images/rag.webp
cover_width: 2172
cover_height: 724
cover_alt: "A folder of documents and a stack of books send pages to a smiling desktop computer."
---

Suppose you have a folder containing several hundred pages of notes. How would you get a language model to answer questions about those notes?

One way is to search the notes for passages relevant to the question and include those passages in the prompt. This approach is called **retrieval-augmented generation** (RAG).

### How does RAG work?

We can build a small example using three notes about a local library. Each note contains a single fact.

1. The library closes at 6 p.m. on Fridays.
2. The library has two meeting rooms.
3. Books can be borrowed for three weeks.

Consider the question, *How many meeting rooms does the library have?* A simple way to select a note is to count how many distinct words it has in common with the question.

### Retrieving a passage in Python

The following code runs in Python 3 using only the standard library. You can paste it into a notebook or save it as a Python script.

~~~ python
import re

notes = [
    "The library closes at 6 p.m. on Fridays.",
    "The library has two meeting rooms.",
    "Books can be borrowed for three weeks.",
]

def words(text):
    return set(re.findall(r"\w+", text.lower()))

question = "How many meeting rooms does the library have?"
query = words(question)
best = max(notes, key=lambda note: len(query & words(note)))

prompt = f"""Answer using only the note below.
If it doesn't say, reply "I don't know."

Note: {best}
Question: {question}"""
print(prompt)
~~~

The second note has four words in common with the question (*the*, *library*, *meeting* and *rooms*). The first has two and the third has none.

### Generating the answer

Copy the printed prompt into a language model. The expected answer is “Two.” The Python code does the retrieval, and the language model generates the answer. In an application, a call to the model would replace the copy-and-paste step.

Now try asking, *Can I reserve a space for a group?* None of the notes share a word with this question. Python selects the first one because all three scores are tied. Even if we retrieve the note about meeting rooms, it tells us nothing about reservations.

This is a useful test of two separate issues. Did we find the relevant passage? Does the passage contain enough information to answer the question? We can improve the first step with [text embeddings]({% post_url 2026-11-19-embeddings %}). To address the second, we need a note about the reservation policy.
