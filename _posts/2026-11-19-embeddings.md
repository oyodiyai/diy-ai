---
title: "What Is a Text Embedding?"
category: note
topics: [retrieval, llms]
minutes: 1
---

Consider two sentences, “The shop is closed on weekends” and “You can’t buy anything there on Saturday.” They share only one word, “on,” but a person would recognize the connection.

A text embedding is a list of numbers representing a piece of text. An embedding model trained for search aims to place related questions and passages near one another in this numerical representation.

### A small experiment

Use the same embedding model to represent the two sentences and a third sentence, “The shop has blue walls.” Compare each of the last two sentences with the first using cosine similarity, a measure of how closely the directions of two vectors agree.

If the sentence about Saturday receives the higher score, the model has found a relationship that a simple word count would miss. A useful next test is “The shop is open on weekends.” It has almost the same wording as the first sentence and the opposite meaning.
