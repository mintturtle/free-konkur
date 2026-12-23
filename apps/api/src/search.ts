export function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/ك/g, "ک")
    .replace(/[يى]/g, "ی")
    .replace(/[۰-۹٠-٩]/g, (d) => String(d.charCodeAt(0) % 16))
    .replace(/[\u064b-\u065f\u200c\u200d\s]/g, "");
}

const aliases = [
  ["بن‌بست", "deadlock"],
  ["جستجوی دودویی", "جستجوی باینری", "binary search"],
  ["مرتب‌سازی سریع", "quick sort"],
  ["کد هافمن", "هافمن", "huffman"],
  ["درخت AVL", "AVL tree"],
  ["گراف", "graph"],
  ["تقسیم و حل", "divide and conquer"],
  ["هرم دودویی", "binary heap"],
  ["درهم‌سازی", "hashing"],
  ["ماشین بردار پشتیبان", "SVM", "support vector machine"],
  ["پایپ‌لاین", "pipeline"],
  ["حافظه نهان", "cache"],
  ["سیستم عامل", "operating system"],
  ["ساختمان داده", "data structures"],
  ["پایگاه داده", "database"],
  ["جبر رابطه‌ای", "relational algebra"],
  ["شبکه‌های کامپیوتری", "computer networks"],
].map((group) => group.map(normalize));

export function searchTerms(value: string) {
  const term = normalize(value);
  return term ? (aliases.find((group) => group.includes(term)) ?? [term]) : [];
}
