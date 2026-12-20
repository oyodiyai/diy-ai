---
---
// Generated at build time. Relative paths work at the domain root, under a
// repository prefix and in the portable preview. No network requests needed.
window.DIY_AI_POSTS = [
  {% for entry in site.posts %}
  {% assign key = entry.categories | first | default: entry.kind | default: 'note' %}
  {
    "slug": {{ entry.slug | jsonify }},
    "path": {{ entry.url | remove_first: '/' | jsonify }},
    "title": {{ entry.title | jsonify }},
    "category": {{ key | jsonify }},
    "label": {{ site.data.kinds[key].label | jsonify }},
    "date": {{ entry.date | date: "%B %-d, %Y" | jsonify }},
    "iso": {{ entry.date | date: "%Y-%m-%d" | jsonify }},
    "month": {{ entry.date | date: "%B %Y" | jsonify }},
    "shortDate": {{ entry.date | date: "%b %-d" | jsonify }},
    "author": {{ entry.author | default: site.author | jsonify }},
    "summary": {{ entry.excerpt | strip_html | normalize_whitespace | jsonify }},
    "text": {{ entry.content | replace: '</td>', ' </td>' | replace: '</th>', ' </th>' | strip_html | normalize_whitespace | jsonify }},
    "topicKeys": {{ entry.topics | jsonify }},
    "topics": [{% for topic_id in entry.topics %}{% assign tag = site.topics | where: "key", topic_id | first %}{{ tag.title | jsonify }}{% unless forloop.last %}, {% endunless %}{% endfor %}]
  }{% unless forloop.last %},{% endunless %}
  {% endfor %}
];
