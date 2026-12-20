---
title: "Running a Language Model on Your Laptop"
category: tutorial
topics: [llms, evaluation]
minutes: 2
---

How much memory do you need to run a language model on your laptop? You can get a rough lower bound by multiplying the number of parameters by the number of bits used to store each parameter.

### Start with a small model

For a model with three billion parameters stored at four bits each, the calculation is 3 billion × 4 ÷ 8, or 1.5 billion bytes. That’s 1.5 GB in decimal units. You’ll also need memory for quantization data, the conversation history, intermediate calculations and the application itself.

For a first test, choose a small instruction-tuned model in a local chat application. Download the model, select it in the application and start a new conversation. Begin with a question you can check yourself.

> A library has 15 chairs in each of two rooms. How many people can sit down if four chairs are broken?

Check the answer (26) and the explanation. Then ask a second question with different numbers. Record the model name, memory use and time to the first word of the response.

### Try a longer input

Paste a page of your own writing into a new conversation and ask for a three-sentence summary. Compare memory use and response time with the short question. This second test may tell you more about how well your computer will handle the tasks you have in mind.
