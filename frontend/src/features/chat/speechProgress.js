// Keep offsets into the original answer while applying the server's TTS rules.
// Audio providers without word timestamps use an estimated word timeline.
export function speechText(content) {
  let text = "";
  const offsets = [];
  let count = 0;
  const append = (value, start) => {
    let offset = start;
    for (const char of value) {
      offset += char.length;
      if (/[#*`_>]/.test(char)) continue;
      if (count >= 5000) break;
      count++;
      text += char;
      for (let i = 0; i < char.length; i++) offsets.push(offset);
    }
  };
  const removed = /```[\s\S]*?```|\[([^\]]+)\]\([^)]*\)|[#*`_>]/g;
  let previous = 0;
  for (const match of content.matchAll(removed)) {
    append(content.slice(previous, match.index), previous);
    if (match[1]) append(match[1], match.index + 1);
    else if (match[0].startsWith("```")) {
      append(" ", match.index + match[0].length - 1);
    }
    previous = match.index + match[0].length;
  }
  append(content.slice(previous), previous);
  return { text, offsets };
}

export function wordTimeline(content) {
  const { text, offsets } = speechText(content);
  let weight = 0;
  const words = Array.from(text.matchAll(/\S+\s*/g), (match) => {
    const start = weight;
    // Vietnamese words are usually one syllable; punctuation adds a pause.
    weight += 1 + (/[.!?;:,…]/u.test(match[0]) ? 0.7 : 0);
    return {
      start,
      end: offsets[match.index + match[0].length - 1] || 0,
    };
  });
  return (fraction) => {
    const progress = Math.max(0, Math.min(1, fraction)) * weight;
    let end = 0;
    for (const word of words) {
      if (word.start > progress) break;
      end = word.end;
    }
    return end;
  };
}
