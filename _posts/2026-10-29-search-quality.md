---
title: "Measuring Search Quality with Python"
category: tutorial
topics: [retrieval, python, evaluation]
minutes: 1
---

If the correct document is among the first three search results, a reader may find it. If an assistant receives only the first result, the same search could fail.

For three test questions, suppose the correct document IDs are A, B and C. Here are the search results in rank order.

~~~ python
targets = ["A", "B", "C"]
results = [["A", "D", "B"], ["C", "B", "A"], ["D", "E", "F"]]

for k in (1, 3):
    hits = sum(want in row[:k]
               for want, row in zip(targets, results))
    print(k, hits / len(targets))
~~~

The correct document ranks first for one of the three questions. It appears somewhere in the top three for two of the questions. These hit rates tell us about retrieval. We still need to check the answers produced from those documents.
